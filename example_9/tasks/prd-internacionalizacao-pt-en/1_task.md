# Tarefa 1.0: Infraestrutura i18n, `LanguageSwitcher` e tradução do shell global

## Visão geral

Estabelecer a base de internacionalização do frontend com `i18next` + `react-i18next` (recursos JSON empacotados pelo Vite, `lng` padrão `en-US`, `fallbackLng: 'en-US'`, sem persistência), implementar o hook `useDocumentLang` e o componente `LanguageSwitcher` (acessível, alinhado ao `DESIGN.md`) e traduzir o **shell global** da aplicação: header, footer, navegação, mensagens genéricas de erro/validação e estados de loading/empty/error encapsulados pelo `WeatherStateBoundary`. Ao final desta tarefa, a aplicação já permite alternar PT/EN em tempo real, mas as páginas de Painel de Clima e Troca de Unidades ainda exibirão seus textos hardcoded — isso é coberto na Tarefa 2.0.

<skills>
### Conformidade com skills

- `nodejs-typescript-conventions` — TS-only, ESM, sem `any`, npm.
- `react-frontend-conventions` — componentes funcionais TSX, hooks `use*`, props explícitas, Tailwind.
- `code-standards-en` — identificadores em inglês (`Locale`, `LanguageSwitcher`, `useDocumentLang`); microcopy `Português`/`English`; chaves de i18n em inglês.
- `repo-folder-structure` — feature `i18n/` em `src/features/`; recursos centralizados em `src/i18n/locales/`.
- `ui-ux-pro-max` — `LanguageSwitcher` segue paleta cream/coral do `DESIGN.md`, foco visível, contraste WCAG 2.1 AA.
- `vitest-testing` — Vitest + `vi`, AAA; `i18n.changeLanguage` real em testes (sem mock do i18next); Testing Library para componentes.
</skills>

<requirements>
- RF1, RF2, RF3, RF4, RF5 do PRD: `LanguageSwitcher` visível no cabeçalho de todas as páginas do escopo, com exatamente PT-BR/EN-US, indicação visual do ativo, troca em tempo real (sem reload) e preservação do estado funcional/rota da página.
- RF8 do PRD: chave ausente no idioma ativo cai no inglês (`fallbackLng: 'en-US'`).
- RF14 e RF15 do PRD (parcial): componentes globais (header/footer/navegação) e estados (loading/empty/error) encapsulados em `WeatherStateBoundary` 100% traduzidos PT/EN.
- RF16, RF17, RF18 do PRD: idioma padrão `en-US` na primeira renderização; seleção mantida durante a sessão; reset em nova sessão (sem `localStorage`/cookie).
- Acessibilidade: `<html lang>` reflete o idioma ativo; switcher operável por teclado, com `aria-label` traduzido e foco visível; contraste WCAG 2.1 AA.
- Sem mudança no backend e sem novas variáveis de ambiente.
</requirements>

## Subtarefas

- [ ] 1.1 Adicionar dependências `i18next` e `react-i18next` em `frontend/package.json` e instalar via `npm install`.
- [ ] 1.2 Criar `frontend/src/i18n/types.ts` com `Locale`, `SUPPORTED_LOCALES` e `DEFAULT_LOCALE`.
- [ ] 1.3 Criar `frontend/src/i18n/index.ts` inicializando o singleton `i18next` (resources, `lng`, `fallbackLng`, `supportedLngs`, `defaultNS`, `ns`, `interpolation.escapeValue: false`, `react.useSuspense: false`).
- [ ] 1.4 Criar a árvore de arquivos `frontend/src/i18n/locales/{en-US,pt-BR}/{common,weather,units}.json` (esta tarefa popula somente `common.json`; os demais ficam como stubs vazios `{}` para serem preenchidos na Tarefa 2.0).
- [ ] 1.5 Adicionar augmentation de tipos em `frontend/src/types/i18next.d.ts` para autocompletar/checar chaves do `t(...)`.
- [ ] 1.6 Importar `./i18n` em `frontend/src/main.tsx` antes de `<App />`.
- [ ] 1.7 Implementar `frontend/src/features/i18n/hooks/use-document-lang.ts` com listener de `i18next.on('languageChanged', ...)` que atualiza `document.documentElement.lang`.
- [ ] 1.8 Implementar `frontend/src/features/i18n/components/language-switcher.tsx` (acessível por teclado, `aria-label` traduzido, paleta cream/coral, ícone `Globe` do `lucide-react`, microcopy `Português`/`English` sempre nos respectivos idiomas).
- [ ] 1.9 Criar `frontend/src/features/i18n/index.ts` (barrel exportando `LanguageSwitcher`, `useDocumentLang`, `Locale`).
- [ ] 1.10 Popular `frontend/src/i18n/locales/{en-US,pt-BR}/common.json` com strings de header/footer/nav, mensagens genéricas e estados (loading/empty/error).
- [ ] 1.11 Migrar `frontend/src/features/weather/components/weather-state-boundary.tsx` para usar `t('common:...')`.
- [ ] 1.12 Plugar `<LanguageSwitcher />` no header de `frontend/src/pages/weather-page.tsx` (canto direito, conforme techspec) e instalar `useDocumentLang()` na raiz em `frontend/src/App.tsx`.
- [ ] 1.13 Atualizar testes existentes de `WeatherStateBoundary` para validar PT e EN (par adicional por cenário).

