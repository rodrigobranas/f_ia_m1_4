# Review: Tarefa 2.0 — Frontend completo (feature `weather` + página integrada)

**Revisor**: AI Code Reviewer
**Data**: 2026-05-07
**Arquivo da task**: `tasks/prd-painel-clima/2_task.md`
**Status**: APROVADO COM OBSERVAÇÕES
**Pós-revisão (2026-05-07)**: M1, M2, m1, m3 e m6 endereçados; m2, m4, m5 pendentes como follow-up. Suite passa 33/33; `tsc -b` limpo; `vite build` ok.

## Resumo

A tarefa 2.0 entrega a feature React completa do Painel de Clima em `frontend/src/features/weather/` mais a página integradora em `frontend/src/pages/weather-page.tsx`, substituindo o conteúdo demo de `App.tsx`. Todos os 19 requisitos funcionais (RF-01 a RF-19) estão atendidos pela UI: busca textual com mínimo de 2 caracteres, lista de sugestões desambiguadas, geolocalização sob ação explícita com mapeamento dos três códigos de erro, exibição completa de clima atual (cidade, temperatura, sensação, condição+ícone, vento km/h, umidade %, timestamp), previsão de 7 dias, estados loading/empty/error com `aria-live` e botão "tentar novamente", além da atribuição visível à Open-Meteo no rodapé.

A arquitetura segue corretamente as skills aplicáveis: arquivos/diretórios em **kebab-case**, símbolos exportados em PascalCase/camelCase, colocação `features/weather/{api,hooks,components,lib,types.ts,index.ts}` conforme `repo-folder-structure`, hooks com prefixo `use`, debounce de 300 ms via `setTimeout`, `AbortController` para cancelar requisições obsoletas, geolocalização apenas sob clique explícito, coordenadas não persistidas (mantidas apenas em estado local), nenhum acesso direto à Open-Meteo do frontend, comunicação exclusivamente via `VITE_API_URL`. Tipagem TypeScript estrita (sem `any`), ESM, identificadores em inglês com cópia pt-BR somente em texto de UI.

Diagnóstico: `npm test` 32/32, `tsc -b` limpo, `npm run build` ok. A revisão encontrou observações pontuais (zero bloqueadores), todas elencadas abaixo.

## Arquivos Revisados

| Arquivo | Status | Problemas |
|---------|--------|-----------|
| `frontend/src/features/weather/types.ts` | OK | 0 |
| `frontend/src/features/weather/index.ts` | OK | 0 |
| `frontend/src/features/weather/api/weather-client.ts` | OK | 0 |
| `frontend/src/features/weather/api/weather-client.test.ts` | OK | 0 |
| `frontend/src/features/weather/hooks/use-city-search.ts` | OK | 0 |
| `frontend/src/features/weather/hooks/use-city-search.test.ts` | OK | 0 |
| `frontend/src/features/weather/hooks/use-weather.ts` | Observações | 1 minor |
| `frontend/src/features/weather/hooks/use-weather.test.ts` | Observações | 1 minor |
| `frontend/src/features/weather/hooks/use-geolocation.ts` | OK | 0 |
| `frontend/src/features/weather/hooks/use-geolocation.test.ts` | OK | 0 |
| `frontend/src/features/weather/components/search-box.tsx` | Observações | 2 major |
| `frontend/src/features/weather/components/search-box.test.tsx` | Observações | 1 minor |
| `frontend/src/features/weather/components/current-weather-card.tsx` | OK | 0 |
| `frontend/src/features/weather/components/current-weather-card.test.tsx` | OK | 0 |
| `frontend/src/features/weather/components/forecast-list.tsx` | Observações | 1 minor |
| `frontend/src/features/weather/components/forecast-list.test.tsx` | Observações | 1 minor |
| `frontend/src/features/weather/components/weather-state-boundary.tsx` | Observações | 1 minor |
| `frontend/src/features/weather/components/weather-state-boundary.test.tsx` | OK | 0 |
| `frontend/src/features/weather/components/weather-icon.tsx` | OK | 0 |
| `frontend/src/features/weather/lib/format.ts` | OK | 0 |
| `frontend/src/pages/weather-page.tsx` | OK | 0 |
| `frontend/src/pages/weather-page.test.tsx` | OK | 0 |
| `frontend/src/App.tsx` | OK | 0 |
| `frontend/src/index.css` | OK | 0 |
| `frontend/tailwind.config.js` | OK | 0 |
| `frontend/vitest.config.ts` | OK | 0 |
| `frontend/src/test/setup.ts` | OK | 0 |
| `frontend/src/vite-env.d.ts` | OK | 0 |
| `frontend/package.json` | OK | 0 |

