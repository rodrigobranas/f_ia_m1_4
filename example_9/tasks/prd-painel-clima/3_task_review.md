# Review: Tarefa 3.0 — Testes E2E (Playwright) com fixtures determinísticas

**Revisor**: AI Code Reviewer
**Data**: 2026-05-07
**Arquivo da task**: `tasks/prd-painel-clima/3_task.md`
**Status**: APROVADO COM OBSERVAÇÕES

## Resumo

A tarefa entrega uma suíte E2E enxuta e bem estruturada que cobre os 5 cenários canônicos do techspec (golden path, geolocalização concedida/negada, cidade inexistente e provedor indisponível com retry), executando em ~6 s — bem abaixo do orçamento de 60 s. Toda a infraestrutura está no lugar: `playwright.config.ts` orquestra `webServer` para backend (`PORT=3001`) e frontend (`VITE_API_URL=http://localhost:3001`, `--port 5174 --strictPort`) em paralelo; `e2e/support/mock-open-meteo.ts` provê helpers idiomáticos com fixtures versionadas em `e2e/fixtures/`; e a spec usa exclusivamente seletores acessíveis (`getByRole`/`getByLabel`) sem `setTimeout`/`waitForTimeout` arbitrários.

A decisão arquitetural mais sensível desta entrega é interceptar o BFF (`/api/v1/cities/search` e `/api/v1/weather`) em vez dos endpoints upstream da Open-Meteo, contrariando a leitura literal de subtarefa 3.4 e do techspec. A motivação é correta: `page.route` só captura tráfego originado pelo browser, e o PRD proíbe o frontend de chamar a Open-Meteo diretamente — portanto o browser **só** vê requisições ao BFF. A documentação do desvio em `CLAUDE.md` é clara, e o helper `blockOpenMeteoUpstream` foi exposto como defesa-em-profundidade. Considero o desvio aceitável (detalhamento abaixo), mas vale ser explícito sobre o que essa escolha **não** cobre: o fluxo controller→service→data-client do backend não é exercitado nesses E2E (ele é coberto pelos 60/60 testes da camada backend).

A modificação cirúrgica em `search-box.tsx` (incluir `(status === 'success' && hasMinQuery)` na condição `showList`) é **necessária e legítima**: sem ela, o estado vazio "Nenhuma cidade encontrada para 'X'" só existe em `aria-live` (sr-only), não na UI visível, deixando RF-04 (cidade inexistente) inacessível a usuários sem leitor de tela. Não é scope creep — é correção do RF-04 detectada via E2E.

Resultados validados localmente nesta revisão:

- `npm run test:e2e` — **5/5 passam** em 6.3 s (golden path 1.1 s, geolocation granted 275 ms, denied 1.1 s, unknown city 559 ms, retry 1.1 s).
- `cd backend && npm test` — **60/60 passam** em ~0.4 s.
- `cd frontend && npm test` — **33/33 passam** em ~1.8 s.

## Arquivos Revisados

| Arquivo | Status | Problemas |
|---------|--------|-----------|
| `package.json` (raiz) | OK | 0 |
| `playwright.config.ts` | Observações | 1 minor |
| `e2e/weather.spec.ts` | Observações | 2 minor |
| `e2e/support/mock-open-meteo.ts` | Observações | 1 minor |
| `e2e/fixtures/geocoding-sao-paulo.json` | OK | 0 |
| `e2e/fixtures/geocoding-empty.json` | OK | 0 |
| `e2e/fixtures/forecast-sao-paulo.json` | OK | 0 |
| `e2e/fixtures/forecast-error.json` | OK | 0 |
| `.gitignore` (raiz) | OK | 0 |
| `frontend/src/features/weather/components/search-box.tsx` | OK | 0 |
| `CLAUDE.md` | OK | 0 |

## Problemas Encontrados

### Problemas Críticos

Nenhum problema crítico encontrado.

### Problemas Major

Nenhum problema major encontrado.

### Problemas Minor

**m1 — Desvio do techspec na superfície de interceptação merece comentário no próprio código (não só em `CLAUDE.md`)**

