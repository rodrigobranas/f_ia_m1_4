# Especificação técnica

## Resumo executivo

A Internacionalização (PT/EN) é uma camada **puramente de apresentação** sobre o frontend. O backend não é alterado: o contrato de `/api/v1/cities/search` e `/api/v1/weather` permanece o mesmo, e o campo `description` (em pt-BR) que hoje acompanha cada `weatherCode` é tratado como **fallback** — quando o idioma ativo for `en-US`, o frontend resolve a descrição a partir do número WMO (`weatherCode`) usando um dicionário próprio. Isso cumpre a restrição do PRD ("mensagens originadas no backend são exibidas conforme retornadas") sem comprometer a UX em inglês.

A solução adota **i18next + react-i18next** com recursos JSON empacotados pelo Vite, namespaces por feature (`common`, `weather`, `units`), `lng: 'en-US'` por padrão, `fallbackLng: 'en-US'` e estado **em memória** (sem `localStorage`/cookie — RF18 do PRD). Um `LanguageSwitcher` no cabeçalho dispara `i18n.changeLanguage(...)`; um pequeno hook (`useDocumentLang`) sincroniza o atributo `<html lang>` para apoiar leitores de tela. Cada literal pt-BR existente em componentes e estados é substituído por `t('namespace:key')`. Nenhuma nova rota e nenhuma nova dependência no backend.

## Arquitetura do sistema

### Visão dos componentes

**Frontend (novos)** — kebab-case nos arquivos; símbolos exportados em `PascalCase`/`camelCase`:

- `src/i18n/index.ts` — inicializa o singleton `i18next` (`use(initReactI18next).init(...)`); exporta `i18n` para `main.tsx`.
- `src/i18n/types.ts` — `Locale = 'en-US' | 'pt-BR'`; constante `SUPPORTED_LOCALES`; `DEFAULT_LOCALE = 'en-US'`.
- `src/i18n/locales/en-US/common.json` — header, footer, navegação, mensagens de erro/validação, estados (loading/empty/error), rótulos de geolocalização e busca.
- `src/i18n/locales/en-US/weather.json` — Painel de Clima: títulos, subtítulos, rótulos de cards, "Sensação térmica", "Próximos dias", "Vento", "Umidade" e namespace `weather.code.<n>` para todos os WMO codes hoje listados em `backend/src/lib/weatherCodeMap.ts`.
- `src/i18n/locales/en-US/units.json` — Painel de Unidades: rótulos do toggle (`Metric`/`Imperial`), `aria-label`s.
- `src/i18n/locales/pt-BR/{common,weather,units}.json` — espelhos dos arquivos en-US com as strings hoje hardcoded em pt-BR.
- `src/features/i18n/hooks/use-document-lang.ts` — efeito que ouve `i18next.on('languageChanged', ...)` e atribui `document.documentElement.lang` ao locale ativo; cumpre requisito de acessibilidade.
- `src/features/i18n/components/language-switcher.tsx` — exporta `LanguageSwitcher`. Botão/menu acessível com dois itens (`Português` / `English`), `role="menu"` ou um `<select>` nativo simples, `aria-label` traduzido, foco visível, ativação por Enter/Espaço; chama `i18n.changeLanguage(locale)`.
- `src/features/i18n/index.ts` — barrel seletivo (`LanguageSwitcher`, `useDocumentLang`, `Locale`).
- `src/features/weather/lib/weather-code-i18n.ts` — mapa puro `code → 'weather.code.<n>'`; função `describeWeather(code, fallback, t)` que retorna `t(key)` quando a chave existe, senão `fallback` (descrição vinda do backend) — cumpre RF8 do PRD.

**Frontend (modificados)**