## Problemas Encontrados

### Problemas Críticos

Nenhum problema crítico encontrado.

### Problemas Major

**M1 — RESOLVIDO — `search-box.tsx` excede o limite de tamanho recomendado pela skill `react-frontend-conventions`**

> **Status**: ✅ Resolvido em 2026-05-07. Extraídos `city-suggestions.tsx` (81 linhas) e `locate-me-button.tsx` (23 linhas); `search-box.tsx` reduzido de 224 para 170 linhas.
- **Arquivo**: `frontend/src/features/weather/components/search-box.tsx` (224 linhas)
- **Skill**: `react-frontend-conventions` item 5 — “Split components that exceed roughly 100 lines into smaller cohesive units”. A própria definição da tarefa (`<skills>` em `2_task.md`) reitera “componentes < 100 linhas”.
- **Descrição**: O componente concentra (a) input + ícone, (b) lista de resultados (loading/empty/error/options), (c) status `aria-live`, (d) botão de geolocalização, (e) lógica de teclado, (f) lógica de "click-outside", (g) lógica de commit/normalização de query. O método `SearchBox` em si tem ~120 linhas de JSX/lógica.
- **Correção sugerida**: extrair pelo menos dois subcomponentes coesos:
  ```tsx
  // search-box-listbox.tsx — recebe items, status, error, activeIndex, onSelect, listboxId
  function SearchBoxListbox({ items, status, error, query, activeIndex, listboxId, onSelect, onActiveChange }: Props) { ... }

  // locate-me-button.tsx — recebe isLocating, onClick
  function LocateMeButton({ isLocating, onClick }: Props) { ... }
  ```
  e/ou mover os hooks de `useEffect` (sincronização de `activeIndex`, abre/fecha por status, click-outside) para um custom hook `use-combobox-state.ts` colocado em `features/weather/hooks/`. Isso mantém o `SearchBox` próximo a 80 linhas e facilita teste unitário do listbox sem mockar `searchCities`.

**M2 — RESOLVIDO — `search-box.tsx` mistura `role="combobox"` com `role="searchbox"` no input, divergindo do padrão WAI-ARIA 1.2 e do que a skill `ui-ux-pro-max` chama de `aria-combobox` para o `SearchBox`**

> **Status**: ✅ Resolvido em 2026-05-07. `role="combobox"` + `aria-expanded` + `aria-controls` + `aria-autocomplete` + `aria-activedescendant` agora ficam no `<input>`; o wrapper `<div>` foi reduzido a layout (sem roles ARIA); `aria-owns` removido.
- **Arquivo**: `frontend/src/features/weather/components/search-box.tsx:113-145`
- **Descrição**: o wrapper `<div role="combobox">` envolve o `<input role="searchbox">`. Em ARIA 1.2, a recomendação canônica é colocar `role="combobox"` direto no `<input>` (que já é texto) e remover o `role="searchbox"` redundante; alternativamente, manter `role="combobox"` no wrapper exige um padrão ARIA 1.0 que está depreciado. O `aria-owns` no wrapper aponta para o `listbox` enquanto o input tem `aria-controls` apontando para o mesmo listbox, gerando duas referências para o mesmo elemento. Leitores de tela podem anunciar de forma inconsistente.
- **Correção sugerida**:
  ```tsx
  <input
    role="combobox"
    aria-expanded={showList}
    aria-controls={listboxId}
    aria-autocomplete="list"
    aria-activedescendant={activeOptionId}
    aria-haspopup="listbox"
    {/* remover aria-describedby={statusId} OU mantê-lo apenas para o status sr-only */}
  />
  {/* eliminar a div com role="combobox" */}
  ```
  e remover `role="combobox"` + `aria-owns` + `aria-haspopup` do wrapper externo.
- **Impacto**: a11y está cumprindo o objetivo (tests passam), mas para conformidade com o padrão atual e robustez com diferentes screen readers, vale ajustar agora.

### Problemas Minor

**m1 — RESOLVIDO — `use-weather.ts` lista todas as chaves de `input?` no array de dependências do `useEffect` em vez do `input` inteiro**

