# Relatório de Code Review — Painel de Clima

## Resumo

- **Data**: 2026-05-07
- **Branch**: `main`
- **Status**: **APROVADO COM RESSALVAS**
- **Arquivos modificados (rastreados)**: 16
- **Arquivos novos (não rastreados, escopo da feature)**: ~58 (código + testes + OpenAPI + e2e)
- **Linhas adicionadas / removidas (rastreados)**: +2793 / −267
- **Linhas novas (código + testes + e2e + lockfiles)**: ~4.630

Escopo do review: tarefas 1.0 (BFF Open-Meteo), 2.0 (feature `weather` no frontend) e 3.0 (Playwright E2E). PRD/TechSpec/Tasks lidos integralmente; `bugs.md` revisado (BUG-01..04 corrigidos com testes de regressão dedicados).

---

## Conformidade com rules / skills do projeto

`.claude/rules/` não existe — o que está documentado em `CLAUDE.md` é a tabela de skills.

| Skill | Status | Observações |
|---|---|---|
| `repo-folder-structure` | OK | Backend organizado em `controllers → services → data` com `lib/`, `schemas/`, `types/`, `middleware/`, `routes/`. Frontend feature colocalizada em `features/weather/{api,hooks,components,lib,types.ts}` e página em `pages/weather-page.tsx`. |
| `express-rest-http` | OK | `/api/v1/cities/search` e `/api/v1/weather` com JSON in/out. Status canônicos 200/400/422/502 efetivamente exercitados pelos testes de integração. `fetch` nativo nas chamadas externas com `AbortSignal.timeout(...)`. OpenAPI 3.0.3 em `backend/openapi.yaml` cobre os dois verbos, schemas e o `ErrorPayload`. |
| `nodejs-typescript-conventions` | OK | TS only, ESM, `async/await`, npm. Sem ocorrências de `any` no código de produção (a única coerção em `httpError.ts` é via cast tipado `(this as { cause?: unknown }).cause = cause` para preencher o `Error.cause` de forma explícita). |
| `code-standards-en` | OK | Identificadores em inglês (`citiesService`, `weatherService`, `mapWeatherCode`, `haversineDistanceKm`); pt-BR restrito a mensagens de erro de UI/RFC. CQS preservada (services puros vs. clients com side-effects). Early-return aplicado em `cities.service`/`weather.service`/`errorHandler`. |
| `react-frontend-conventions` | OK | Componentes funcionais, props explícitas, hooks `use*`, Tailwind, kebab-case nos arquivos. Componentes < 100 linhas (o maior, `search-box.tsx`, tem 176 linhas — ver ressalva R3). Cobertura de testes por componente/hook presente. |
| `ui-ux-pro-max` | OK | Paleta `canvas/cream/coral` aplicada via tokens de Tailwind; `font-display` serif para títulos; `focus-visible` global em `index.css`; `aria-live="polite"`/`role="alert"` nos estados; combobox WAI-ARIA correto (`role="combobox"`, `aria-controls`, `aria-activedescendant`, `aria-autocomplete="list"`); contraste do `text-error` `#c64545` em fundo cream atende AA. |
| `vitest-testing` | OK | Vitest + `vi`, AAA, fake timers no debounce do `use-city-search`, integração HTTP sem `supertest` (Express é exposto via `app.listen(0)` e consumido com `fetch` real, conforme política § 9). Setup do jsdom + `@testing-library/jest-dom` em `frontend/src/test/setup.ts`. |

---

## Aderência à TechSpec

