# Tarefa 2.0: Tradução de páginas (Painel de Clima + Troca de Unidades) e cobertura E2E

## Visão geral

Concluir a internacionalização migrando as páginas de produto para `t(...)`: Painel de Clima (`weather-page`, `current-weather-card`, `forecast-list`, `search-box`, `use-city-search`) e Troca de Unidades (`unit-toggle`). Inclui o helper `weather-code-i18n.ts` que traduz `weatherCode` no frontend mantendo o `description` retornado pelo backend como fallback (cumpre RF8 e a restrição "mensagens originadas no backend são exibidas conforme retornadas") e a extensão de `format.ts` para receber `locale: Locale` em `Intl.DateTimeFormat`. Fecha a entrega com a suíte E2E (Playwright) cobrindo todos os cenários do PRD e checagem manual de contraste/foco contra `DESIGN.md`.

<skills>
### Conformidade com skills

- `nodejs-typescript-conventions` — TS-only, ESM, sem `any`, npm.
- `react-frontend-conventions` — componentes funcionais TSX, hooks `use*`, props explícitas, Tailwind.
- `code-standards-en` — identificadores em inglês (`describeWeather`, `Locale`); chaves de i18n em inglês (`home.title`, `state.loading`, `code.61`).
- `repo-folder-structure` — helpers de WMO em `features/weather/lib/`; recursos centralizados em `src/i18n/locales/`.
- `ui-ux-pro-max` — revisão visual após migração para evitar quebra de layout com strings PT (mais longas); foco visível e contraste WCAG 2.1 AA mantidos.
- `vitest-testing` — Vitest + `vi`, AAA; `i18n.changeLanguage` real em testes (sem mock do i18next).
- Playwright (E2E) — `e2e/i18n.spec.ts`; `page.route` para mocks de backend conforme convenção do repo (ver `CLAUDE.md → Testes E2E`).
</skills>

<requirements>
- RF6, RF7 do PRD: 100% dos textos estáticos das páginas no escopo com versões em PT/EN; troca reflete em até 1 segundo na viewport atual.
- RF8 do PRD: chave de tradução ausente cai no inglês; código WMO sem mapeamento cai no `description` do backend.
- RF9, RF10, RF11 do PRD: validações de formulário, mensagens de estados (loading/empty/error) e mensagens originadas no frontend traduzidas; mensagens originadas no backend exibidas conforme retornadas.
- RF12, RF13 do PRD: Painel de Clima e Troca de Unidades 100% traduzidos PT/EN.
- RF15 do PRD: estados (loading/empty/error) das páginas do escopo 100% traduzidos.
- Acessibilidade: `aria-label`s dinâmicos (cards, sections) traduzidos; mensagens de `aria-live` traduzidas.
- Performance: nenhuma requisição HTTP extra de tradução durante a troca (recursos no bundle); orçamento da janela de 1s do PRD respeitado.
- Sem mudança no contrato do backend; OpenAPI permanece intacto.
</requirements>

## Subtarefas