- `src/main.tsx` — importa `./i18n` antes do `<App />`; envolve a árvore com `I18nextProvider` (`i18n` exportado pelo módulo de inicialização) ou confia no `initReactI18next` (compat por contexto interno). Mantém `<StrictMode>`.
- `src/App.tsx` — instala `useDocumentLang()` na raiz; renderiza `<WeatherPage />` igual a hoje.
- `src/pages/weather-page.tsx` — substitui literais por `t('common:...')` e `t('weather:...')`; posiciona `<LanguageSwitcher />` no canto direito do header (ao lado/no lugar do link de atribuição, que migra para o footer); aria-labels passam a usar `t(...)`.
- `src/features/weather/components/search-box.tsx` — `placeholder`, `label`, `aria-label`s, mensagens dos `aria-live` (`Buscando…`, `N sugestões disponíveis.`, `Nenhuma cidade encontrada.`) traduzidas; texto do botão de geolocalização (`Usar minha localização` / `Use my location`).
- `src/features/weather/components/weather-state-boundary.tsx` — strings de loading/empty/error, título `Não conseguimos carregar o clima`, sub-mensagem padrão e botão `Tentar novamente` traduzidos.
- `src/features/weather/components/current-weather-card.tsx` — rótulos `Agora`, `Sensação térmica de {temp}`, `Vento`, `Umidade`, `Atualizado em {data}`; `aria-label` do card dinâmico (`Clima atual em {city}` / `Current weather in {city}`); descrição do código climático passa por `describeWeather(...)`.
- `src/features/weather/components/forecast-list.tsx` — título `Próximos dias`, `aria-label` da seção e `description` por dia via `describeWeather(...)`.
- `src/features/weather/lib/format.ts` — `formatObservedAt`/`formatForecastDate` recebem `locale: Locale` e passam-no ao `Intl.DateTimeFormat` (`'pt-BR'` ou `'en-US'`); `formatCityLabel` permanece neutro.
- `src/features/weather/hooks/use-city-search.ts` — mensagem de fallback `'Não foi possível buscar cidades.'` deixa de ser literal: o hook expõe um *error code* (já existe `WeatherApiError`) e a tradução acontece no componente; alternativa mínima é manter a mensagem traduzida via `i18n.t(...)` direto.

**Fluxo de dados**

```
LanguageSwitcher → i18n.changeLanguage('pt-BR' | 'en-US')
   ↓ (i18next emit 'languageChanged')
useDocumentLang → <html lang="pt-BR"|"en-US">
useTranslation()  → re-render dos componentes que consomem t()
   ↓
t('weather:home.title') → string traduzida
describeWeather(code, fallback, t) → "Light rain" | fallback ("Chuva fraca")
formatObservedAt(iso, locale) → "07 May, 14:32" | "07 mai., 14:32"
```

## Design de implementação

### Principais interfaces

```ts
// src/i18n/types.ts
export type Locale = 'en-US' | 'pt-BR';
export const SUPPORTED_LOCALES: readonly Locale[] = ['en-US', 'pt-BR'];
export const DEFAULT_LOCALE: Locale = 'en-US';

// src/i18n/index.ts (resumo)
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enCommon from './locales/en-US/common.json';
import enWeather from './locales/en-US/weather.json';
import enUnits from './locales/en-US/units.json';
import ptCommon from './locales/pt-BR/common.json';
// ... ptWeather, ptUnits

i18n.use(initReactI18next).init({
  resources: {
    'en-US': { common: enCommon, weather: enWeather, units: enUnits },
    'pt-BR': { common: ptCommon, weather: ptWeather, units: ptUnits },
  },
  lng: DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: SUPPORTED_LOCALES,
  defaultNS: 'common',
  ns: ['common', 'weather', 'units'],
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

// src/features/i18n/hooks/use-document-lang.ts
export function useDocumentLang(): void;

// src/features/i18n/components/language-switcher.tsx
export function LanguageSwitcher(): JSX.Element;

// src/features/weather/lib/weather-code-i18n.ts
import type { TFunction } from 'i18next';
export function describeWeather(code: number, fallback: string, t: TFunction): string;
```

Padrão de uso nos componentes:

```tsx
import { useTranslation } from 'react-i18next';

export function ForecastList({ days }: ForecastListProps) {
  const { t, i18n } = useTranslation(['weather', 'common']);
  const locale = i18n.language as Locale;
  return (
    <section aria-label={t('weather:forecast.aria')}>
      <h3>{t('weather:forecast.title')}</h3>
      {/* ... */}
    </section>
  );
}
```

### Modelos de dados

Sem persistência. Estruturas:

