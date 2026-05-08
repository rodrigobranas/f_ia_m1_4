# Tarefa 2.0: Frontend — feature `units`, formatação por sistema e integração no Painel de Clima

## Visão geral

Implementar a troca de unidades **puramente no client**: criar a feature `units` com `UnitSystemContext` (estado em memória, padrão `'metric'`) e o componente acessível `UnitToggle`; estender `features/weather/lib/format.ts` para formatar/converter por sistema; integrar nos componentes `CurrentWeatherCard` (passa a exibir também pressão, precipitação e visibilidade com omissão graciosa por RF-18) e `ForecastList`; e compor o provedor + toggle em `pages/weather-page.tsx` (toggle no topo direito do header). Sem nova dependência, sem `sessionStorage`/URL — refresh volta a `'metric'` (RF-15).

<skills>
### Conformidade com skills

- `repo-folder-structure` — feature `units` isolada em `frontend/src/features/units/`; helpers permanecem em `features/weather/lib/`.
- `react-frontend-conventions` — componentes funcionais TSX, hooks `use*`, props explícitas, estado global mínimo via Context, Tailwind, testes por componente.
- `nodejs-typescript-conventions` — TS only, ESM, sem `any`, `const` por padrão.
- `code-standards-en` — identificadores em inglês (`UnitSystem`, `useUnitSystem`, `UnitToggle`, `formatPressure`); microcopy `Métrico`/`Imperial` somente em UI.
- `ui-ux-pro-max` — paleta cream/coral do `DESIGN.md`; estado ativo do toggle por **três sinais** (cor, peso tipográfico e posição) para satisfazer RF-03; foco visível; contraste WCAG AA.
- `vitest-testing` — Vitest + `vi`, AAA; `@testing-library/react` para componentes; teclado via `userEvent`.
</skills>

<requirements>
- `UnitSystemProvider` inicia com `system = 'metric'`; `toggle()` alterna; `setSystem(next)` define explicitamente; `useUnitSystem` lança erro descritivo se consumido fora do provider.
- `UnitToggle` com `role="switch"`, `aria-checked`, `aria-label="Sistema de unidades"`; operável por clique, Enter e Espaço; foco visível alinhado ao restante do painel; rótulos `Métrico` e `Imperial` visíveis ao lado do switch (cor + peso + posição = RF-03).
- Conversões e arredondamentos exatamente conforme techspec (`Math.round` em todos; tabelas de conversão); símbolos `°C/°F`, `km/h/mph`, `hPa/inHg`, `mm/in`, `km/mi`.
- `formatHumidity` permanece adimensional (sem parâmetro `system`).
- `CurrentWeatherCard` exibe pressão/precipitação/visibilidade quando presentes; **omite a linha** ou exibe `—` discreto quando ausentes (RF-18); nunca mistura sistemas (RF-13).
- `ForecastList` aplica `system` em min/máx (e em `precipitationSumMm`, se exibido).
- `WeatherPage` envolve a árvore com `UnitSystemProvider`; `<UnitToggle />` posicionado no topo direito do header; uma região `aria-live="polite"` próxima anuncia mudança (“Sistema imperial ativado” / “Sistema métrico ativado”).
- Troca de cidade ou de visualização **não** altera o sistema atual (RF-16).
- Troca de unidade **não** dispara nova chamada ao backend nem à Open-Meteo (RF-19) — somente re-render.
</requirements>

## Subtarefas

