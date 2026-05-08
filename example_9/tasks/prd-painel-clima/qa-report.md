# Relatório de QA — Painel de Clima

## Resumo

- **Data**: 2026-05-07
- **Status**: REPROVADO COM RESSALVAS (1 bug Alta + 1 Média + 2 Baixas)
- **Total de Requisitos**: 19 (RF-01..RF-19)
- **Requisitos Atendidos**: 18/19 totalmente; **RF-09** parcialmente (falha em homônimos e em fluxo de geolocalização sem cityLabel)
- **Bugs Encontrados**: 4 (1 Alta, 1 Média, 2 Baixas)
- **Tasks (`tasks.md`)**: 1.0 e 2.0 marcadas como concluídas; **3.0 (E2E Playwright) ainda em aberto**.

## Ambiente

- Backend: `http://localhost:3001` (Express + Open-Meteo BFF)
- Frontend: `http://localhost:5174` (Vite + React, `VITE_API_URL=http://localhost:3001`)
- Ferramentas: Playwright MCP (browser_navigate/snapshot/click/type/press_key/evaluate/take_screenshot/console_messages/network_requests/resize)
- Provedor externo (Open-Meteo) acessado de verdade — sem mocks no backend.

## Requisitos verificados

### Busca de cidade

| ID | Requisito | Status | Evidência |
|---|---|---|---|
| RF-01 | Busca inicia a partir de 2 caracteres | PASSOU | Com `s` (1 char) lista não abre; com `São` (3) abre 5 sugestões. Backend retorna 422 para `q<2`. (`qa-02-autocomplete.png`) |
| RF-02 | Lista mostra nome + região/estado + país | PASSOU | Cada `option` exibe nome em destaque e `Região, País` (ex.: `São Paulo` / `São Paulo, Brasil`). |
| RF-03 | Selecionar cidade carrega clima | PASSOU | Clique e Enter (teclado) carregam o card e a previsão. (`qa-07-sp-current-and-forecast.png`) |
| RF-04 | Mensagem clara quando nada encontrado | PASSOU | `Nenhuma cidade encontrada para "zzzzzqqqq".` no listbox + `aria-live` "Nenhuma cidade encontrada.". (`qa-04-no-results.png`) |

### Geolocalização

| ID | Requisito | Status | Evidência |
|---|---|---|---|
| RF-05 | Controle visível "Usar minha localização" | PASSOU | Botão presente ao lado da busca em todos os estados. |
| RF-06 | Permissão somente sob ação explícita | PASSOU | `useGeolocation` chama `getCurrentPosition` apenas no `request()` exposto, acionado pelo clique do botão. Inspeção do código + verificação de que não há prompt no carregamento da página. |
| RF-07 | Busca textual continua plena se permissão for negada | PASSOU | Após denial simulado, listbox/seleção de cidade continuam funcionais. |
| RF-08 | Mensagem amigável em falha de geolocalização | PASSOU | `role=alert` exibe `Permissão de localização negada. Use a busca textual para continuar.` (`qa-05-geo-denied.png`) |

### Clima atual

| ID | Requisito | Status | Evidência |
|---|---|---|---|
| RF-09 | Nome da cidade (e região/país) referente ao resultado | **FALHOU (parcial)** | Em São Paulo / Recife / Salvador o card mostra nome correto. Em **homônimos** (`Rio` → seleciona Wisconsin) o card mostra `Rio de Janeiro` em vez de `Rio, Wisconsin`. Em fluxo de geolocalização sem cityLabel o card mostra `Localização selecionada`. (Ver BUG-01 / BUG-04 em `bugs.md`.) |
| RF-10 | Temperatura atual em °C | PASSOU | Ex.: `24°C`. |
| RF-11 | Sensação térmica em °C | PASSOU | Ex.: `Sensação térmica de 23°C`. |
| RF-12 | Condição em texto pt-BR + ícone | PASSOU | Ex.: `Céu limpo`, `Predominantemente limpo`, `Chuva fraca`, `Chuvisco moderado`, com `<img alt>`. |
| RF-13 | Vento em km/h e umidade em % | PASSOU | Ex.: `Vento 11 km/h`, `Umidade 51%`. |
| RF-14 | Horário de referência (timestamp local) | PASSOU | Ex.: `Atualizado em 07 de mai., 20:45` (`<time>`). |