- **Arquivo**: `e2e/support/mock-open-meteo.ts:13-14`
- **Descrição**: As constantes `CITIES_ROUTE_PATTERN = '**/api/v1/cities/search*'` e `WEATHER_ROUTE_PATTERN = '**/api/v1/weather*'` apontam ao BFF, mas o nome do módulo (`mock-open-meteo.ts`) e os tipos de fixture (`geocoding-…`, `forecast-…`) sugerem interceptação direta da Open-Meteo, exatamente como o techspec § "Testes E2E (Playwright)" e a subtarefa 3.4 descrevem (`page.route('**/geocoding-api.open-meteo.com/**', ...)`). Quem ler só este arquivo vai assumir que a interceptação acontece no upstream e ficar confuso quando inspecionar fixtures cuja shape não bate com o payload bruto da Open-Meteo (e.g., `geocoding-sao-paulo.json` está no formato `City[]` do BFF, não no formato `{ results: [...] }` da Open-Meteo).
- **Correção sugerida**: Adicionar um comentário curto no topo do helper explicando a escolha e o porquê, e/ou renomear o módulo para `mock-bff.ts`. Exemplo de comentário:
  ```ts
  // Interceptação no nível do BFF, não da Open-Meteo upstream.
  // Justificativa: o PRD proíbe o frontend de chamar Open-Meteo direto,
  // logo `page.route` (que só vê tráfego do browser) precisa cobrir os
  // endpoints expostos pelo backend. Ver CLAUDE.md § "Testes E2E (Playwright)".
  // Fixtures seguem a forma canônica do BFF (City[] / WeatherSnapshot).
  ```
  (Manter o nome do arquivo é OK se o comentário deixar a intenção explícita.)

**m2 — `unmockGeocoding` exportado mas não utilizado**

- **Arquivo**: `e2e/support/mock-open-meteo.ts:53-55`
- **Descrição**: `unmockGeocoding` é simétrico a `unmockForecast`, mas nenhum teste o usa. Em compilações futuras com `noUnusedLocals`/`noUnusedParameters` ou linters mais estritos isso pode aparecer como ruído. `blockOpenMeteoUpstream` (linha 61) tem justificativa explícita (defesa em profundidade); `unmockGeocoding` não.
- **Correção sugerida**: Remover `unmockGeocoding` agora; reintroduzir quando algum cenário exigir reconfigurar a rota de geocoding mid-test. Alternativa: adicionar um comentário `// kept symmetric to unmockForecast for future cenarios` e justificar.

**m3 — Spec usa `test.describe` sem `test.describe.configure({ mode: 'serial' })`, dependendo apenas do `workers: 1` global**

- **Arquivo**: `e2e/weather.spec.ts:8`
- **Descrição**: A configuração global `fullyParallel: false` + `workers: 1` em `playwright.config.ts:10,13` garante execução serial — atualmente o pipeline está estável (5/5 em 6.3 s). Mas se algum mantenedor futuro habilitar `fullyParallel: true` ou aumentar `workers`, esses testes podem ficar flakey por compartilharem o mesmo backend (cada teste muda o estado do BFF? Não, porque `page.route` é por contexto/page e os mocks são isolados). O risco é baixo, mas declarar a intenção em código é mais robusto que confiar na config.
- **Correção sugerida**: Adicionar `test.describe.configure({ mode: 'serial' })` logo após `test.describe('Painel de Clima', () => {` ou — alternativa equivalente e melhor para a vida útil do projeto — habilitar `fullyParallel: true` e `workers: 2+` (cada teste já é independente, então tende a paralelizar bem) e ganhar mais headroom no orçamento de 60 s.

**m4 — `playwright.config.ts` usa `process.env.E2E_FRONTEND_PORT ?? 5174` mas passa o número via string ao `--port` sem checar interferência com `npm run dev`**

- **Arquivo**: `playwright.config.ts:41`
- **Descrição**: O comando `npm run dev -- --port ${FRONTEND_PORT} --strictPort` injeta os flags via `--`. Funciona com Vite, mas se a variável `E2E_FRONTEND_PORT` for setada com algo não-numérico, `Number(... ?? 5174)` produzirá `NaN` e o servidor frontend nunca subirá (com mensagem confusa). Risco baixo, mas a validação seria barata.
- **Correção sugerida**: Validar com `Number.isInteger(FRONTEND_PORT) && FRONTEND_PORT > 0` no topo do arquivo, ou pelo menos lançar `throw new Error('E2E_FRONTEND_PORT inválido')`.