| Decisão técnica | Implementado | Observações |
|---|---|---|
| Dois endpoints REST `/cities/search` e `/weather` no BFF | SIM | `backend/src/routes/index.ts:6-9`. |
| Frontend não chama Open-Meteo direto | SIM | Todo tráfego sai do `weather-client.ts` para `VITE_API_URL`. |
| Validação Zod via schemas em `schemas/weather.schema.ts` | SIM | `citySearchQuerySchema` e `weatherQuerySchema` com `z.coerce.number()` para query params; tipos derivados via `z.infer`. |
| Status canônicos 400/422/502 | SIM | Schema falha → `BadRequestError` (400); `q < 2` no service → `ValidationError` (422); `ProviderError` → 502. Cobertos pelos testes de integração. |
| Tradução WMO em pt-BR + `attribution` no payload | SIM | `lib/weatherCodeMap.ts` cobre todos os códigos previstos pela techspec mais fallback `unknown`; `weather.service.ts:170` injeta `{ provider: 'Open-Meteo', url }`. |
| Privacidade: lat/lon nunca em logs | SIM | `middleware/errorHandler.ts:23-35` sanitiza `lat`/`lon`/`latitude`/`longitude` da querystring. Verificado no log dos testes de integração (`route":"/api/v1/weather?lat=***&lon=***"`). |
| `X-Request-Id` aceito/ecoado, fallback `randomUUID` | SIM | `middleware/errorHandler.ts:14-21`. Apenas em rotas que passam pelo middleware de contexto (registrado em `app.ts:12` antes das rotas — OK). |
| `AbortSignal.timeout(5000)` nos clients e mapeamento `AbortError`/`TimeoutError` para `ProviderError('timeout')` | SIM | `data/clients/openMeteoForecastClient.ts:48-49`, `openMeteoGeocodingClient.ts:33-35`. Suporte a `process.env.OPEN_METEO_TIMEOUT_MS` opcional, conforme techspec. |
| Estrutura DTO (`City`, `CurrentWeather`, `ForecastDay`, `WeatherSnapshot`) | SIM | `backend/src/types/weather.ts` espelhada em `frontend/src/features/weather/types.ts`. |
| Hooks `use-city-search` (debounce ≥300 ms + abort) e `use-weather` (refetch + abort em unmount) | SIM | `hooks/use-city-search.ts:43-66` e `hooks/use-weather.ts:38-62`. |
| `WeatherStateBoundary` com `aria-live` para loading/empty/error e botão "tentar novamente" | SIM | `components/weather-state-boundary.tsx`. |
| Atribuição visível Open-Meteo | SIM | Header e footer de `weather-page.tsx` (linhas 61-69 e 129-141). |
| 5 cenários E2E (techspec § Testes E2E) | SIM | `e2e/weather.spec.ts` cobre golden path, geo concedida, geo negada, cidade inexistente, provider unavailable + 1 extra para BUG-02/03. |
| BUG-01..04 corrigidos | SIM | `bugs.md` cita as correções; ver § Verificação de bugs abaixo. |

**Desvio relevante (intencional, fora da techspec):** o `weather.service.ts` agora faz uma 2ª chamada à Geocoding API para reconciliar nome da cidade via haversine — solução para BUG-01/04. Isso adiciona uma chamada externa por requisição, conforme já alertado pelo "necessita pesquisa" da seção *Riscos conhecidos* da techspec. Aceito; ver R1.

---

## Verificação de bugs (regressão)

| Bug | Status | Verificação |
|---|---|---|
| BUG-01 (homônimos) | OK | Frontend envia `formatCityLabel(selectedCity)` (`weather-page.tsx:22`). Backend faz `geocodingClient.search(label, 10)` e seleciona o match mais próximo das coordenadas via `haversineDistanceKm` (`services/weather.service.ts:92-110`), com teto de 50 km. Coberto por `weather.service.test.ts > picks the geocoding match closest...` e `weather.routes.test.ts > BUG-01`. |
| BUG-02 (`html lang`) | OK | `frontend/index.html:2` agora `pt-BR`. Coberto por E2E `document declares pt-BR ...`. |
| BUG-03 (title) | OK | `<title>Painel de Clima</title>` em `frontend/index.html:7`. Coberto pelo mesmo E2E. |
| BUG-04 (geo sem `cityLabel`) | OK | `weather.service.ts:130` deriva busca via `deriveCityNameFromTimezone` (`lib/geo.ts:20`); fallback final continua `Localização selecionada`. Coberto por `weather.service.test.ts > resolves the city from timezone...` e `weather.routes.test.ts > BUG-04`. |

---

## Tasks verificadas

| Task | Status | Observações |
|---|---|---|
| 1.0 Backend BFF Open-Meteo | COMPLETA | Todos os subitens 1.1–1.14 entregues. Endpoints, OpenAPI, middleware de erro com sanitização de coords, clientes com timeout, schemas Zod, tradução WMO. |
| 2.0 Frontend feature `weather` + página | COMPLETA | Subitens 2.1–2.14 entregues. Inclui dois componentes não previstos (`city-suggestions.tsx`, `locate-me-button.tsx`, `weather-icon.tsx`) extraídos de `search-box.tsx`/`current-weather-card.tsx` para manter < 100 linhas — boa prática, dentro do espírito do skill. |
| 3.0 E2E Playwright | COMPLETA | Subitens 3.1–3.6 entregues. Fixtures determinísticas, `webServer` em paralelo, helpers em `e2e/support/mock-open-meteo.ts` interceptando o BFF (não o upstream — comentário `mock-open-meteo.ts:6-12` explica corretamente). 6 specs verdes (5 cenários + 1 regressão BUG-02/03). |