### Previsão para 7 dias

| ID | Requisito | Status | Evidência |
|---|---|---|---|
| RF-15 | 7 dias incluindo o atual | PASSOU | Lista de 7 `<li>` com datas `qui., 07 de mai.` ... `qua., 13 de mai.`. |
| RF-16 | Cada item: data, mín, máx, ícone+condição | PASSOU | Ex.: `qui., 07 de mai. — Parcialmente nublado — 29°C/18°C`. |

### Estados / erros

| ID | Requisito | Status | Evidência |
|---|---|---|---|
| RF-17 | Estado de carregamento | PASSOU | Texto `Carregando clima…` exibido enquanto a chamada está pendente (verificado com fetch atrasado). (`qa-09-loading.png`) |
| RF-18 | Mensagem amigável em provider indisponível + retry | PASSOU | Resposta 502 forçada produz `Não conseguimos carregar o clima — Provedor de clima indisponível.` com botão `Tentar novamente`, em `role=alert`. (`qa-08-error-with-retry.png`) |
| RF-19 | Estado vazio inicial | PASSOU | Tela inicial mostra `Comece buscando uma cidade` com chamada para `Usar minha localização`. (`qa-01-empty-state.png`) |

## Testes E2E executados (via Playwright MCP)

| # | Fluxo | Resultado | Observações |
|---|---|---|---|
| 1 | Estado vazio inicial | PASSOU | RF-19. Sem clima carregado, sem erro; CTA visíveis. |
| 2 | Busca por `s` (1 char) | PASSOU | Listbox não abre; backend retorna 422 com mensagem pt-BR. |
| 3 | Busca por `São` → seleciona São Paulo | PASSOU | RF-01..03, RF-09..16 cobertos. |
| 4 | Busca por `zzzzzqqqq` | PASSOU | RF-04. Mensagem "Nenhuma cidade encontrada para …". |
| 5 | Busca por `Rio` → seleciona Wisconsin (Setas+Enter) | **FALHOU** | RF-09. Card exibe `Rio de Janeiro` (BUG-01). Tab/Enter/Setas/Escape funcionam. |
| 6 | `Usar minha localização` com permissão negada | PASSOU | RF-07/RF-08. Mensagem em `role=alert`. |
| 7 | `Usar minha localização` com permissão concedida | PASSOU FUNCIONALMENTE / NIT UX | RF-05/RF-06. Card carrega, mas exibe `Localização selecionada` (BUG-04). |
| 8 | Provider 502 (fetch interceptado) | PASSOU | RF-18. Erro + retry. |
| 9 | Provider lento (4–6 s) | PASSOU | RF-17. Loading visível. |
| 10 | Navegação 100% por teclado | PASSOU | Tab passa por header link → input → botão → opções; Setas movem na listbox; Enter seleciona; Escape fecha. |
| 11 | Mobile (390×844) — vazio e carregado | PASSOU | Layout adaptado. (`qa-10-mobile-empty.png`, `qa-11-mobile-loaded.png`) |
| 12 | Console / network sem erros | PASSOU | 0 erros em `browser_console_messages level=error`. Apenas chamadas para `/api/v1/cities/search` e `/api/v1/weather`. |

## Acessibilidade (WCAG 2.2 AA)

