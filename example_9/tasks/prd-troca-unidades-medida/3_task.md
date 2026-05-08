# Tarefa 3.0: Testes E2E (Playwright) cobrindo troca de unidades, performance e acessibilidade

## Visão geral

Acrescentar cenários de E2E ao Painel de Clima usando Playwright, com Open-Meteo interceptado por `page.route` e fixture determinística que inclui os novos campos (pressão, precipitação, visibilidade). Os cenários validam comportamento de produto e métricas de aceitação do PRD: padrão métrico ao abrir, troca em < 300 ms sem nova request, preservação ao trocar cidade (RF-16), reset por reload (RF-15), operação só por teclado e omissão graciosa quando o provider não retorna alguma medida (RF-18).

<skills>
### Conformidade com skills

- `vitest-testing` — política de testes do repo (E2E ficam em Playwright; não usar Supertest).
- `react-frontend-conventions` — testes E2E como mecanismo principal de verificação de UI integrada.
- `code-standards-en` — identificadores em inglês nos specs e fixtures.
</skills>

<requirements>
- Estender `e2e/weather.spec.ts` (criar se não existir) sem regressão dos cenários do Painel de Clima.
- Open-Meteo continua interceptado: nenhum tráfego real para `geocoding-api.open-meteo.com` ou `api.open-meteo.com` durante os testes; fixture do forecast deve incluir `surface_pressure`, `precipitation`, `visibility` e `precipitation_sum`.
- Asserções de **ausência** de novas requests no momento da troca de unidade (`page.on('request', ...)` ou contagem por `page.route`).
- Asserção de **tempo de troca < 300 ms** medido por `performance.now()` injetado no test (`page.evaluate`), conforme objetivo do PRD.
- Cenário acessibilidade: navegação só por teclado, foco visível e mudança anunciada via `aria-live`.
- `playwright.config.ts` reutilizado (já existe), iniciando backend e frontend em paralelo via `webServer`.
</requirements>

## Subtarefas

- [ ] 3.1 Atualizar fixture do forecast Open-Meteo para incluir os novos campos.
- [ ] 3.2 Cenário “padrão métrico”: abrir painel e validar `°C`, `km/h`, `hPa`, `mm`, `km`.
- [ ] 3.3 Cenário “troca para imperial”: clicar/teclar no toggle e validar `°F`, `mph`, `inHg`, `in`, `mi`; confirmar **0 novas requisições** entre o estado pré e pós-troca; tempo de troca < 300 ms.
- [ ] 3.4 Cenário “preservação ao trocar cidade” (RF-16): trocar cidade após o toggle e confirmar que a unidade ativa permanece.
- [ ] 3.5 Cenário “reset por reload” (RF-15): após acionar imperial, recarregar página e confirmar volta ao métrico.
- [ ] 3.6 Cenário “teclado”: focar o toggle por `Tab`, alternar com `Space`/`Enter`, validar foco visível e `aria-checked`.
- [ ] 3.7 Cenário “provider sem pressão” (RF-18): fixture sem `surface_pressure`; demais medidas continuam corretas em ambos os sistemas; linha de pressão omitida ou exibe `—`.

## Detalhes de implementação

Ver `tasks/prd-troca-unidades-medida/techspec.md` — seção **Abordagem de testes → Testes E2E (Playwright)**. Manter o padrão de mocks já adotado no Painel de Clima (`page.route('**/api.open-meteo.com/**', ...)`).

## Critérios de sucesso

- Suíte Playwright verde em CI local (`npx playwright test`) sem flakes em 3 execuções consecutivas.
- Tempo de troca de unidade abaixo de 300 ms em ambiente padrão de CI.
- Nenhuma chamada de rede a Open-Meteo durante a troca de unidade.
- Cenário de teclado passa em todos os browsers configurados no `playwright.config.ts`.
- Cobertura dos cenários listados nos critérios do PRD (RF-01..RF-19 cobertos por testes desta tarefa em conjunto com as Tarefas 1.0 e 2.0).

## Testes da tarefa

- [ ] **E2E** — `e2e/weather.spec.ts` com os cenários 3.2–3.7. (Esta tarefa não tem testes unitários/integração próprios; eles foram cobertos nas Tarefas 1.0 e 2.0.)

## Arquivos relevantes

- `e2e/weather.spec.ts` (modificado/novo)
- `e2e/fixtures/open-meteo-forecast.json` ou equivalente da fixture (modificado/novo, conforme padrão atual do repo)
- `playwright.config.ts` (sem mudanças esperadas; ajustar somente se algum cenário exigir override de timeout)
