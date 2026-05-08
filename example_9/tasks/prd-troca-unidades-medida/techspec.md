# Especificação técnica

## Resumo executivo

A troca de unidades é uma camada de **apresentação** sobre o Painel de Clima já existente. Não há novas chamadas a serviços externos: o backend continua sendo a única ponte com a Open-Meteo, e o frontend converte os valores no momento de renderização a partir de unidades-base canônicas (SI métricas) recebidas no `WeatherSnapshot`. Para cumprir RF-08/09/10 sem novas integrações, a query existente ao endpoint `forecast` da Open-Meteo é estendida com `surface_pressure`, `precipitation` e `visibility` (mesma chamada externa, campos adicionais), e o DTO público é ampliado para expor esses campos em hPa, mm e km.

No frontend, um `UnitSystemContext` mantém o estado global (`'metric' | 'imperial'`) — em memória, padrão `'metric'`, sem persistência entre sessões. Um `UnitToggle` (switch binário com rótulos visíveis e `role="switch"`) é colocalizado no topo direito do header. As funções existentes em `features/weather/lib/format.ts` ganham um parâmetro `system` e novas funções para pressão, precipitação e visibilidade. Componentes de exibição (`CurrentWeatherCard`, `ForecastList`) passam a ler `useUnitSystem()` e formatar via os helpers atualizados.

## Arquitetura do sistema

### Visão dos componentes

**Backend (modificados — sem novos arquivos)**

- `backend/src/data/clients/openMeteoForecastClient.ts` — adicionar `surface_pressure`, `precipitation`, `visibility` em `CURRENT_FIELDS`; adicionar `precipitation_sum` em `DAILY_FIELDS`. Sem mudança de URL, autenticação ou contrato com a Open-Meteo.
- `backend/src/types/weather.ts` — estender `RawForecastResult.current` com os novos campos numéricos; estender `CurrentWeather` com `pressureHpa`, `precipitationMm`, `visibilityKm`; estender `ForecastDay` com `precipitationSumMm`.
- `backend/src/services/weather.service.ts` — `buildCurrent`/`buildDaily` mapeiam os novos campos; `null`/ausência são propagados como `undefined` para que o frontend possa omitir conforme RF-18.
- `backend/openapi.yaml` — refletir os campos opcionais novos.

**Frontend (novos)** — kebab-case nos arquivos, símbolos exportados em `PascalCase`/`camelCase`:

- `features/units/types.ts` — `UnitSystem = 'metric' | 'imperial'` (módulo da feature de unidades, separado de `weather`).
- `features/units/context.tsx` — exporta `UnitSystemProvider` e hook `useUnitSystem` (`{ system, setSystem, toggle }`); estado interno via `useState`.
- `features/units/components/unit-toggle.tsx` — exporta `UnitToggle`; switch acessível, dois rótulos `Métrico`/`Imperial`, indicação ativa por **três sinais** (cor, peso tipográfico e posição do indicador), `role="switch"`, `aria-checked`, operável por Enter/Espaço.
- `features/units/index.ts` — barrel seletivo.

**Frontend (modificados)**

- `features/weather/types.ts` — espelhar os novos campos do backend (`pressureHpa?`, `precipitationMm?`, `visibilityKm?`, `precipitationSumMm?`).
- `features/weather/lib/format.ts` — extender as funções existentes com parâmetro `system`; adicionar `formatPressure`, `formatPrecipitation`, `formatVisibility`. Conversão e arredondamento ficam co-localizados (Math.round em todos, conforme decisão).
- `features/weather/components/current-weather-card.tsx` — ler `useUnitSystem()`; renderizar 5 medidas (temperatura, sensação, vento, pressão, precipitação, visibilidade, umidade); medidas indisponíveis exibem `—` discreto (RF-18).
- `features/weather/components/forecast-list.tsx` — ler `useUnitSystem()`; aplicar `formatTemperature(value, system)` em min/máx.
- `pages/weather-page.tsx` — montar `UnitSystemProvider` na raiz e posicionar `<UnitToggle />` no topo direito do header (substitui o link “Dados por Open-Meteo”, que já existe no footer).

**Fluxo de dados**

```
Toggle (UnitToggle) → setSystem(...) no UnitSystemContext
       ↓ (re-render)
useUnitSystem() em CurrentWeatherCard / ForecastList
       ↓
formatTemperature(valueC, system) → "23 °C" | "73 °F"
formatPressure(valueHpa, system)   → "1013 hPa" | "30 inHg"
... (sem nova fetch; payload em SI já está em memória)
```