---

## Testes

Coverage não foi configurado (sem `npm run test:coverage`). A suíte é, contudo, ampla:

- **Backend (vitest)** — 9 arquivos, **72 testes** ✓ (`backend/tests/unit/**`, `backend/tests/integration/weather.routes.test.ts`).
  - Schemas, weather code map, httpError, geo helpers, ambos os clients Open-Meteo, services e rotas integradas.
- **Frontend (vitest + jsdom + Testing Library)** — 9 arquivos, **33 testes** ✓ (`frontend/src/features/weather/**` + `frontend/src/pages/weather-page.test.tsx`).
- **E2E (Playwright Chromium)** — 1 arquivo, **6 testes** ✓ (`e2e/weather.spec.ts`).

Total: **111 testes verdes, 0 falhas, 0 skipped.**

```text
backend  : 9 files / 72 tests passed (671ms)
frontend : 9 files / 33 tests passed (1.55s)
e2e      : 6 tests passed (6.8s)
```

---

## Problemas encontrados

| Severidade | Arquivo | Linha | Descrição | Sugestão |
|---|---|---|---|---|
| Baixa (R1) | `backend/src/services/weather.service.ts` | 158-165 | `forecastClient.get` e `resolveCity` (que faz mais 1 ou 2 chamadas à Geocoding) executam em sequência. Para coordenadas via geolocalização isso pode somar 2-3 RTTs externos antes da resposta. | Quando `cityLabel` está presente, paralelizar `Promise.all([forecastClient.get(...), geocodingClient.search(label, 10)])` e descartar com haversine no fim. Cuidado com logs/timeouts. Não bloqueante (P95 ainda dentro do orçamento de 1,5 s nos testes locais). |
| Baixa (R2) | `backend/src/controllers/cities.controller.ts` (l.26-30) e `weather.controller.ts` (l.30-34) | — | `toBadRequestError` está duplicado nos dois controllers. | Mover para `lib/httpError.ts` (`fromZodError(error: ZodError): BadRequestError`) — DRY. |
| Baixa (R3) | `frontend/src/features/weather/components/search-box.tsx` | 1-176 | 176 linhas, ligeiramente acima da meta < 100 linhas do skill `react-frontend-conventions`. A composição com `CitySuggestions`/`LocateMeButton` já ajudou; restou orquestração (estado/keyboard handlers). | Extrair `useSearchBoxState` (custom hook) com `query/committedValue/activeIndex/isOpen` e o `handleKeyDown`. Ganhos modestos; opcional. |
| Baixa (R4) | `backend/src/schemas/weather.schema.ts` | 5-14 | Schema declara `q.min(1)`; a regra ≥2 chars é aplicada no service (`MIN_QUERY_LENGTH`). É intencional para diferenciar 400 (input ausente) de 422 (regra de negócio), mas a techspec/PRD descrevem `q: string min 2` no schema. | Documentar a separação no próprio schema com um comentário curto, ou alinhar techspec à implementação ao revisar a próxima versão. Não bloqueante: o OpenAPI já alerta "mínimo 2 caracteres efetivos (regra de negócio)". |
| Baixa (R5) | `frontend/src/features/weather/components/search-box.tsx` | 148-158 | O `<span aria-live="polite">` concatena várias expressões `cond && string`, e quando `cond=false` o React renderiza `false` (silenciado). Funciona, mas pode confundir leitores de tela em transições rápidas (`'success' && items.length === 0 && hasMin && 'Nenhuma...'`). | Calcular uma única `statusMessage` no corpo do componente e renderizá-la unicamente quando truthy: `{statusMessage && <span aria-live="polite">{statusMessage}</span>}`. |
| Baixa (R6) | `backend/src/middleware/errorHandler.ts` | 56-76 | O log estrutural só ocorre no caminho de erro. Sucessos (200) não são logados — coerente com a privacidade (evita logar `lat/lon` mesmo sanitizados em alta cardinalidade), mas a techspec previa `info` para sucesso. | Decidir: ou logar sucesso com `route` sanitizada (manter sanitização) e `durationMs`, ou registrar no documento que sucesso é silencioso por privacidade. Não bloqueante. |
| Baixa (R7) | `backend/openapi.yaml` | 8-9 | `servers: - url: http://localhost:3000`. O playwright e o backend dev rodam em 3001 quando há e2e; ainda assim 3000 é o default do `index.ts`. Ok como referência. | Adicionar `description: dev` e considerar uma 2ª entrada `http://localhost:3001` para e2e. Cosmético. |
| Baixa (R8) | `backend/tests/unit/data/clients/openMeteoGeocodingClient.test.ts` (não inspecionei linha a linha) e `weather-page.test.tsx` | — | A suíte não mede coverage. | Adicionar `--coverage` opcional via `npm run test:coverage` quando uma meta for definida. |
| Informativa | `backend/src/index.ts` | 9-11 | Log de boot via `console.log` literal (sem JSON). | Aceitável para mensagem de boot única; alinhar com o estilo dos logs de erro caso futuras métricas exijam. |
| Informativa | Repositório | — | Existem 11 PNGs de QA em `tasks/prd-painel-clima/` versionados (`qa-*.png`). | Considerar mover para `tasks/prd-painel-clima/qa-evidence/` ou ajustar `.gitignore` se forem consideradas voláteis. Não bloqueante. |