- [ ] 2.1 Criar `frontend/src/features/units/` (`types.ts`, `context.tsx`, `index.ts`).
- [ ] 2.2 Criar `frontend/src/features/units/components/unit-toggle.tsx` (acessível, três sinais de estado ativo).
- [ ] 2.3 Estender `frontend/src/features/weather/lib/format.ts` com parâmetro `system` e novos formatadores (`formatPressure`, `formatPrecipitation`, `formatVisibility`).
- [ ] 2.4 Atualizar `frontend/src/features/weather/types.ts` para refletir os campos opcionais novos do backend.
- [ ] 2.5 Adaptar `frontend/src/features/weather/components/current-weather-card.tsx` para consumir `useUnitSystem()` e exibir as três novas medidas com omissão graciosa.
- [ ] 2.6 Adaptar `frontend/src/features/weather/components/forecast-list.tsx` para consumir `useUnitSystem()`.
- [ ] 2.7 Compor `UnitSystemProvider` em `frontend/src/pages/weather-page.tsx` e posicionar `<UnitToggle />` no topo direito do header; mover atribuição Open-Meteo apenas para o footer existente.
- [ ] 2.8 Escrever/atualizar testes unitários e de componente (ver “Testes da tarefa”).

## Detalhes de implementação

Ver `tasks/prd-troca-unidades-medida/techspec.md` — seções **Visão dos componentes (Frontend)**, **Principais interfaces** (assinaturas de `useUnitSystem` e dos formatadores), **Modelos de dados** (campos opcionais), **Considerações técnicas → Principais decisões** (Context, switch com 3 sinais, estender `lib/format.ts`).

## Critérios de sucesso

- Painel abre em **Métrico** por padrão; ao acionar o toggle, todos os números no painel passam a refletir **Imperial** sem nova request HTTP — verificável por `vi.spyOn(window, 'fetch')` nos testes.
- Render < 300 ms no cenário típico (re-render local, sem I/O).
- Quando o backend não retorna pressão (ou outra medida opcional), as demais permanecem visíveis e corretas (RF-18).
- Operação plenamente por teclado, com foco visível e `aria-checked` correto.
- Suíte Vitest verde; `tsc --noEmit` sem novos erros; `formatHumidity` continua sem `system`.

## Testes da tarefa

- [ ] **Unitários (lib)** — `frontend/src/features/weather/lib/format.test.ts`: cada formatador para `'metric'` e `'imperial'`, limites (0 °C → 32 °F; 100 °C → 212 °F), arredondamento (`Math.round`), símbolos.
- [ ] **Unitários (units)** — `frontend/src/features/units/context.test.tsx`: estado inicial `'metric'`, `toggle()` alterna, `setSystem` aplica, hook fora do provider lança erro. `frontend/src/features/units/components/unit-toggle.test.tsx`: render, `aria-checked`, clique e teclado (Enter/Espaço), três sinais visuais de ativo, foco visível.
- [ ] **Componente** — `frontend/src/features/weather/components/current-weather-card.test.tsx`: render em ambos sistemas, omissão graciosa quando `pressureHpa`/`precipitationMm`/`visibilityKm` ausentes (RF-18). `frontend/src/features/weather/components/forecast-list.test.tsx`: render em ambos sistemas.
- [ ] **Integração de página** — `frontend/src/pages/weather-page.test.tsx`: estado inicial `'metric'`, troca via `UnitToggle` atualiza valores em ambos os blocos, troca de cidade preserva a unidade (RF-16), troca não dispara nova fetch (`vi.spyOn` em `window.fetch`).

## Arquivos relevantes

- `frontend/src/features/units/types.ts` (novo)
- `frontend/src/features/units/context.tsx` (novo)
- `frontend/src/features/units/components/unit-toggle.tsx` (novo)
- `frontend/src/features/units/index.ts` (novo)
- `frontend/src/features/units/context.test.tsx` (novo)
- `frontend/src/features/units/components/unit-toggle.test.tsx` (novo)
- `frontend/src/features/weather/types.ts` (modificado)
- `frontend/src/features/weather/lib/format.ts` (modificado)
- `frontend/src/features/weather/lib/format.test.ts` (novo/atualizado)
- `frontend/src/features/weather/components/current-weather-card.tsx` (modificado)
- `frontend/src/features/weather/components/current-weather-card.test.tsx` (modificado)
- `frontend/src/features/weather/components/forecast-list.tsx` (modificado)
- `frontend/src/features/weather/components/forecast-list.test.tsx` (modificado)
- `frontend/src/pages/weather-page.tsx` (modificado)
- `frontend/src/pages/weather-page.test.tsx` (novo)