## Design de implementação

### Principais interfaces

```ts
// frontend/src/features/units/types.ts
export type UnitSystem = 'metric' | 'imperial';

// frontend/src/features/units/context.tsx
export interface UnitSystemContextValue {
  system: UnitSystem;          // padrão: 'metric'
  setSystem(next: UnitSystem): void;
  toggle(): void;
}
export function useUnitSystem(): UnitSystemContextValue;

// frontend/src/features/weather/lib/format.ts (extendido)
export function formatTemperature(valueC: number, system: UnitSystem): string;
export function formatWindSpeed(valueKmh: number, system: UnitSystem): string;
export function formatPressure(valueHpa: number, system: UnitSystem): string;
export function formatPrecipitation(valueMm: number, system: UnitSystem): string;
export function formatVisibility(valueKm: number, system: UnitSystem): string;
export function formatHumidity(value: number): string; // sem mudança (adimensional)
```

Conversões (puras, deterministas; arredondamento `Math.round` no final):

| Medida | Métrico → Imperial | Símbolos |
|---|---|---|
| Temperatura | `f = c * 9/5 + 32` | `°C` / `°F` |
| Vento | `mph = kmh * 0.621371` | `km/h` / `mph` |
| Pressão | `inHg = hpa * 0.02953` | `hPa` / `inHg` |
| Precipitação | `in = mm * 0.0393701` | `mm` / `in` |
| Visibilidade | `mi = km * 0.621371` | `km` / `mi` |

### Modelos de dados

Sem persistência. Os contratos já estabelecidos pelo Painel de Clima ganham extensões opcionais:

- `CurrentWeather` (saída `/api/v1/weather`) — adiciona `pressureHpa?: number`, `precipitationMm?: number`, `visibilityKm?: number`. Campos são **opcionais** para honrar RF-18 quando o provider não os retorna.
- `ForecastDay` — adiciona `precipitationSumMm?: number` (apresentação opcional na lista de previsão).
- Estado global de unidades (frontend) — escopo de aplicação, em memória: `{ system: UnitSystem }`. Não trafega no payload da API.

### Endpoints da API

Nenhum endpoint novo. Os existentes mantêm método/caminho/status:

| Método | Caminho | Mudança |
|---|---|---|
| GET | `/api/v1/cities/search` | Sem mudança. |
| GET | `/api/v1/weather` | Resposta acrescenta campos opcionais (pressão, precipitação, visibilidade); contrato continua **backwards-compatible**. |

OpenAPI (`backend/openapi.yaml`) deve marcar os novos campos como opcionais; clientes antigos continuam funcionais.

## Pontos de integração

- **Open-Meteo Forecast** (`https://api.open-meteo.com/v1/forecast`): mesma URL e autenticação inexistente; somente os parâmetros `current=` e `daily=` são acrescidos. Variáveis adicionadas: `surface_pressure`, `precipitation`, `visibility` em `current`; `precipitation_sum` em `daily`. Tratamento de erros e timeout permanecem como no client atual (`AbortSignal.timeout`, `ProviderError`).
- **Sem novas integrações externas.** RF do PRD: a troca de unidades não dispara chamadas adicionais ao backend nem ao provedor.

## Abordagem de testes

### Testes unitários (Vitest, AAA, sem `any`)

- `frontend/src/features/weather/lib/format.test.ts` — cobre cada formatador para `'metric'` e `'imperial'`: limites (0 °C → 32 °F; 100 °C → 212 °F), arredondamento (Math.round, ex.: 12.4 km/h → 12 km/h e 7.7 mph; 1013.25 hPa → 1013 hPa / 30 inHg), valores extremos negativos e zero, símbolos corretos.
- `frontend/src/features/units/context.test.tsx` — `UnitSystemProvider` inicia em `'metric'`; `toggle()` alterna; `setSystem('imperial')` atualiza.
- `frontend/src/features/units/components/unit-toggle.test.tsx` — renderiza dois rótulos, indica ativo via `aria-checked`, opera com clique, Enter e Espaço, emite mudança de estado, mantém foco visível.
- `frontend/src/features/weather/components/current-weather-card.test.tsx` — atualiza para verificar exibição em ambos os sistemas e omissão graciosa quando `pressureHpa`/`precipitationMm`/`visibilityKm` ausentes (RF-18).
- `backend/tests/unit/services/weather.service.test.ts` — atualiza para cobrir mapeamento dos novos campos e ausência (campo opcional permanece `undefined`).
- `backend/tests/unit/data/clients/openMeteoForecastClient.test.ts` — assert `URL` montada com os novos parâmetros e parsing de payload com os campos extras (mock de `fetch`).