- [ ] 2.1 Popular `frontend/src/i18n/locales/{en-US,pt-BR}/weather.json` com chaves de `home.*`, `current.*`, `forecast.*`, `search.*` e `code.<n>` para todos os WMO codes presentes em `backend/src/lib/weatherCodeMap.ts` (incluindo `code.unknown`).
- [ ] 2.2 Popular `frontend/src/i18n/locales/{en-US,pt-BR}/units.json` com chaves de `metric`, `imperial` e `aria` para o toggle de unidades.
- [ ] 2.3 Criar `frontend/src/features/weather/lib/weather-code-i18n.ts` com `describeWeather(code, fallback, t)` que retorna `t('weather:code.<n>')` quando a chave existe e `fallback` (descrição vinda do backend) caso contrário.
- [ ] 2.4 Estender `frontend/src/features/weather/lib/format.ts` para aceitar `locale: Locale` em `formatObservedAt` e `formatForecastDate`, repassando para `Intl.DateTimeFormat`.
- [ ] 2.5 Migrar literais para `t(...)` em `frontend/src/pages/weather-page.tsx` (eyebrow, title, subtitle, aria-labels do header).
- [ ] 2.6 Migrar `frontend/src/features/weather/components/current-weather-card.tsx` (rótulos `Now`/`Agora`, `Feels like {{temp}}`, `Wind`, `Humidity`, `Updated at {{date}}`, `aria-label` dinâmico do card) e integrar `describeWeather(...)` com o `description` do backend como fallback.
- [ ] 2.7 Migrar `frontend/src/features/weather/components/forecast-list.tsx` (título, `aria-label` da seção, descrição por dia via `describeWeather`).
- [ ] 2.8 Migrar `frontend/src/features/weather/components/search-box.tsx` (placeholder, label, `aria-label`s, mensagens de `aria-live`, botão de geolocalização).
- [ ] 2.9 Migrar mensagem de erro de `frontend/src/features/weather/hooks/use-city-search.ts` (preferencialmente expondo error code e traduzindo no componente; alternativa mínima: `i18n.t(...)` direto).
- [ ] 2.10 Migrar `unit-toggle` (PRD irmão de Unidades) para `t('units:...')` consumindo `units.json`.
- [ ] 2.11 Atualizar testes unitários de cada componente migrado para incluir um par adicional PT/EN; criar testes para `weather-code-i18n.ts` e `format.ts`.
- [ ] 2.12 Escrever `e2e/i18n.spec.ts` com os 7 cenários definidos no techspec; estender `e2e/weather.spec.ts` se necessário para garantir que a troca de idioma não quebra fluxos existentes.
- [ ] 2.13 Checagem manual contra `DESIGN.md`: contraste e foco do switcher, ausência de quebras de layout em PT (strings tipicamente mais longas), `min-w-0`/`truncate` onde aplicável.
- [ ] 2.14 Cleanup final: rodar `npm run typecheck`, `npm test` e `npm run build` no `frontend/`; rodar `npm run test:e2e` na raiz.

## Detalhes de implementação

Ver `techspec.md`:

- **Arquitetura do sistema → Visão dos componentes (Frontend modificados)**: lista exaustiva dos arquivos a migrar e suas chaves.
- **Arquitetura do sistema → Fluxo de dados**: pipeline `LanguageSwitcher → i18n.changeLanguage → useDocumentLang/useTranslation → t(...) / describeWeather / formatObservedAt`.
- **Design de implementação → Principais interfaces**: assinatura de `describeWeather` e padrão de uso com `useTranslation([...])`.
- **Design de implementação → Modelos de dados**: estrutura recomendada do `weather.json` (incluindo `code.<n>` e `code.unknown`).
- **Pontos de integração**: recursos JSON empacotados pelo Vite — nenhuma chamada HTTP extra; ícone `Globe` do `lucide-react` (já presente).
- **Sequenciamento do desenvolvimento → Ordem de construção (passos 4–7)**: tradução do Painel de Clima, Troca de Unidades, E2E + a11y final, cleanup.
- **Abordagem de testes → Testes unitários / Testes E2E (Playwright)**: lista detalhada dos cenários por arquivo.
- **Considerações técnicas → Riscos conhecidos**: drift PT/EN (cobrir com teste comparando chaves de `weatherCodeMap.ts` vs `weather:code.<n>` em EN), layout quebrado por strings longas, `aria-live` sem tradução, códigos WMO ausentes.

## Critérios de sucesso

- 100% das páginas Painel de Clima e Troca de Unidades operam em PT e EN, sem textos não traduzidos visíveis ao usuário final.
- Trocar idioma durante o uso preserva: rota atual, cidade selecionada, unidade escolhida e dados já carregados (RF5).
- Para `weatherCode` mapeado (ex.: `61`): EN exibe `Light rain`, PT exibe `Chuva fraca`. Para código não mapeado (ex.: `99` hipotético): exibe o `description` retornado pelo backend.
- `formatObservedAt` e `formatForecastDate` produzem saídas localizadas conforme `Intl.DateTimeFormat` para `pt-BR` e `en-US`.
- Suíte E2E `e2e/i18n.spec.ts` passa cobrindo: boot em EN, troca em < 1s sem requests de tradução, persistência intra-sessão, reset por nova sessão, a11y do switcher, estados localizados (502 mockado) e descrições por código WMO.
- Conjunto de chaves `weather:code.<n>` (EN) cobre todos os códigos presentes em `backend/src/lib/weatherCodeMap.ts` (verificado por teste).
- `npm run typecheck`, `npm test`, `npm run build` (frontend) e `npm run test:e2e` (raiz) passam sem regressão.