### Destaques Positivos

- **Conformidade com `react-frontend-conventions` / `ui-ux-pro-max` (a11y-first selectors)**: 100% dos seletores em `weather.spec.ts` usam `getByRole`, `getByLabel` ou filtros por nome acessível. Zero CSS, zero `data-testid`, zero `getByText` solto. Isso valida implicitamente os rótulos ARIA (`role="combobox"`, `role="listbox" aria-label="Sugestões de cidades"`, `role="article" aria-label="Clima atual em ..."`, `role="region" aria-label="Previsão para os próximos dias"`, `role="alert"`).
- **Conformidade com `vitest-testing` (AAA via `test.step`)**: o golden path (linhas 9-55) decompõe o cenário em passos nomeados (`initial empty state is visible`, `typing surfaces suggestions`, `selecting the first option loads the weather`, `current weather card renders required fields`, `forecast list renders 7 days`), o que melhora a leitura do trace e a navegação no relatório HTML.
- **Cobertura precisa dos requisitos**: cada teste mapeia diretamente a um conjunto de RFs:
  - Test 1 → RF-01, RF-02, RF-03, RF-09 a RF-16, RF-17 (loading), RF-19 (estado vazio inicial).
  - Test 2 → RF-05, RF-06, RF-09 a RF-16.
  - Test 3 → RF-07, RF-08 (texto "busca textual" no `role="alert"`) e fallback para RF-01..RF-03.
  - Test 4 → RF-04 (com a verificação inteligente de `getByRole('option')).toHaveCount(0)`).
  - Test 5 → RF-18 (mensagem amigável + retry funcional, exercitando o `WeatherStateBoundary` e o `refetch` real).
- **Determinismo sem `waitForTimeout`**: todas as esperas são `expect(locator).toBe…()` baseadas em estado da DOM, alinhado a "aguardar `aria-live` ou roles" da subtarefa 3.5/critérios.
- **Fixtures coerentes**: `forecast-sao-paulo.json` tem exatamente 7 itens em `daily` (RF-15), descrições em pt-BR (RF-12), `windSpeedKmh: 12.4` e `humidityPercent: 65` baterão com a expectativa "12 km/h" / "65%" (RF-13) — bom alinhamento entre fixture e formatadores (`formatTemperature`, `formatWindSpeed`, `formatHumidity`).
- **`.gitignore` cuida dos artefatos transientes** (`/test-results/`, `/playwright-report/`, `/blob-report/`, `/playwright/.cache/`).
- **`reuseExistingServer: !process.env.CI`** acelera o ciclo local sem comprometer o CI.
- **`trace: 'retain-on-failure'`, `video: 'retain-on-failure'`, `screenshot: 'only-on-failure'`** são as escolhas certas: zero overhead no green path, evidência rica quando vermelho.

## Conformidade com Padrões

| Padrão | Status |
|--------|--------|
| `code-standards-en` (identificadores em inglês, verbos, sem `any`) | OK |
| `nodejs-typescript-conventions` (TS, ESM, async/await, sem `any`) | OK |
| `vitest-testing` (AAA, sem Supertest; aplicado via `test.step`) | OK |
| `react-frontend-conventions` (seletores por role/label) | OK |
| `ui-ux-pro-max` (a11y básica: `aria-live`, roles, navegação por teclado) | OK (testado implicitamente; falta um asserção explícita de teclado) |
| `repo-folder-structure` (`e2e/` na raiz; `support/` e `fixtures/` separados) | OK |
| Cobertura de RFs (RF-01 a RF-19) | OK |
| Orçamento de tempo (≤ 60 s) | OK (~6 s real) |
| Determinismo (sem `waitForTimeout`/`setTimeout`) | OK |
| Sem chamadas reais à Open-Meteo | OK |

## Avaliações específicas pedidas pelo solicitante

### 1. Conformidade com PRD (RF-04, RF-05/07/08, RF-15/16, RF-17/18) e techspec