### Testes de integração (backend)

- `backend/tests/integration/weather.routes.test.ts` — garante que `GET /api/v1/weather` retorna pressão/precip/visibilidade quando o `fetch` mockado os entrega, e omite-os quando ausentes. **Sem Supertest** (política do skill `vitest-testing`): instanciar `app` e usar `fetch` real contra `app.listen(0)`.

### Testes E2E (Playwright)

Acrescentar ao `e2e/weather.spec.ts`:

1. Painel abre em **Métrico** por padrão; valores exibem `°C`, `km/h`, `hPa`, `mm`, `km`.
2. Acionar o toggle → valores trocam para `°F`, `mph`, `inHg`, `in`, `mi` em **menos de 300 ms**, sem nova request HTTP (asserção via `page.route` contando chamadas).
3. Trocar de cidade após o toggle → unidade preservada (RF-16).
4. Recarregar a página → volta ao padrão **Métrico** (RF-15).
5. Operar o toggle só por teclado (Tab → Enter/Espaço) e verificar `aria-checked` e foco visível (RF-17, acessibilidade).
6. Provider sem pressão → demais medidas continuam visíveis com unidade correta (RF-18).

Open-Meteo continua interceptado por `page.route('**/api.open-meteo.com/**', ...)` com fixture incluindo os novos campos.

## Sequenciamento do desenvolvimento

### Ordem de construção

1. **Backend — campos opcionais.** Estender client → tipos → service → controller (auto, pelo DTO) → atualizar OpenAPI → adicionar/atualizar testes unitários. Sem breaking change.
2. **Frontend — feature `units`.** Criar `types.ts`, `context.tsx`, `components/unit-toggle.tsx`, `index.ts`; testes do contexto e do toggle isoladamente.
3. **Frontend — formatação.** Estender `features/weather/lib/format.ts` com parâmetro `system` e novas funções; testes da matemática de conversão e arredondamento.
4. **Frontend — consumo nos componentes.** `CurrentWeatherCard` e `ForecastList` passam a depender de `useUnitSystem()`; expansão visual para incluir as 3 novas medidas; tratamento de ausência (RF-18).
5. **Frontend — composição.** `weather-page.tsx` envolve a árvore com `UnitSystemProvider` e posiciona `<UnitToggle />` no header (topo direito); link de atribuição passa a residir somente no footer.
6. **E2E + a11y.** Cenários Playwright; conferência manual de contraste/foco no toggle frente ao `DESIGN.md`.

### Dependências técnicas

- Sem novas deps de runtime no frontend ou backend.
- Dev deps já existentes: Vitest, Testing Library, Playwright. `@testing-library/user-event` (já transitivo via Testing Library) é desejável para teclado nos testes do toggle.
- Variáveis de ambiente: nenhuma nova.

## Monitoramento e observabilidade

- O fluxo permanece silencioso por design — a troca de unidades é puramente client-side e não emite logs nem requisições.
- Backend mantém os logs estruturados existentes; ausência dos campos novos no provider deve resultar em log `warn` (já coberto pelo `errorHandler` quando `ProviderError` é lançado para outras situações; aqui, como o campo é opcional, **não** se gera erro — apenas omissão).
- Métricas futuras (placeholder, fora do escopo): contador `unit_toggle_total{system}` se uma camada de telemetria client-side for adicionada; deve respeitar RF de privacidade (sem identificadores).

## Considerações técnicas

### Principais decisões

- **Backend em SI; frontend converte.** Centraliza a fonte de verdade nos dados-base (°C, km/h, hPa, mm, km), evita duplicação de regras e cumpre o requisito de “puramente apresentação” do PRD. Trade-off: cada componente de UI depende do contexto de unidades; mitigado por `useUnitSystem()` e testes unitários dos formatadores.
- **React Context (sem libs novas).** O estado é simples (uma string), muda raramente, não exige seletores finos — Context resolve com baixo custo. Zustand seria over-engineering para um único boolean global.
- **Estado em memória (sem `sessionStorage`).** Decisão do produto: refresh equivale a “nova sessão”, retornando ao padrão métrico. Implementação trivial; ausência de I/O reduz superfície de bugs.
- **Switch binário com três sinais.** Para satisfazer RF-03 (“mais de um sinal além de cor”), o `UnitToggle` combina (a) cor de fundo do thumb (`primary`/`hairline`), (b) peso tipográfico do rótulo ativo (`font-medium` vs `text-muted`) e (c) posição do indicador. `role="switch"` + `aria-checked` cobrem leitores de tela.
- **Estender `lib/format.ts` em vez de criar `lib/units.ts`.** Mantém a feature concentrada em um arquivo já testado, alinhada à orientação do skill `repo-folder-structure` (helpers da feature ficam em `features/<x>/lib/`). Funções continuam puras.
- **Backend: extensão de query, não nova rota.** Atende RF-19 (sem nova chamada externa) — é a **mesma** request, com mais campos no `current`/`daily`. A Open-Meteo aceita esses parâmetros nativamente.