- **Recurso de tradução** (JSON, plano dentro de cada namespace): chaves em **dot.case** agrupadas por contexto (`home.title`, `search.placeholder`, `state.loading`, `code.61`). Interpolações usam o estilo `{{name}}` do i18next. Exemplo (`en-US/weather.json` parcial):

  ```json
  {
    "home": { "eyebrow": "How is the weather?", "title": "Check the weather of any city.",
              "subtitle": "Search a city by name or use your location to see current conditions and the next 7 days." },
    "current": { "now": "Now", "feelsLike": "Feels like {{temp}}", "wind": "Wind", "humidity": "Humidity",
                  "updatedAt": "Updated at {{date}}", "ariaCard": "Current weather in {{city}}" },
    "forecast": { "title": "Next days", "aria": "Forecast for the next days" },
    "code": { "0": "Clear sky", "1": "Mostly clear", "2": "Partly cloudy", "3": "Cloudy",
               "45": "Fog", "61": "Light rain", "65": "Heavy rain", "95": "Thunderstorm",
               "unknown": "Unknown condition" }
  }
  ```

- **Estado de idioma** (em memória, dentro do `i18next.store`): `i18n.language: 'en-US' | 'pt-BR'`. Não trafega na rede.

- **Tipagem das chaves (opcional, recomendado)**: declarar `i18next.d.ts` com `declare module 'i18next' { interface CustomTypeOptions { defaultNS: 'common'; resources: { common: typeof enCommon; weather: typeof enWeather; units: typeof enUnits } } }` — habilita autocompletar e checagem de chaves no `t(...)`.

### Endpoints da API

Nenhum endpoint novo. Os existentes mantêm método/caminho/contrato:

- `GET /api/v1/cities/search` — sem mudança.
- `GET /api/v1/weather` — sem mudança. O campo `description` (pt-BR) continua presente como fallback consumido pelo frontend.

OpenAPI (`backend/openapi.yaml`) **não muda**.

## Pontos de integração

A feature não introduz integrações externas. Permanece offline-first do ponto de vista de tradução:

- Recursos JSON são empacotados pelo Vite no bundle (sem `i18next-http-backend`); RF de desempenho cumprido — nenhuma requisição extra, troca de idioma é puramente reativa.
- Sem `i18next-browser-languagedetector` — a regra de produto exige `en-US` como padrão fixo (RF16) e nenhuma persistência (RF18). Detecção automática poderia conflitar com isso e está fora do escopo do PRD.
- `lucide-react` (já presente) fornece o ícone de globo (`Globe`) para o `LanguageSwitcher`, sem nova dependência visual.

## Abordagem de testes

### Testes unitários (Vitest, AAA, sem `any`)

- `src/i18n/index.test.ts` — `i18n.language` inicia em `en-US`; `i18n.changeLanguage('pt-BR')` resolve e altera valor; chave inexistente retorna o key bruto **e** dispara fallback do `en-US` quando a chave existe lá; `t('weather:code.61')` devolve string distinta em cada idioma.
- `src/features/i18n/components/language-switcher.test.tsx` — renderiza com locale ativo, troca via clique, opera por teclado (Tab, Enter, Espaço), `aria-checked`/`aria-current` reflete o ativo; após troca, `i18n.language` atualiza.
- `src/features/i18n/hooks/use-document-lang.test.ts` — montar o hook, mudar `i18n.language` e verificar `document.documentElement.lang`.
- `src/features/weather/lib/weather-code-i18n.test.ts` — `describeWeather(0, 'Céu limpo', tEn)` → `'Clear sky'`; código não mapeado → `fallback`; código mapeado mas chave ausente → `fallback`.
- `src/features/weather/lib/format.test.ts` — `formatObservedAt(iso, 'en-US')` produz formatação americana; `'pt-BR'` mantém formato atual.
- `src/features/weather/components/{current-weather-card,forecast-list,search-box,weather-state-boundary}.test.tsx` — cada teste existente ganha **um par adicional** (PT e EN) verificando que os textos visíveis correspondem à tradução do idioma ativo. Mock do provider via `I18nextProvider` ou `i18n.changeLanguage(...)` no `beforeEach`.