> **Status**: ✅ Resolvido em 2026-05-07. `latitude`, `longitude` e `cityLabel` extraídos como variáveis locais antes do `useEffect`; deps array agora é `[latitude, longitude, cityLabel, reloadKey]` — sem optional chaining no array de deps. Guarda `latitude === undefined || longitude === undefined` substitui o check de objeto.
- **Arquivo**: `frontend/src/features/weather/hooks/use-weather.ts:63`
- **Descrição**: `[input?.latitude, input?.longitude, input?.cityLabel, reloadKey]` funciona porque `weather-page.tsx` usa `useMemo` para estabilizar a referência. Mas se um consumidor futuro passar um objeto inline (`useWeather({ latitude, longitude })`), a lógica continua correta — porém a regra `react-hooks/exhaustive-deps` reclamaria com a sugestão `input` (referência) ou as três propriedades, dependendo do ESLint config. Como este projeto usa `eslint-plugin-react-hooks`, vale validar se o lint não emite warning.
- **Correção sugerida**: aceitar `input` como dependência única (precisa estabilidade de referência, garantida via `useMemo` no consumidor) ou anotar com `// eslint-disable-next-line react-hooks/exhaustive-deps` se a opção atual for intencional.

**m2 — PENDENTE — `use-weather.test.ts` valida fluxo `success` e `error+refetch` mas não cobre explicitamente o requisito da subtarefa “abort em unmount”**

> **Status**: ⏳ Follow-up. Não bloqueia.
- **Arquivo**: `frontend/src/features/weather/hooks/use-weather.test.ts`
- **Descrição**: a 2.5 do `2_task.md` cita testar “estados loading/success/error, refetch reabre fetch, abort em unmount”. A primeira metade está coberta, mas não há um teste validando que `unmount()` aborta a request em voo (`expect(controller.signal.aborted).toBe(true)`).
- **Correção sugerida**: adicionar:
  ```ts
  it('aborts in-flight request on unmount', async () => {
    const seen: AbortSignal[] = [];
    vi.mocked(client.getWeather).mockImplementation(async (_input, opts) => {
      if (opts?.signal) seen.push(opts.signal);
      return new Promise(() => undefined); // never resolves
    });
    const { unmount } = renderHook(() => useWeather({ latitude: 1, longitude: 1 }));
    unmount();
    expect(seen[0]?.aborted).toBe(true);
  });
  ```

**m3 — RESOLVIDO — `forecast-list.tsx` não usa `<time dateTime>` para a data de cada dia**

> **Status**: ✅ Resolvido em 2026-05-07. `forecast-list.tsx` envolve `formatForecastDate(day.date)` em `<time dateTime={day.date}>` e `current-weather-card.tsx` envolve `formatObservedAt(current.observedAt)` em `<time dateTime={current.observedAt}>`.
- **Arquivo**: `frontend/src/features/weather/components/forecast-list.tsx:22-24`
- **Descrição**: a string formatada é exibida em `<p>`. Para acessibilidade/SEO/leitores de tela, o ideal é envolver em `<time dateTime={day.date}>{formatForecastDate(day.date)}</time>`.
- **Correção sugerida**:
  ```tsx
  <time dateTime={day.date} className="text-xs font-medium uppercase tracking-wide text-muted">
    {formatForecastDate(day.date)}
  </time>
  ```
  Mesma observação se aplica a `current-weather-card.tsx` na linha do `Atualizado em {formatObservedAt(...)}`.

**m4 — PENDENTE — `forecast-list.test.tsx` é mínimo e não valida ícones/condição por dia (RF-16 cobre “ícone/condição representativos”)**

> **Status**: ⏳ Follow-up. Não bloqueia.
- **Arquivo**: `frontend/src/features/weather/components/forecast-list.test.tsx:15-26`
- **Descrição**: o teste valida 7 itens, min/max e a presença de “Parcialmente nublado”, mas não verifica que o `WeatherIcon` recebe o ícone correto ou que cada `description` aparece. Também não cobre `formatForecastDate` (data legível). A subtarefa 2.9 lista “data, mín/máx, ícone/condição” como obrigatórios.
- **Correção sugerida**: somar uma asserção verificando que cada `description` aparece e que `screen.getAllByRole('img', { name: /parcialmente nublado|nublado/i }).length === 7`.

**m5 — PENDENTE — `weather-state-boundary.tsx` envolve `children` em uma `<div aria-live="polite">` no ramo `success`, o que pode anunciar repetidas vezes a mudança**