- **RF-04 (cidade inexistente)** — atendido. Test 4 valida o estado vazio dentro do listbox; o ajuste em `search-box.tsx` foi necessário para tornar a mensagem visualmente acessível.
- **RF-05/07/08 (geolocalização)** — atendidos. Test 2 cobre concedida → clima; Test 3 cobre negada → mensagem com `role="alert"` contendo "permissão" e orientando "busca textual" (a UI mapeia `PERMISSION_DENIED` para essa cópia em `use-geolocation.ts:73`), seguido de fluxo textual concluído. RF-06 (permissão sob clique explícito) é coberto implicitamente: o helper só dispara `request()` ao clicar no botão.
- **RF-15/16 (previsão 7 dias)** — atendido. Test 1 verifica `getByRole('listitem')).toHaveCount(7)` no `<section role="region" aria-label="Previsão para os próximos dias">`. Os campos de cada item (data/min/max/ícone) não são individualmente assertados, o que é OK — esse nível de granularidade é coberto em `forecast-list.test.tsx`.
- **RF-17 (loading)** — exercitado durante o golden path (sem assert dedicado). Não é problema; o `WeatherStateBoundary` é unit-testado.
- **RF-18 (mensagem amigável + retry)** — atendido. Test 5 valida o `role="alert"` com texto "Não conseguimos carregar o clima", a presença do botão "Tentar novamente", e o comportamento do clique disparando nova requisição (re-mock para sucesso → carta volta a aparecer). Excelente cobertura.
- **Techspec § "Testes E2E (Playwright)"** — todos os 5 cenários estão presentes; a única divergência é a superfície de interceptação (BFF em vez de upstream), tratada na seção 3 abaixo.

### 2. Conformidade com skills nos arquivos E2E

Todas as skills ativas são respeitadas:

- **`vitest-testing`** — `test.step` aplicado para AAA explícito; sem Supertest; sem fake timers (Playwright tem suas próprias esperas baseadas em DOM).
- **`react-frontend-conventions`** — seletores por role/label, alinhados ao manifesto da skill ("queries acessíveis preferidas a seletores frágeis"). A spec é, de fato, um teste de UI ponta a ponta.
- **`code-standards-en`** — todos os nomes de teste e identificadores em inglês (`mockGeocoding`, `unmockForecast`, `blockOpenMeteoUpstream`, `loadFixture`, `fulfillJson`, `MockForecastInput`); cópia em pt-BR só em assert de texto da UI (correto, pois o produto é em pt-BR).
- **`ui-ux-pro-max`** — a11y verificada via roles e mensagens textuais. Lacuna leve: nenhum teste exercita explicitamente a navegação por teclado (ArrowDown/Enter no listbox), embora `search-box.test.tsx` (unit) já cubra esse caminho. Não é regressão — apenas observação.

### 3. Desvio arquitetural (interceptar BFF em vez de upstream)

**Veredito**: aceitável e correto, com a ressalva de documentar in-code (m1).

**Por que é a escolha certa pragmaticamente**:

1. `page.route` opera no nível do browser. Como o PRD proíbe o frontend de chamar Open-Meteo, o browser jamais emite tráfego para `*.open-meteo.com` — então `page.route('**/geocoding-api.open-meteo.com/**', ...)` interceptaria zero requisições e os testes dependeriam do backend real chamando Open-Meteo (violando o requisito "nenhum teste depende da rede externa").
2. Para interceptar Open-Meteo no servidor sem mudar código de produção, seria preciso (a) injetar uma URL base configurável no backend (`OPEN_METEO_BASE_URL`) e apontar para um servidor mock local, ou (b) usar MSW server-side ou nock. Ambos são mais robustos, mas adicionam complexidade fora do escopo desta tarefa.
3. A escolha atual cobre o que E2E deve cobrir (contrato frontend↔BFF + experiência do usuário) e delega a verificação do fluxo controller→service→data-client aos 60 testes do backend, que **já mockam `global.fetch`** (`backend/tests/integration/weather.routes.test.ts`). Pirâmide de testes saudável.

**O que essa escolha não cobre**:

- Validação Zod nos parâmetros (mas backend tem testes específicos: 422 quando `q.length<2`, 400 quando `lat` fora de range).
- Mapeamento WMO → pt-BR (`weatherCodeMap`) — backend tem unit tests.
- Tratamento de `ProviderError` → status 502 — backend tem teste de integração.

Como follow-up oportunístico (não bloqueante), considere abrir issue para introduzir `OPEN_METEO_BASE_URL` no backend em uma versão futura, permitindo um cenário E2E "full stack" como complemento (não substituto) ao atual.

