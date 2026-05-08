# Bugs encontrados — Painel de Clima

| ID | Severidade | RF afetado | Resumo | Evidência |
|---|---|---|---|---|
| BUG-01 | Alta | RF-09 | Em homônimos, o painel exibe a cidade errada. O frontend envia apenas `selectedCity.name` (ex.: `Rio`) ao backend; o backend faz uma nova consulta de geocoding por nome (sem usar `lat/lon`) e retorna o match mais popular (Rio de Janeiro), enquanto a previsão exibida vem de `lat/lon` (Wisconsin). Resultado: nome × dados climáticos de cidades diferentes. | `qa-03-weather-loaded.png` (correto) vs comportamento descrito em sessão (`Rio, Wisconsin, EUA` selecionado → card mostra `Rio de Janeiro, Brasil`). |
| BUG-02 | Média | A11y / WCAG 3.1.1 | `<html lang="en">` em `frontend/index.html`, mas todo o conteúdo é pt-BR. Leitores de tela podem aplicar pronúncia errada. | DOM inspect: `documentElement.lang === 'en'`. |
| BUG-03 | Baixa | A11y / WCAG 2.4.2 | `document.title === "Vite + React"`. Título não descreve a página; recomendado algo como "Painel de Clima". | DOM inspect. |
| BUG-04 | Baixa | RF-09 (UX) | Quando o usuário usa "Usar minha localização" sem `cityLabel`, o backend não tem como reverse-geocode pelas coordenadas (não há endpoint na Open-Meteo) e o card mostra `Localização selecionada`. Limitação conhecida (techspec § Riscos), mas afeta o atendimento literal de RF-09 nesse fluxo. | `qa-06-geo-success-generic-name.png`. |

## Detalhes / repro

### BUG-01 — homônimos resolvem para cidade errada

Repro:
1. Digitar `Rio` no campo de busca.
2. Selecionar a opção `Rio, Wisconsin, EUA` (com setas + Enter ou clique).
3. O texto auxiliar mostra `Mostrando clima de Rio, Wisconsin, EUA.` (cityLabel construído no frontend),
   mas o `article` do clima atual é rotulado `Clima atual em Rio de Janeiro, Rio de Janeiro, Brasil` e o `<h2>` exibe `Rio de Janeiro`.

Causa-raiz:
- `frontend/src/pages/weather-page.tsx:22` envia `cityLabel: selectedCity.name` (apenas o nome, sem `region`/`country`).
- `backend/src/services/weather.service.ts:96` (`resolveCity`) faz `geocodingClient.search(label, 1)` por **nome** apenas — desconsidera `latitude`/`longitude`. Para nomes ambíguos, a Open-Meteo retorna o resultado mais relevante globalmente.
- Resultado: dados meteorológicos vêm de `lat/lon` corretas, mas o nome exibido é o de outra cidade.

Sugestão de correção (qualquer uma resolve):
- (A) Frontend enviar a label completa (`name, region, country`) ou o `id` do match selecionado e o backend usá-lo para resgatar o registro exato. 
- (B) Backend usar `lat/lon` para selecionar entre os matches por proximidade (mínima distância haversine) antes de adotar o `geocodingMatch`.
- (C) Backend simplesmente usar o `City` que já estaria disponível no frontend (passar o objeto inteiro via querystring ou body em `POST`/`GET`).

- **Status:** Corrigido
- **Correção aplicada:** Combinação de (A) + (B). Frontend agora envia a label completa via `formatCityLabel(selectedCity)` (`weather-page.tsx`). Backend (`weather.service.ts`) busca até 10 candidatos no geocoding e seleciona o **mais próximo** das coordenadas usando distância haversine (`backend/src/lib/geo.ts`), com um teto de 50 km para descartar matches espúrios. Quando a label composta não retorna candidatos, o serviço repete a busca pelo "head" da label (`Rio, Wisconsin, ...` → `Rio`) antes de cair para o fallback.
- **Testes de regressão:**
  - Unitário `backend/tests/unit/services/weather.service.test.ts` → `picks the geocoding match closest to the requested coordinates (homonym disambiguation)`.
  - Unitário `backend/tests/unit/services/weather.service.test.ts` → `discards geocoding matches that are farther than the threshold from the requested coordinates`.
  - Unitário `backend/tests/unit/services/weather.service.test.ts` → `handles composite labels by extracting the city head before searching`.
  - Unitário `backend/tests/unit/lib/geo.test.ts` → `haversineDistanceKm` (3 casos) e `deriveCityNameFromTimezone` (2 casos).
  - Integração `backend/tests/integration/weather.routes.test.ts` → `returns the geocoding match closest to lat/lon when names collide (BUG-01)`.

### BUG-02 — `html lang="en"`

Em `frontend/index.html` o atributo `lang` está em inglês. Trocar para `pt-BR`.

- **Status:** Corrigido
- **Correção aplicada:** `frontend/index.html` agora declara `<html lang="pt-BR">`.
- **Testes de regressão:** E2E `e2e/weather.spec.ts` → `document declares pt-BR and the product title (BUG-02 / BUG-03)` valida `documentElement.lang === 'pt-BR'`.

### BUG-03 — título da aba

Em `frontend/index.html` `<title>Vite + React</title>` deveria refletir o produto, ex.: `<title>Painel de Clima</title>`.

- **Status:** Corrigido
- **Correção aplicada:** `frontend/index.html` agora declara `<title>Painel de Clima</title>`.
- **Testes de regressão:** E2E `e2e/weather.spec.ts` → `document declares pt-BR and the product title (BUG-02 / BUG-03)` valida `page.title === 'Painel de Clima'`.

### BUG-04 — fallback de nome após geolocalização

Quando a permissão de geolocalização é concedida e o frontend chama `/api/v1/weather` sem `city`, o backend retorna `name: 'Localização selecionada'` (fallback de `weather.service.ts`). É um trade-off documentado, mas conflita com RF-09 (que pede o **nome da cidade** referente ao resultado). Mitigação possível: chamar `/api/v1/cities/search` no backend usando uma busca proxima a `lat/lon` (ex.: `name=` derivado de `timezone` ou via reverse-geocode em outro provedor) — fora do escopo dessa versão, mas vale registrar.

- **Status:** Corrigido
- **Correção aplicada:** Quando `cityLabel` não é enviado (fluxo de geolocalização), `weather.service.resolveCity` agora deriva uma busca a partir do segmento final do `timezone` retornado pelo forecast (`America/Sao_Paulo` → `Sao Paulo`) e reconcilia o resultado com lat/lon via haversine (mesmo teto de 50 km). Mantém-se o respeito à restrição do PRD de usar exclusivamente Open-Meteo. Quando nem cityLabel nem timezone produzem match plausível, mantém-se o fallback `Localização selecionada`.
- **Testes de regressão:**
  - Unitário `backend/tests/unit/services/weather.service.test.ts` → `resolves the city from timezone when no cityLabel is provided`.
  - Unitário `backend/tests/unit/services/weather.service.test.ts` → `falls back to placeholder when timezone-derived query yields no nearby match`.
  - Integração `backend/tests/integration/weather.routes.test.ts` → `resolves the city via timezone when no cityLabel is provided (BUG-04)`.