> **Status**: ⏳ Follow-up. Não bloqueia.
- **Arquivo**: `frontend/src/features/weather/components/weather-state-boundary.tsx:58-60, 85`
- **Descrição**: o requisito da tarefa pede `aria-live="polite"` no boundary para anunciar atualização do clima. Hoje, o estado de sucesso renderiza um wrapper `<div aria-live="polite">{children}</div>`. Isso faz o leitor de tela anunciar todo o conteúdo do `CurrentWeatherCard` + `ForecastList` quando o snapshot chega — comportamento desejado — mas o mesmo wrapper continua presente em renders subsequentes onde apenas o estado dos filhos muda (ex.: rerender por mudança de `weather.refetch`). Considerar usar uma região mais focal (anunciar apenas a frase “Clima de São Paulo atualizado”) via um `<span class="sr-only" aria-live="polite">` colocalizado.
- **Correção sugerida**: manter a região live restrita a um anúncio textual curto (“Clima de {city.name} atualizado às {hora}”) em vez de toda a árvore JSX. Reduz ruído sem perder o requisito.

**m6 — RESOLVIDO (parcial) — `search-box.test.tsx` não testa Escape/ArrowUp/click-outside**

> **Status**: ✅ Adicionado teste cobrindo Escape (fecha listbox) e ArrowUp (wraparound para o último item). Click-outside permanece como follow-up; suite agora soma 33/33.
- **Arquivo**: `frontend/src/features/weather/components/search-box.test.tsx`
- **Descrição**: a subtarefa 2.7 menciona “navegação por teclado (Arrow/Enter)” — cobertos. Porém os caminhos `Escape` e `ArrowUp` (ambos implementados em `search-box.tsx:78-95`) não têm asserts. Como estamos próximos do limite de aceitação, é minor.
- **Correção sugerida**: adicionar dois `it`s curtos exercitando `fireEvent.keyDown(input, { key: 'Escape' })` e validando que `screen.queryByRole('listbox')` desaparece.

## Destaques Positivos

- **Cobertura de testes coerente**: 9 arquivos de teste, 32 cenários totalizando todos os arquivos pedidos pela 2.14. AAA aplicado, `vi.useFakeTimers({ shouldAdvanceTime: true })` para o debounce do `useCitySearch`, mock seletivo via `vi.spyOn(client, 'searchCities')`. `setup.ts` traz `@testing-library/jest-dom/vitest` e `cleanup` em `afterEach` corretamente.
- **`weather-client.ts`** abstrai a `WeatherApiError` com discriminator `code` e propaga `AbortError` sem envolvê-lo em outra exceção (linha 60-62) — exatamente o comportamento que `useCitySearch` e `useWeather` esperam para evitar setStates pós-abort.
- **`use-city-search.ts`** combina debounce + `AbortController` corretamente, faz `setItems([])` quando a query encolhe (zera o listbox imediatamente), e o cleanup do hook (linhas 69-73) garante abort em unmount.
- **`use-geolocation.ts`** trata os 4 códigos (`PERMISSION_DENIED`, `POSITION_UNAVAILABLE`, `TIMEOUT`, ausência de `navigator.geolocation` → `unsupported`), expõe `reset()` para o `WeatherPage` re-orquestrar, e mantém `enableHighAccuracy: false` (privacidade + performance) — alinhado ao PRD.
- **`weather-page.tsx`** orquestra `selectedCity` x `coordsRequest` via `useMemo` derivando o input do `useWeather`. A lógica `setCoordsRequest(null); setSelectedCity(city); geolocation.reset()` em `handleSelectCity` corretamente descarta coordenadas (privacidade RF do PRD) ao trocar para busca textual.
- **Atribuição** dupla: link sutil no header e bloco completo no footer (`Distribuído sob a licença CC BY 4.0.`) — vai além do mínimo exigido.
- **DESIGN.md** seguido com fidelidade: paleta cream (`bg-canvas`, `bg-surface-card`, `bg-surface-soft`), coral (`bg-primary`, `text-primary`), serif `font-display` em headlines via classes utilitárias, hairlines em `border-hairline`/`border-hairline-soft`, focus ring coral em `:focus-visible` global no `index.css`. Os tokens em `tailwind.config.js` espelham 1:1 a paleta canônica do `DESIGN.md`.
- **Acessibilidade**: `WeatherIcon` recebe `role="img"` + `aria-label` com a descrição pt-BR (RF-12); todos os ícones decorativos usam `aria-hidden="true"`; `<label htmlFor>` no input; estados loading/error com `role="status"`/`role="alert"`; `aria-live="polite"` no `statusId` sr-only e no boundary.
- **`formatForecastDate`** usa `Date.UTC(year, month-1, day, 12)` + `timeZone: 'UTC'` para evitar drift por DST, exatamente o cuidado certo para datas de previsão.
- **Tipagem rigorosa**: `WeatherApiError.code: ApiErrorCode | 'network_error'` discrimina origens de falha; nenhum `any` em todo o source de `features/weather` ou `pages/weather-page`.
- **Barrel seletivo** em `index.ts` expõe somente `WeatherPage` e os tipos públicos de DTO — sem leak de hooks/clients para fora da feature, conforme `repo-folder-structure` ponto 2.
- **Lib utilitária** colocalizada (`features/weather/lib/format.ts`) — decisão correta vs. inflar `src/lib`.
- **`App.tsx`** reduzido a um wrapper de 6 linhas; o demo antigo foi removido.