## Testes da tarefa

- [ ] **Testes unitários**
  - `frontend/src/features/weather/lib/weather-code-i18n.test.ts`: código mapeado retorna a tradução; código mapeado mas chave ausente retorna fallback; código não mapeado retorna fallback; teste comparando o conjunto de chaves de `weatherCodeMap.ts` com `weather:code.<n>` em EN.
  - `frontend/src/features/weather/lib/format.test.ts`: `formatObservedAt(iso, 'en-US')` produz formatação americana; `'pt-BR'` mantém formato atual; idem para `formatForecastDate`.
  - `frontend/src/features/weather/components/current-weather-card.test.tsx`, `forecast-list.test.tsx`, `search-box.test.tsx`: pares PT/EN em cada cenário existente; valida `aria-label`s dinâmicos e mensagens de `aria-live` traduzidas.
  - Teste do `unit-toggle` (PRD irmão): par PT/EN para rótulos `Metric`/`Imperial` e `aria-label`.
- [ ] **Testes de integração**
  - Os testes de componente acima exercem a integração com o singleton real do `i18next` (sem mocks de `i18next`), conforme techspec.
- [ ] **Testes E2E (Playwright)**
  - `e2e/i18n.spec.ts` cobrindo os 7 cenários do techspec:
    1. Boot em EN (`<html lang>` = `en-US`, header em inglês).
    2. Troca em tempo real para PT em < 1s, com `<html lang>` = `pt-BR` e zero requests HTTP de tradução.
    3. Persistência da seleção dentro da sessão (navegar entre estados, buscar cidade).
    4. Reset por nova sessão (nova aba/janela volta a `en-US`).
    5. Acessibilidade do switcher (foco visível, navegação por teclado, `aria-label`/`aria-checked`).
    6. Estados localizados: erro 502 mockado em `**/api/v1/weather**` exibe mensagem traduzida em cada idioma.
    7. Descrições por código WMO: `weatherCode: 61` → `Light rain` (EN) / `Chuva fraca` (PT); código não mapeado → `description` do backend.

## Arquivos relevantes

**Novos**

- `frontend/src/features/weather/lib/weather-code-i18n.ts`
- `frontend/src/features/weather/lib/weather-code-i18n.test.ts`
- `frontend/src/features/weather/lib/format.test.ts`
- `e2e/i18n.spec.ts`

**Modificados**

- `frontend/src/i18n/locales/en-US/weather.json`
- `frontend/src/i18n/locales/en-US/units.json`
- `frontend/src/i18n/locales/pt-BR/weather.json`
- `frontend/src/i18n/locales/pt-BR/units.json`
- `frontend/src/pages/weather-page.tsx`
- `frontend/src/features/weather/components/current-weather-card.tsx` (+ teste)
- `frontend/src/features/weather/components/forecast-list.tsx` (+ teste)
- `frontend/src/features/weather/components/search-box.tsx` (+ teste)
- `frontend/src/features/weather/hooks/use-city-search.ts`
- `frontend/src/features/weather/lib/format.ts`
- `unit-toggle` (componente do PRD irmão de Unidades — caminho exato conforme estado da feature) + teste

**Referência (não modificar)**

- `tasks/prd-internacionalizacao-pt-en/prd.md`
- `tasks/prd-internacionalizacao-pt-en/techspec.md`
- `DESIGN.md`
- `backend/src/lib/weatherCodeMap.ts` (fonte da verdade dos códigos WMO para popular `weather:code.<n>`)
- `playwright.config.ts` e `e2e/support/mock-open-meteo.ts` (fixtures e helpers existentes)

**Backend**

- Sem alterações.