Mocks: nenhum serviço externo é envolvido; `vi.mock('i18next')` deve ser **evitado** — é melhor usar a instância real e `i18n.changeLanguage(...)` em testes para garantir comportamento idêntico ao runtime.

### Testes de integração

Cobertura existente do backend não é afetada. Não há novos testes de integração de backend. No frontend, a integração `i18n + componentes` é exercida pelos próprios testes de componente (acima), porque eles consomem o singleton de `i18next` real.

### Testes E2E (Playwright)

Adicionar a `e2e/i18n.spec.ts` (ou estender `e2e/weather.spec.ts`):

1. **Boot em EN**: ao abrir `/`, header mostra "How is the weather?", botão "Use my location"; `<html lang>` é `en-US`.
2. **Troca em tempo real**: clicar no `LanguageSwitcher` e selecionar Português → todos os textos da viewport refletem em < 1s; `<html lang>` torna-se `pt-BR`. Conferir contagem de requests HTTP de tradução = 0 (recursos no bundle).
3. **Persistência da seleção dentro da sessão**: navegar entre estados (busca cidade, consulta clima) e validar que o idioma escolhido permanece. Trocar cidade não altera o idioma.
4. **Reset por nova sessão**: abrir nova aba/janela → idioma volta a `en-US` (sem `localStorage`/cookie).
5. **Acessibilidade do switcher**: foco visível, navegação só por teclado, `aria-label`/`aria-checked` no idioma ativo. Verificar com `page.locator(...).evaluate(el => el.outerHTML)` ou `axe`-like assertions já em uso.
6. **Estados localizados**: simular erro do backend (interceptar `**/api/v1/weather**` com 502) e validar mensagem traduzida em cada idioma.
7. **Descrições por código**: fixture com `weatherCode: 61` → em EN exibe "Light rain"; em PT exibe "Chuva fraca". Código não mapeado (ex.: 99 hipotético) → exibe `description` do backend (fallback).

## Sequenciamento do desenvolvimento

### Ordem de construção

1. **Bootstrap i18n** — instalar `i18next` e `react-i18next`; criar `src/i18n/{index.ts, types.ts}` e a árvore de `locales/{en-US,pt-BR}/{common,weather,units}.json` vazia (chaves stub). Importar em `main.tsx`. Sem mudança visível ainda.
2. **Hook + Switcher** — implementar `useDocumentLang` e `LanguageSwitcher` em `features/i18n/`; testes unitários do hook e do componente isoladamente; ainda não plugado na página.
3. **Tradução do shell** — popular `common.json` e migrar header/footer/nav, mensagens de erro/validação genéricas e `WeatherStateBoundary`. Plugar `<LanguageSwitcher />` no header. Atualiza testes de `WeatherStateBoundary` para os dois idiomas.
4. **Tradução do Painel de Clima** — popular `weather.json`; migrar `weather-page.tsx`, `current-weather-card`, `forecast-list`, `search-box`. Implementar `weather-code-i18n.ts` e integrá-lo aos cards. Estender `format.ts` com `locale`. Atualizar todos os testes de componente.
5. **Tradução da Troca de Unidades** — popular `units.json` e migrar rótulos do `unit-toggle` (chaves `units.metric`, `units.imperial`, `units.aria`). Atualiza testes do toggle.
6. **E2E + a11y final** — escrever os cenários Playwright; rodar checagem manual contra `DESIGN.md` (contraste e foco do switcher).
7. **Cleanup** — habilitar tipagem do `t(...)` via `i18next.d.ts`; conferir `pnpm/npm run typecheck && npm test && npm run build`.

### Dependências técnicas

- **Novas deps de runtime (frontend)**: `i18next` (~15KB gz), `react-i18next` (~7KB gz). Sem deps no backend.
- **Sem variáveis de ambiente novas.**
- **Sem mudança de infra.**
- **Pré-requisito implícito**: a feature de Troca de Unidades de Medida (PRD irmão) já prevê microcopy `Métrico`/`Imperial`. Se sua entrega ocorrer **antes**, o `unit-toggle` já nasce traduzido; se **depois**, este PRD apenas adiciona as chaves e o componente migra.