### 4. Modificação em `search-box.tsx` é apropriada ou scope creep?

**Apropriada — não é scope creep.** Análise:

- A condição original `showList = isOpen && (status === 'loading' || items.length > 0 || Boolean(error))` significa que, quando o BFF retorna `[]` para um termo válido (≥ 2 chars), o dropdown **não abre**. A mensagem "Nenhuma cidade encontrada para X" existe no `CitySuggestions` (linha 47), mas só é renderizada se `showList` for `true`. Resultado: usuário sem leitor de tela vê uma busca silenciosa — ele digita, nada acontece, o `aria-live` (sr-only) anuncia "Nenhuma cidade encontrada" mas isso não é visível.
- O ajuste — `(status === 'success' && hasMinQuery)` adicionado à condição — abre o listbox para mostrar exatamente esse `<li>` de fallback. Mantém o `aria-live` para leitores de tela e ainda exibe a mensagem visualmente. Comportamento consistente com RF-04 ("o sistema deve exibir mensagem clara quando nenhuma cidade for encontrada").
- O teste unitário existente (`search-box.test.tsx`) continua passando (33/33), o que confirma que nenhuma regressão foi introduzida nos cenários de loading/seleção/keyboard.
- A descoberta veio do E2E (Test 4 falharia com a versão antiga porque o listbox nunca apareceria). Isso é exatamente o valor de testes E2E: surface bugs de UX que unit tests perdem.

Recomendação opcional: adicionar um teste unitário em `search-box.test.tsx` cobrindo o caso "0 resultados → listbox visível com texto de empty state" para travar a regressão sem depender do E2E. Não é bloqueante.

### 5. Issues concretos a corrigir antes de fechar a tarefa

Nenhum bloqueante. Os 4 itens minor (m1, m2, m3, m4) podem ser endereçados em follow-up sem impactar o critério de sucesso da tarefa.

### 6. Veredito

**APROVADO COM OBSERVAÇÕES.** A entrega cumpre todos os critérios de sucesso da tarefa 3.0, valida os fluxos críticos do PRD, está dentro do orçamento de tempo (~6 s vs 60 s alvo), respeita as skills aplicáveis, e o desvio arquitetural é justificado. As observações m1–m4 são polimentos opcionais.

## Recomendações

1. **(m1)** Adicionar comentário no topo de `e2e/support/mock-open-meteo.ts` explicando a escolha de interceptar BFF e a forma das fixtures.
2. **(m2)** Remover `unmockGeocoding` (não utilizado) ou justificar com comentário de simetria.
3. **(m3)** Declarar `test.describe.configure({ mode: 'serial' })` na suíte ou — preferível — habilitar `fullyParallel: true` com `workers: 2+` para ganhar headroom.
4. **(m4)** Validar `FRONTEND_PORT`/`BACKEND_PORT` numéricos no boot do `playwright.config.ts`.
5. **(opcional)** Adicionar unit test em `search-box.test.tsx` cobrindo "0 resultados → listbox visível com 'Nenhuma cidade encontrada'", travando a regressão localmente sem depender do E2E.
6. **(opcional, follow-up)** Considerar introduzir `OPEN_METEO_BASE_URL` no backend para destravar um cenário E2E "full stack" complementar (sem substituir o atual).
7. **(opcional)** Adicionar um cenário E2E dedicado a navegação por teclado (Tab → input → ArrowDown → Enter) para garantir RF/acessibilidade no nível ponta a ponta.

## Veredito final

**APROVADO COM OBSERVAÇÕES.** Pode marcar todas as subtarefas (3.1–3.6) como concluídas. A suíte é determinística, rápida, acessível e cobre os 5 cenários canônicos. Os 4 pontos minor são melhorias incrementais, não bloqueadores. A correção em `search-box.tsx` é uma melhoria genuína de UX descoberta pelo próprio E2E (RF-04 visualmente acessível) e não compromete o escopo. O desvio de "interceptar BFF em vez de Open-Meteo upstream" é a leitura correta do que `page.route` permite, dado que o PRD proíbe o frontend de chamar Open-Meteo direto — manter essa decisão como documentação no código (item 1 das recomendações) é o último ajuste para deixar a entrega completa.
