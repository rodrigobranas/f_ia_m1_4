# CLAUDE.md

Este arquivo orienta o Claude Code (claude.ai/code) ao trabalhar com o código deste repositório.

## Estrutura do repositório

Dois projetos npm independentes que se conversam via HTTP:

- `backend/` — API Express 5 + TypeScript que faz proxy do serviço público Open-Meteo.
- `frontend/` — SPA React 19 + Vite + Tailwind que consome o backend.

Não há ferramentas de monorepo na raiz; instale e execute os comandos separadamente em cada projeto.

## Comandos

Backend (`cd backend`):

- `npm install` — instala dependências.
- `npm run dev` — sobe a API em `http://localhost:3000` com `nodemon` + `tsx` (observa `src/`).
- `npm run build` — checagem de tipos + emissão de JS em `dist/` via `tsc`.
- `npm start` — executa o servidor compilado a partir de `dist/index.js`.
- Ainda não há script de teste configurado; conforme `.claude/rules/tests.md`, use Vitest (`npx vitest`) e arquivos `.test.ts` / `.spec.ts` ao adicionar testes.

Frontend (`cd frontend`):

- `npm install` — instala dependências.
- `npm run dev` — servidor de desenvolvimento do Vite (padrão `http://localhost:5173`).
- `npm run build` — `tsc -b && vite build` (type-check completo e depois bundle de produção).
- `npm run typecheck` — apenas `tsc -b`.
- `npm run lint` — ESLint no projeto.
- `npm run preview` — serve o bundle gerado.

O frontend fixa `API_BASE_URL = "http://localhost:3000"` em `src/features/weather/api/weather.ts`; o backend precisa estar em execução para a UI funcionar.

## Arquitetura

### Backend (`backend/src/`)

Separação rígida em 3 camadas conforme `.claude/rules/folder-structure.md` — mantenha a direção de dependência `controllers → services → data`:

- `controllers/` — Handlers Express. Parse de query/body, mapeamento de erros de domínio para códigos HTTP, envio de JSON. Sem regra de negócio, sem `fetch`.
- `services/` — Regras de negócio e orquestração. Lança erros de domínio (`InvalidCityError`, `CityNotFoundError`, `OpenMeteoUnavailableError`) que os controllers traduzem. Sem tipos do Express aqui.
- `data/` — Todo I/O. `open-meteo.client.ts` chama os endpoints de geocoding + previsão do Open-Meteo com `fetch` nativo e normaliza respostas em DTOs tipados.
- `types/` — DTOs compartilhados entre camadas (ex.: `WeatherResponse`, `GeocodingResult`).
- `index.ts` — Inicializa Express, configura CORS / parsers JSON, monta `/health` e `/weather` e instala um único middleware de erro que retorna 500.

O endpoint `/weather` aceita `?city=` ou `?latitude=&longitude=`. O service primeiro geocodifica a cidade, busca previsão de 7 dias e condições atuais e, por fim, reduz os arrays paralelos do Open-Meteo a um formato `daily[]` consumido pelo frontend.

O mapeamento erro → status fica em `weather.controller.ts#handleError`: `InvalidCityError → 400`, `CityNotFoundError → 404`, `OpenMeteoUnavailableError → 502`, demais → 500.

### Frontend (`frontend/src/`)

Layout híbrido por feature + por tipo (ver `.claude/rules/folder-structure.md`). O alias `@/*` aponta para `src/*` (configurado em `vite.config.ts` e `tsconfig.json`).

- `app/main/index` — `main.tsx` monta `App.tsx`, que apenas renderiza `pages/weather-page.tsx`. Ainda não há roteador.
- `pages/` — Telas de nível de rota que compõem features.
- `features/weather/` — Fatia vertical autocontida com superfície pública via `index.ts`:
  - `api/weather.ts` — wrapper de `fetch` que converte códigos HTTP em objetos tipados `WeatherError` (`invalid` / `not_found` / `provider` / `network` / `unknown`).
  - `hooks/use-weather.ts` — Máquina de estados (`idle | loading | success | error`) que controla o fluxo de busca e expõe `search` + `setData`.
  - `hooks/use-geolocation-city.ts` — Sugere localização inicial via `navigator.geolocation`.
  - `components/` — UI da feature (`SearchBar`, `CurrentWeather`, `ForecastChart`, `feedback-states`, `metric-card`).
  - `lib/` — Helpers puros: `format.ts` (formatação de número/data) e `weather-conditions.ts` (mapeia códigos meteorológicos do Open-Meteo para ícones / gradientes).
- `components/ui/` — Primitivos estilo shadcn (hoje só `button.tsx`); mantenha sem regra de negócio.
- `lib/utils.ts` — Mesclador de classes Tailwind `cn()` usado pelos primitivos shadcn.

Tailwind 3 + config shadcn: `tailwind.config.js` define os tokens de design; `components.json` registra aliases shadcn (`@/components`, `@/lib`, `@/components/ui`, `@/hooks`, `@/lib/utils`).

## Regras do projeto

`.claude/rules/*.md` são as convenções oficiais do projeto, em português. Leia-as antes de mudanças não triviais; o que mais impacta o dia a dia:

- **Linguagem e ferramentas** (`node-js-ts.md`): só TypeScript, só npm (nunca pnpm/yarn/bun), sem `any`, sem `require`/`module.exports`, prefira arrow functions, `const` em vez de `let`, `async/await` em vez de `.then`, propriedades de classe devem ser `private` ou `readonly`.
- **Estilo de código** (`code-standards.md`): todos os identificadores em inglês; `camelCase` para vars/funções, `PascalCase` para classes/interfaces, `kebab-case` para arquivos/pastas. Funções começam com verbo. Evite `else` e `if` muito aninhado — use retornos antecipados. CQS: uma função ou muda estado ou consulta, nunca as duas coisas. Sem parâmetros booleanos de comportamento — divida em duas funções.
- **HTTP** (`api-rest-http.md`): só Express. Nomes de recurso em inglês no plural. Mutações usam `POST` com path com verbo (ex.: `POST /users/:id/block`) — **não** use REST estrito com `PUT`/`PATCH`. Use `fetch` nativo para chamadas de saída. Códigos de status: 200 / 400 / 401 / 403 / 404 / 422 / 500. Documente endpoints com OpenAPI; pagine com `limit`/`offset`; respostas parciais via `?fields=`.
- **React** (`react.md`): só componentes funcionais, `.tsx`, Tailwind para estilo (sem `styled-components`), props explícitas (sem `{...spread}`), componentes abaixo de ~100 linhas, hooks com prefixo `use*`. Pergunte antes de introduzir dependência pesada nova.
- **Pastas** (`folder-structure.md`): no backend, manter `controllers/ → services/ → data/`. No frontend, `features/<nome>/` para verticais, `components/ui/` para primitivos, `pages/` para composição de rotas; evite espalhar `fetch` nos componentes — concentre em `features/<x>/api` ou `lib/api` compartilhado.
- **Testes** (`tests.md`): Vitest + API `vi` (sem Jest, sem Sinon). Arrange-Act-Assert. Use `vi.useFakeTimers()` quando o comportamento depender de `Date`. Testes de endpoint HTTP são integração e **não** devem usar `supertest` — devem bater no servidor real. Use `vi.fn` / `vi.mock` para isolar casos de uso de APIs externas.