## Detalhes de implementação

Ver `techspec.md`:

- **Arquitetura do sistema → Visão dos componentes (Frontend novos/modificados)**: lista de arquivos e responsabilidades.
- **Design de implementação → Principais interfaces**: assinatura do singleton `i18n`, do hook e do componente.
- **Design de implementação → Modelos de dados**: estrutura JSON dos namespaces e formato `dot.case`.
- **Sequenciamento do desenvolvimento → Ordem de construção (passos 1–3)**: bootstrap, hook+switcher e tradução do shell.
- **Considerações técnicas → Principais decisões**: motivos para `i18next`+JSON empacotado, `useSuspense: false`, default `en-US` sem persistência, `<html lang>` sincronizado.
- **Considerações técnicas → Riscos conhecidos**: drift PT/EN, layout quebrado, `aria-live` sem tradução, hook fora do Provider.

## Critérios de sucesso

- A aplicação inicia em `en-US` na primeira renderização e o `<html lang>` reflete `en-US`.
- Clicar no `LanguageSwitcher` e selecionar Português troca o header, footer, navegação e mensagens do `WeatherStateBoundary` para PT em até 1 segundo, sem reload e sem alterar a rota.
- Recarregar a página (nova sessão) volta o idioma para `en-US`; nenhuma escrita em `localStorage`/cookie ocorre.
- Chave ausente em PT cai no texto em EN (sem exibir a key bruta ao usuário).
- `LanguageSwitcher` é navegável por teclado (Tab/Enter/Espaço), tem `aria-label` traduzido e foco visível com contraste WCAG 2.1 AA.
- `npm run typecheck`, `npm test` e `npm run build` no `frontend/` passam sem regressão.

## Testes da tarefa

- [ ] **Testes unitários**
  - `frontend/src/i18n/index.test.ts`: `i18n.language` inicia em `en-US`; `changeLanguage('pt-BR')` resolve e altera o valor; chave inexistente em PT cai no `en-US`; `t('weather:code.61')` ainda devolve a key (já que `weather.json` é stub) — validar fallback gracioso.
  - `frontend/src/features/i18n/hooks/use-document-lang.test.ts`: montar o hook, mudar `i18n.language` e verificar `document.documentElement.lang`.
  - `frontend/src/features/i18n/components/language-switcher.test.tsx`: render com locale ativo; troca via clique; operação por teclado (Tab, Enter, Espaço); `aria-checked`/`aria-current` reflete o ativo; `i18n.language` atualiza após troca.
  - `frontend/src/features/weather/components/weather-state-boundary.test.tsx`: par PT/EN em cada cenário (loading, empty, error, retry) verificando que os textos visíveis correspondem à tradução do idioma ativo.
- [ ] **Testes de integração**
  - Os próprios testes de componente acima exercem a integração `i18n + componente` consumindo o singleton real do `i18next` (sem mocks), conforme techspec.
- [ ] **Testes E2E (se aplicável)**
  - Não nesta tarefa — cobertura E2E completa fica na Tarefa 2.0.

## Arquivos relevantes

**Novos**

- `frontend/src/i18n/index.ts`
- `frontend/src/i18n/index.test.ts`
- `frontend/src/i18n/types.ts`
- `frontend/src/i18n/locales/en-US/common.json`
- `frontend/src/i18n/locales/en-US/weather.json` (stub `{}`)
- `frontend/src/i18n/locales/en-US/units.json` (stub `{}`)
- `frontend/src/i18n/locales/pt-BR/common.json`
- `frontend/src/i18n/locales/pt-BR/weather.json` (stub `{}`)
- `frontend/src/i18n/locales/pt-BR/units.json` (stub `{}`)
- `frontend/src/features/i18n/index.ts`
- `frontend/src/features/i18n/components/language-switcher.tsx`
- `frontend/src/features/i18n/components/language-switcher.test.tsx`
- `frontend/src/features/i18n/hooks/use-document-lang.ts`
- `frontend/src/features/i18n/hooks/use-document-lang.test.ts`
- `frontend/src/types/i18next.d.ts`

**Modificados**

- `frontend/package.json` (deps `i18next`, `react-i18next`)
- `frontend/src/main.tsx`
- `frontend/src/App.tsx`
- `frontend/src/pages/weather-page.tsx` (apenas para plugar o `<LanguageSwitcher />` no header)
- `frontend/src/features/weather/components/weather-state-boundary.tsx`
- `frontend/src/features/weather/components/weather-state-boundary.test.tsx`

**Referência (não modificar)**

- `tasks/prd-internacionalizacao-pt-en/prd.md`
- `tasks/prd-internacionalizacao-pt-en/techspec.md`
- `DESIGN.md`