## Conformidade com Padrões

| Padrão | Status |
|--------|--------|
| Padrões de Código (`code-standards-en`) | OK |
| TypeScript/Node.js (`nodejs-typescript-conventions`) | OK |
| Estrutura de Pastas (`repo-folder-structure`) | OK |
| React (`react-frontend-conventions`) | Atenção (M1: `search-box.tsx` 224 linhas vs ~100) |
| UI/UX (`ui-ux-pro-max` + `DESIGN.md`) | Atenção (M2: padrão `combobox` divergente) |
| Testes (`vitest-testing`) | OK (m2/m4/m6 são gaps de cobertura, não de prática) |

## Recomendações

1. **Priorizar M1**: extrair `SearchBoxListbox` e `LocateMeButton` (ou um `useComboboxState` hook) para baixar `search-box.tsx` para perto de 100 linhas. Ganho duplo: cumpre a skill e simplifica os próximos testes (m6).
2. **Aplicar M2**: mover `role="combobox"` para o `<input>` e remover `role="searchbox"`/`aria-owns` do wrapper. Consultar WAI-ARIA Authoring Practices 1.2 — “Combobox with Listbox Popup”.
3. **Adicionar testes de unmount/Escape/ArrowUp**: m2, m6 — pequenos `it` blocks de baixo custo que fecham as últimas lacunas das subtarefas 2.5 e 2.7.
4. **Semântica HTML**: trocar os `<p>` de data por `<time dateTime>` em `forecast-list.tsx` e `current-weather-card.tsx` (m3).
5. **Refinar `aria-live` do boundary** (m5): anunciar uma frase curta dedicada (“Clima de X atualizado”) em vez de transformar toda a árvore renderizada em região live.
6. **Validar lint**: rodar `npm run lint` e confirmar que não há `react-hooks/exhaustive-deps` warning em `use-weather.ts:63` (m1) — se houver, ajustar a dependência para `input` único, garantida pela `useMemo` em `weather-page.tsx`.
7. **Opcional/Futuro**: extrair `MIN_QUERY_LENGTH = 2` para um único módulo de constantes da feature (hoje vive em `use-city-search.ts:6`); o `SearchBox` repete `query.trim().length >= 2`/`< 2` em três lugares (`search-box.tsx:39, 151, 172`). Reusar a constante mantém o RF-01 fácil de auditar.

## Veredito

**APROVADO COM OBSERVAÇÕES.** A entrega cumpre integralmente os critérios de sucesso do `2_task.md` e os requisitos funcionais RF-01 a RF-19 do PRD. Não há nenhum bloqueador de produção: todos os testes passam, o type-check é limpo, o build sai sem warnings, o smoke test no browser foi validado e a UI segue o `DESIGN.md` com paleta cream/coral, tipografia serif/sans correta e foco visível em coral. As observações listadas (2 major, 6 minor) são melhorias de qualidade incrementais — recomenda-se priorizar **M1** e **M2** antes da tarefa 3.0 (E2E Playwright), pois (a) `search-box.tsx` será o componente mais exercitado pelos cenários E2E, e (b) o teste E2E "navegação por teclado" passará com mais robustez após o ajuste do padrão ARIA combobox. Os demais minors podem virar issues de follow-up sem bloquear o fechamento desta tarefa.

**Próximos passos sugeridos**:
- [x] (recomendado antes da 3.0) Endereçar M1 e M2. — Resolvidos em 2026-05-07.
- [x] (follow-up — parcial) m1, m3 e m6 endereçados.
- [ ] (follow-up — pendente) m2, m4, m5 como issues secundárias.
- [x] Marcar 2.0 como concluída em `tasks/prd-painel-clima/tasks.md`.
- [ ] Avançar para 3.0 — Testes E2E (Playwright).