- [x] Navegação completa por teclado (Tab/Shift+Tab, Setas, Enter, Escape) — funcional.
- [x] Combobox com `<label>` associado via `for`/`id` (rótulo "Buscar cidade").
- [x] `role="combobox"` + `role="listbox"` + `role="option"` + `aria-expanded` + `aria-live="polite"` para contagem de sugestões — implementado.
- [x] Botão "Usar minha localização" com texto visível.
- [x] Ícones decorativos com `aria-hidden="true"`; ícones informativos (condição climática) com `<img alt>` descritivo (`Céu limpo`, `Chuvisco fraco` etc.).
- [x] Contraste AA: amostras retornaram entre **5.13:1** e **17.50:1** (sobre fundo cream `#FAF9F5`); inclui texto auxiliar 12 px medium e marca em `#CC785C`.
- [x] Heading hierarchy: `h1` → `h2` → `h3` consistente.
- [x] `role="alert"` em mensagens críticas (geo error, weather error).
- [x] Landmarks `<header>` `<main>` `<footer>` presentes.
- [ ] **Falha**: `<html lang="en">` em conteúdo pt-BR (BUG-02 — WCAG 3.1.1).
- [ ] **Falha**: `<title>Vite + React</title>` (BUG-03 — WCAG 2.4.2).
- [ ] Não auditado: foco visível em `:focus-visible` para todos os componentes (revisão visual recomendada em hardware real).

## Bugs encontrados

Detalhes em `bugs.md`. Resumo:

| ID | Sev | Resumo |
|---|---|---|
| BUG-01 | Alta | Homônimos resolvem para a cidade errada (envio de label parcial → re-geocoding por nome no backend). Afeta RF-09. |
| BUG-02 | Média | `<html lang="en">` em pt-BR (WCAG 3.1.1). |
| BUG-03 | Baixa | `document.title` "Vite + React" não descritivo (WCAG 2.4.2). |
| BUG-04 | Baixa/UX | Geolocalização sem cityLabel mostra `Localização selecionada` em vez do nome da cidade (RF-09). |

## Verificações de tasks (`tasks.md`)

- [x] 1.0 Backend BFF Open-Meteo — endpoints `/api/v1/cities/search` e `/api/v1/weather` respondem corretamente, com validação Zod, mapeamento WMO em pt-BR, atribuição.
- [x] 2.0 Frontend feature `weather` + página integrada — WeatherPage compõe SearchBox + CurrentWeatherCard + ForecastList + WeatherStateBoundary.
- [ ] **3.0 Testes E2E (Playwright) com fixtures determinísticas — NÃO EXECUTADO**: existe `playwright.config.ts` e `e2e/`, mas a checklist em `tasks.md` permanece desmarcada e não houve verificação automatizada. Recomenda-se rodar `npm run test:e2e` antes do deploy e cobrir os fluxos listados na techspec § "Testes E2E".

## Conclusão

A implementação está **funcionalmente sólida** para os fluxos felizes (busca textual, seleção, exibição do clima atual e previsão de 7 dias, estados de loading/erro/vazio, geolocalização concedida e negada). A acessibilidade está em bom nível (combobox ARIA correto, contraste AA, navegação por teclado, `aria-live`, `role="alert"`).

Entretanto, **não recomendo aprovar** para release sem corrigir **BUG-01** (homônimos) — é um defeito de integridade de dados visível ao usuário e quebra RF-09. **BUG-02** (`lang="en"`) é uma correção trivial e deve ir junto.

Bloqueadores para release:
1. BUG-01 (Alta) — RF-09.
2. BUG-02 (Média) — WCAG 3.1.1.

Não bloqueadores, mas recomendados:
- BUG-03, BUG-04, conclusão da Task 3.0 (E2E).

## Anexos / Evidências

- `qa-01-empty-state.png` — RF-19, estado vazio inicial (desktop).
- `qa-02-autocomplete.png` — RF-01/RF-02, listbox com sugestões.
- `qa-03-weather-loaded.png` — RF-09..16, clima de São Paulo (golden path).
- `qa-04-no-results.png` — RF-04, nenhum resultado.
- `qa-05-geo-denied.png` — RF-08, erro de permissão.
- `qa-06-geo-success-generic-name.png` — BUG-04, fallback `Localização selecionada`.
- `qa-07-sp-current-and-forecast.png` — RF-09..16 com `Frei Paulo` (mostra que o nome exibido coincide com o selecionado quando a label é única).
- `qa-08-error-with-retry.png` — RF-18, erro de provider + retry.
- `qa-09-loading.png` — RF-17, estado de carregamento.
- `qa-10-mobile-empty.png` — responsivo mobile, estado vazio.
- `qa-11-mobile-loaded.png` — responsivo mobile, com clima.