### Riscos conhecidos

- **Provider pode omitir `surface_pressure`/`visibility` em alguns modelos/regiões.** Mitigação: campos opcionais em todos os DTOs; UI omite a medida com `—` ou esconde a linha (RF-18).
- **Conversão e arredondamento podem gerar “0 in” para chuvas leves** (ex.: 1 mm ≈ 0.04 in → arredondado a 0). Aceito conforme decisão de “inteiros para tudo”; revisitar se métricas de produto indicarem confusão.
- **Erro de hidratação se `UnitSystemProvider` faltar em algum branch da árvore.** Mitigação: hook lança erro descritivo quando consumido fora do provider; teste unitário cobre o caso.
- **Drift backend↔frontend nos novos campos.** Mitigação: tipos compartilhados no `features/weather/types.ts` derivados do contrato do backend; teste de integração no backend valida a forma do payload.
- **Acessibilidade do switch.** Risco de leitores não anunciarem mudança. Mitigação: `aria-checked` + `aria-label="Sistema de unidades"` + região `aria-live="polite"` próxima ao toggle anunciando “Sistema imperial ativado”/“Sistema métrico ativado”.

### Conformidade com rules

`.claude/rules/` não existe no repositório. Nenhuma regra adicional aplicável.

### Conformidade com skills

- `repo-folder-structure` — nova feature isolada em `frontend/src/features/units/`; helpers permanecem em `features/weather/lib/`.
- `react-frontend-conventions` — componente funcional TSX; estado global mínimo via Context; hooks `use*`; props explícitas; Tailwind apenas; testes por componente.
- `nodejs-typescript-conventions` — TS only, ESM, sem `any`, `const` por padrão.
- `code-standards-en` — identificadores em inglês (`UnitSystem`, `useUnitSystem`, `formatPressure`); microcopy `Métrico`/`Imperial` apenas em UI.
- `express-rest-http` — nenhum endpoint novo; OpenAPI atualizado para refletir os campos opcionais; status codes inalterados.
- `vitest-testing` — Vitest + `vi`, AAA; integração HTTP sem Supertest.
- `ui-ux-pro-max` — paleta cream/coral do `DESIGN.md`; `category-tab`/`button-secondary` como base do toggle; foco visível e contraste WCAG AA.

### Arquivos relevantes e dependentes

**Backend (modificados)**

- `backend/src/data/clients/openMeteoForecastClient.ts`
- `backend/src/services/weather.service.ts`
- `backend/src/types/weather.ts`
- `backend/openapi.yaml`
- `backend/tests/unit/services/weather.service.test.ts`
- `backend/tests/unit/data/clients/openMeteoForecastClient.test.ts`
- `backend/tests/integration/weather.routes.test.ts`

**Frontend (novos)**

- `frontend/src/features/units/types.ts`
- `frontend/src/features/units/context.tsx`
- `frontend/src/features/units/components/unit-toggle.tsx`
- `frontend/src/features/units/index.ts`
- `frontend/src/features/units/context.test.tsx`
- `frontend/src/features/units/components/unit-toggle.test.tsx`

**Frontend (modificados)**

- `frontend/src/features/weather/types.ts`
- `frontend/src/features/weather/lib/format.ts`
- `frontend/src/features/weather/lib/format.test.ts` (criar/atualizar)
- `frontend/src/features/weather/components/current-weather-card.tsx`
- `frontend/src/features/weather/components/current-weather-card.test.tsx`
- `frontend/src/features/weather/components/forecast-list.tsx`
- `frontend/src/features/weather/components/forecast-list.test.tsx`
- `frontend/src/pages/weather-page.tsx`

**E2E**

- `e2e/weather.spec.ts` (cenários da seção “Testes E2E”)

**Documentação**

- `tasks/prd-troca-unidades-medida/prd.md` — fonte (não modificar).
- `tasks/prd-troca-unidades-medida/techspec.md` — este documento.
- `DESIGN.md` — referência obrigatória para a UI.