## Monitoramento e observabilidade

- **Frontend (silencioso por design)**: a troca de idioma é client-side e não emite logs nem requests. O `i18next` no modo `debug: false` (produção) não polui o console; em desenvolvimento, mantemos `debug: true` opcionalmente.
- **Telemetria de cobertura (opcional, fora do escopo desta entrega)**: caso uma camada de telemetria seja introduzida, considerar evento `language_changed{from,to}` (sem PII) e `missing_translation{ns,key,lng}` para detectar lacunas. Recomendado expor depois, não bloqueia esta entrega.
- **Backend**: não afetado; logs estruturados existentes permanecem.
- **Métricas Prometheus**: nenhuma adicional. Métricas de produto (taxa de uso do seletor, proporção PT vs EN) ficarão em camada de analytics web — fora do escopo técnico aqui.

## Considerações técnicas

### Principais decisões

- **i18next + react-i18next em vez de solução caseira.** Apesar do escopo pequeno, ganhamos fallback robusto, eventos (`languageChanged`), interpolação, plurais e tipagem nativa via `CustomTypeOptions`. Custo de bundle (~22KB gz) é aceitável para aplicação que já carrega React 19. Custom Context teria ~0KB mas reimplementaria todas essas mecânicas.
- **JSON empacotado pelo Vite, sem `http-backend`/Suspense.** Para o porte do app, "tudo no bundle" é mais simples e atende ao requisito de troca em até 1s sem flicker. `useSuspense: false` evita acoplar a árvore a um fallback global e permite renderização imediata.
- **Default `en-US` + sem persistência.** Implementação literal das RF16/RF17/RF18 do PRD: nenhum `localStorage`, sem cookie, sem detector de idioma do browser. Reset por sessão é trivial — `i18n` já vive no escopo da página.
- **Frontend traduz `weatherCode` (decisão da Q3).** Mantém o contrato do backend imutável e cobre o gap UX para usuários EN. O campo `description` do backend serve como fallback para códigos não mapeados, preservando o "contrato literal" do PRD ("backend strings exibidas como retornadas").
- **`<html lang>` sincronizado.** Hook simples ouve o evento `languageChanged` e atualiza o atributo. Sem isso, leitores de tela continuariam anunciando como `pt-BR` mesmo após troca para inglês — falha de acessibilidade do PRD.
- **Namespaces por feature.** Alinha com o skill `repo-folder-structure` (helpers e arquivos da feature ficam acoplados à feature) sem co-localizar JSON dentro de `features/` — central em `src/i18n/locales/` é melhor para tooling e ferramentas externas de tradução, mas o **agrupamento lógico** ainda é por feature.
- **`Locale` em `'BCP-47'` (`pt-BR`, `en-US`).** Permite usar o mesmo valor diretamente em `Intl.DateTimeFormat` e no atributo `lang`. Evita conversões de `pt`/`pt_br`/`pt-BR` espalhadas pelo código.

### Riscos conhecidos

- **Drift entre arquivos PT e EN.** Risco: nova chave adicionada num idioma e esquecida no outro. Mitigação: tipagem via `i18next.d.ts` (`resources: typeof enCommon`) força que toda chave usada exista em EN; `fallbackLng: 'en-US'` evita exibição de chave bruta para o usuário; opcionalmente, script `npm run i18n:check` que compara as árvores JSON de PT vs EN no CI.
- **Layout quebrado por strings longas em PT.** Mitigação: revisão visual obrigatória do header (`LanguageSwitcher`), botões e cards após migração; `min-w-0`/`truncate` em rótulos críticos.
- **Mensagens de `aria-live` sem tradução**. Risco: leitores de tela ainda anunciam em PT. Mitigação: testes unitários cobrem o conteúdo dos `aria-live` (já lidos hoje pelo usuário) em ambos os idiomas; passar todas as strings de status pelo `t(...)`.
- **Códigos WMO ausentes no mapa de tradução.** Mitigação: `describeWeather` retorna o `description` do backend como fallback; chaves obrigatórias mapeadas hoje cobrem 100% do `weatherCodeMap.ts` atual; o teste compara o conjunto de chaves de `weatherCodeMap.ts` com as chaves `weather:code.<n>` em EN.
- **Bundle inicial.** Adição de ~22KB gz pode aproximar do orçamento atual. Mitigação: a janela de 1s do PRD é cumprida com folga; se necessário, dividir `i18next` para um chunk async via `import.meta.glob` ou `dynamic import`. Não bloqueia.
- **Hook fora do Provider.** `useTranslation` consumido em escopo sem `initReactI18next` resulta em `t` retornando a key bruta. Mitigação: import único de `./i18n` no `main.tsx` antes de `<App />`; teste explícito que renderiza componentes sem o init e valida fallback gracioso (`t === key`).

