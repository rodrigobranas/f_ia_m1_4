# Tarefa 1.0: Backend — estender forecast Open-Meteo com pressão, precipitação e visibilidade

## Visão geral

Ampliar o BFF do Painel de Clima para expor, no mesmo `GET /api/v1/weather`, os campos `pressureHpa`, `precipitationMm` e `visibilityKm` em `current` e `precipitationSumMm` em `daily`. A extensão é realizada na **mesma chamada externa** já existente à Open-Meteo (apenas mais parâmetros em `current=`/`daily=`); não há novos endpoints, integrações nem alteração de status codes. Os campos são opcionais para honrar RF-18 quando o provider não os retornar.

<skills>
### Conformidade com skills

- `repo-folder-structure` — modificações respeitam o fluxo `controllers → services → data/clients`.
- `express-rest-http` — payload retro-compatível, status codes inalterados, OpenAPI atualizado, `fetch` nativo mantido.
- `nodejs-typescript-conventions` — TS only, ESM, `async/await`, sem `any`, campos opcionais tipados explicitamente.
- `code-standards-en` — identificadores em inglês (`pressureHpa`, `precipitationMm`, `visibilityKm`), funções verbais.
- `vitest-testing` — Vitest + `vi`, AAA, integração HTTP **sem** Supertest (instanciar `app` e chamar via `fetch` real contra `app.listen(0)`).
</skills>

<requirements>
- Estender `CURRENT_FIELDS` em `openMeteoForecastClient.ts` com `surface_pressure`, `precipitation`, `visibility`; estender `DAILY_FIELDS` com `precipitation_sum`.
- Nenhuma nova chamada externa, nenhuma nova rota, nenhuma nova dependência.
- Campos novos no DTO público são **opcionais** (`pressureHpa?`, `precipitationMm?`, `visibilityKm?`, `precipitationSumMm?`) — quando ausentes no payload da Open-Meteo, devem ser `undefined` (não `null`, não `0`).
- Atualizar `backend/openapi.yaml` marcando os campos como opcionais.
- Manter contrato existente backwards-compatible (clientes antigos continuam funcionando).
- Nada de logs adicionais em caminhos de sucesso; ausência de campo opcional **não** gera `ProviderError`.
</requirements>

## Subtarefas

- [ ] 1.1 Ajustar `backend/src/data/clients/openMeteoForecastClient.ts` para incluir os novos parâmetros e tipar a resposta.
- [ ] 1.2 Estender `backend/src/types/weather.ts` (`RawForecastResult.current`, `CurrentWeather`, `ForecastDay`).
- [ ] 1.3 Atualizar `backend/src/services/weather.service.ts` (`buildCurrent`, `buildDaily`) para mapear os novos campos preservando `undefined`.
- [ ] 1.4 Atualizar `backend/openapi.yaml` documentando os campos opcionais.
- [ ] 1.5 Atualizar/escrever testes unitários do client (montagem de URL e parsing) e do service (mapeamento + ausência).
- [ ] 1.6 Atualizar teste de integração HTTP (`weather.routes.test.ts`) para cobrir presença e ausência dos campos.

## Detalhes de implementação

Ver `tasks/prd-troca-unidades-medida/techspec.md` — seções **Visão dos componentes (Backend)**, **Modelos de dados**, **Pontos de integração** e **Sequenciamento (passo 1)**. Tabela de unidades-base (hPa, mm, km) está na seção **Principais interfaces**.

## Critérios de sucesso

- `GET /api/v1/weather?lat=...&lon=...` retorna 200 com os novos campos quando o mock do `fetch` os entrega; omite quando ausentes.
- Nenhuma regressão nos campos previamente existentes (`temperatureC`, `feelsLikeC`, `windSpeedKmh`, `humidityPercent`, min/max).
- `tsc --noEmit` (ou build do backend) passa sem `any` e sem warnings novos.
- `openapi.yaml` valida sintaticamente e descreve os campos opcionais.
- Suíte de testes do backend verde.

## Testes da tarefa

- [ ] **Unitários** — `backend/tests/unit/data/clients/openMeteoForecastClient.test.ts`: URL contém os novos params; parse aceita resposta com e sem os campos. `backend/tests/unit/services/weather.service.test.ts`: `buildCurrent` mapeia `pressureHpa`/`precipitationMm`/`visibilityKm` quando presentes; mantém `undefined` quando ausentes; `buildDaily` mapeia `precipitationSumMm`.
- [ ] **Integração** — `backend/tests/integration/weather.routes.test.ts`: cenário com payload completo e cenário com payload sem pressão (assegurar 200 e omissão limpa).

## Arquivos relevantes

- `backend/src/data/clients/openMeteoForecastClient.ts`
- `backend/src/types/weather.ts`
- `backend/src/services/weather.service.ts`
- `backend/openapi.yaml`
- `backend/tests/unit/data/clients/openMeteoForecastClient.test.ts`
- `backend/tests/unit/services/weather.service.test.ts`
- `backend/tests/integration/weather.routes.test.ts`