Nenhum problema de segurança ou de privacidade identificado. Coordenadas, cabeçalhos e querystrings sensíveis são consistentemente sanitizados antes de chegarem ao log.

---

## Pontos positivos

- **Separação de camadas exemplar**: controllers ⇆ services ⇆ data clients é honesta — services não fazem `fetch` direto, controllers só validam e delegam, clients abstraem `fetch` + erro de rede.
- **Tipagem ponta-a-ponta**: `City`, `CurrentWeather`, `ForecastDay`, `WeatherSnapshot` simétricos entre `backend/src/types/weather.ts` e `frontend/src/features/weather/types.ts`. Schemas Zod com `z.infer` evitam duplicação.
- **Tratamento de erro coerente**: `ProviderError`, `ValidationError`, `BadRequestError`, `NotFoundError` mapeiam para um `ErrorPayload` único; `errorHandler.ts` centraliza serialização + logging + sanitização.
- **Acessibilidade levada a sério**: combobox WAI-ARIA correto, `aria-live` em loading/empty/error, `role="alert"` para erros, `:focus-visible` em `index.css`, `aria-label` em ícones.
- **DESIGN.md aplicado consistentemente**: tokens de cor `canvas/cream/coral` no `tailwind.config.js`, tipografia serif para `font-display`, hairlines, sombras suaves em cards.
- **Disambiguação de homônimos via haversine** (BUG-01) é uma solução elegante e ainda dentro do PRD (sem provider novo).
- **E2E com fixtures versionadas** garantindo determinismo; o helper `mock-open-meteo.ts` documenta a decisão de interceptar a borda do BFF (não o upstream) com clareza.
- **Privacidade**: lat/lon sanitizados nos logs do `errorHandler` — provado pela saída dos testes de integração (`route":"/api/v1/weather?lat=***&lon=***"`).
- **DI nos services e controllers** (`createCitiesService(client)`, `createCitiesController(service)`) facilita testes sem mexer em estado global.

---

## Recomendações

1. **Paralelizar forecast + geocoding** em `weather.service.getSnapshot` quando `cityLabel` está presente (R1). Pequeno ganho de P95.
2. **Extrair `fromZodError`** para `lib/httpError.ts` (R2). Remove duplicação entre os dois controllers.
3. **Reduzir orquestração no `SearchBox`** com um hook `useSearchBoxState` (R3). Opcional.
4. **Unificar a string de status no SearchBox** num único `statusMessage` (R5). Pequeno ganho de robustez para SR.
5. **Decidir política de logs de sucesso** (R6) — logar com sanitização ou documentar silêncio intencional.
6. **Configurar `npm run test:coverage`** (R8) e estabelecer um piso (e.g., 85% lines) quando o time tiver consenso.
7. **Documentar o split 400 vs 422 no `weather.schema.ts`** (R4) — comentário curto evita surpresas.

---

## Conclusão

A entrega cobre, com qualidade alta e bem testada, todas as RFs do PRD e todos os itens da TechSpec/Tasks. A arquitetura está bem separada, a privacidade é respeitada, a acessibilidade foi tratada com cuidado, e os bugs identificados na fase de QA têm fix verificado por testes de regressão dedicados (unit + integração + E2E). Os 111 testes (72 backend + 33 frontend + 6 E2E) passam de forma estável.

As ressalvas apontadas são **não bloqueantes** (todas Baixa/Informativa) e podem ser endereçadas em iteração de polimento. Recomendo **aprovar com ressalvas** e abrir tickets para R1, R2 e R8 (os com maior retorno: latência, DRY e cobertura medida).