### Conformidade com rules

`.claude/rules/` não existe no repositório (`example_9/.claude/` contém apenas `agents/` e `skills/`). Nenhuma regra adicional aplicável.

### Conformidade com skills

- `react-frontend-conventions` — componentes funcionais TSX; estado de idioma via Context próprio do `react-i18next`; hooks `use*`; props explícitas; Tailwind.
- `nodejs-typescript-conventions` — TS only, ESM, sem `any`, `const` por padrão. `i18next.d.ts` para tipagem das chaves.
- `code-standards-en` — identificadores em inglês (`Locale`, `LanguageSwitcher`, `useDocumentLang`, `describeWeather`); microcopy `Português`/`English` em UI; chaves de i18n em inglês (`home.title`, `state.loading`).
- `repo-folder-structure` — feature `i18n/` em `src/features/`; helpers de WMO em `features/weather/lib/`; recursos centralizados em `src/i18n/locales/`.
- `vitest-testing` — Vitest + `vi`, AAA; `i18n.changeLanguage` real em testes (sem mock do i18next); Testing Library para componentes.
- `ui-ux-pro-max` — `LanguageSwitcher` segue paleta cream/coral do `DESIGN.md`; usa tokens `category-tab`/`button-secondary`; foco visível e contraste WCAG AA.
- `express-rest-http` — não aplicável (sem mudança no backend).

### Arquivos relevantes e dependentes

**Frontend (novos)**

- `frontend/src/i18n/index.ts`
- `frontend/src/i18n/types.ts`
- `frontend/src/i18n/index.test.ts`
- `frontend/src/i18n/locales/en-US/{common,weather,units}.json`
- `frontend/src/i18n/locales/pt-BR/{common,weather,units}.json`
- `frontend/src/features/i18n/index.ts`
- `frontend/src/features/i18n/components/language-switcher.tsx`
- `frontend/src/features/i18n/components/language-switcher.test.tsx`
- `frontend/src/features/i18n/hooks/use-document-lang.ts`
- `frontend/src/features/i18n/hooks/use-document-lang.test.ts`
- `frontend/src/features/weather/lib/weather-code-i18n.ts`
- `frontend/src/features/weather/lib/weather-code-i18n.test.ts`
- `frontend/src/types/i18next.d.ts` (augmentation de tipos das chaves)

**Frontend (modificados)**

- `frontend/package.json` (deps `i18next`, `react-i18next`)
- `frontend/src/main.tsx`
- `frontend/src/App.tsx`
- `frontend/src/pages/weather-page.tsx`
- `frontend/src/features/weather/components/search-box.tsx` (+ teste)
- `frontend/src/features/weather/components/weather-state-boundary.tsx` (+ teste)
- `frontend/src/features/weather/components/current-weather-card.tsx` (+ teste)
- `frontend/src/features/weather/components/forecast-list.tsx` (+ teste)
- `frontend/src/features/weather/lib/format.ts` (+ `format.test.ts`)
- `frontend/src/features/weather/hooks/use-city-search.ts` (mensagem de erro via `t`)

**E2E**

- `e2e/i18n.spec.ts` (cenários da seção "Testes E2E")

**Backend**

- Sem alterações.

**Documentação**

- `tasks/prd-internacionalizacao-pt-en/prd.md` — fonte (não modificar).
- `tasks/prd-internacionalizacao-pt-en/techspec.md` — este documento.
- `DESIGN.md` — referência obrigatória para a UI do `LanguageSwitcher`.
