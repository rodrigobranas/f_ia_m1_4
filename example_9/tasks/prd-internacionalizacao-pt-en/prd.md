# Documento de Requisitos do Produto (PRD)

## Visão Geral

A feature de **Internacionalização (PT/EN)** habilita a interface do produto a ser exibida tanto em português brasileiro quanto em inglês americano, com troca em tempo real por meio de um seletor visível no cabeçalho. O problema resolvido é a barreira linguística: hoje a aplicação está disponível somente em português, o que exclui usuários não falantes do idioma e limita o alcance do produto fora do Brasil. O público-alvo são usuários internacionais (em especial falantes de inglês) que precisam consumir as funcionalidades de Painel de Clima e Troca de Unidades de Medida em sua língua. O valor é direto: ampliar a base de usuários atendidos sem alterar a lógica de negócio.

## Objetivos

- **Sucesso de produto**: a aplicação opera integralmente em PT e EN nas páginas e componentes do escopo, sem textos não traduzidos visíveis ao usuário final.
- **Sucesso de experiência**: a troca de idioma ocorre em tempo real, sem necessidade de recarregar a página, e é refletida em todos os textos da viewport atual em até 1 segundo.
- **Métricas a acompanhar**:
  - Cobertura de tradução: 100% dos textos estáticos, mensagens de erro/validação e estados (loading/empty/error) das páginas no escopo.
  - Taxa de uso do seletor de idioma (cliques no seletor / sessões) após o lançamento.
  - Proporção de sessões em EN versus PT como indicador inicial de alcance internacional.
- **Meta de negócio**: viabilizar alcance internacional ao remover a barreira linguística como impedimento de adoção.

## Histórias de Usuário

- Como **usuário falante de inglês**, eu quero alternar a interface para inglês a partir do cabeçalho, para que eu consiga entender e operar o produto sem depender de tradução externa.
- Como **usuário falante de português**, eu quero que a aplicação inicie em um idioma claro (padrão inglês) e me permita trocar para português a qualquer momento, para que eu use o produto no meu idioma preferido durante a sessão.
- Como **usuário bilíngue**, eu quero alternar entre PT e EN sem perder o estado da página em que estou (ex.: cidade selecionada no painel de clima, unidade escolhida), para que a troca de idioma não custe trabalho refeito.
- Como **usuário internacional**, eu quero que mensagens de erro e validação apareçam no idioma escolhido, para que eu compreenda o que aconteceu e como agir.
- **Caso de borda – primeira visita**: ao acessar pela primeira vez, sem seleção prévia, a interface deve carregar em inglês (padrão) e o seletor deve indicar visualmente o idioma ativo.
- **Caso de borda – nova sessão**: ao retornar em uma nova aba/sessão, a interface volta ao idioma padrão (inglês), pois esta entrega não persiste a preferência.
- **Caso de borda – chave de tradução ausente**: se um texto não tiver tradução disponível no idioma ativo, deve ser exibido o texto correspondente em inglês (idioma de fallback).

## Principais funcionalidades

### 1. Seletor de idioma global

- **O que faz**: permite ao usuário alternar a interface entre português (pt-BR) e inglês (en-US).
- **Por que é importante**: é o ponto de entrada da feature; sem ele, não há controle do idioma pelo usuário.
- **Como funciona em alto nível**: componente posicionado no cabeçalho da aplicação, visível em todas as páginas do escopo, indicando o idioma ativo e oferecendo a alternativa.
- **Requisitos funcionais**:
  - RF1. O seletor deve estar visível no cabeçalho em todas as páginas do escopo.
  - RF2. O seletor deve oferecer exatamente duas opções: português (pt-BR) e inglês (en-US).
  - RF3. O seletor deve indicar visualmente, de forma inequívoca, qual idioma está ativo no momento.
  - RF4. A seleção de um idioma deve atualizar a interface em tempo real, sem recarregar a página.
  - RF5. A troca de idioma não deve alterar a rota atual nem o estado funcional da página (campos preenchidos, seleções, dados já carregados).

### 2. Tradução de textos estáticos

- **O que faz**: exibe títulos, rótulos, botões, menus e textos fixos no idioma ativo.
- **Por que é importante**: cobre a maior parte da superfície visível e é a expectativa mínima de uma aplicação internacionalizada.
- **Como funciona em alto nível**: cada texto estático possui versões em PT e EN, e a versão exibida é determinada pelo idioma ativo.
- **Requisitos funcionais**:
  - RF6. Todos os textos estáticos das páginas no escopo devem ter versões em PT e EN.
  - RF7. Ao trocar o idioma, todos os textos estáticos visíveis devem refletir a nova seleção em até 1 segundo.
  - RF8. Caso uma chave de tradução não esteja disponível no idioma ativo, o sistema deve exibir o texto em inglês (fallback).

### 3. Tradução de mensagens de erro e validação

- **O que faz**: exibe mensagens de erro de operações, validações de formulários e textos de estados (loading, empty, error) no idioma ativo.
- **Por que é importante**: erros e validações são os momentos mais sensíveis da experiência; mensagens em idioma estrangeiro frustram o usuário.
- **Como funciona em alto nível**: cada mensagem apresentada na UI possui versão em PT e EN; mensagens originadas no backend são apresentadas no idioma da resposta sem tradução nesta entrega (ver Fora do escopo).
- **Requisitos funcionais**:
  - RF9. Mensagens de validação de formulários nas páginas do escopo devem ser exibidas no idioma ativo.
  - RF10. Mensagens de estados (loading, vazio, erro) das páginas do escopo devem ser exibidas no idioma ativo.
  - RF11. Mensagens originadas no frontend devem ser traduzidas; mensagens originadas no backend são exibidas conforme retornadas (sem tradução nesta entrega).

### 4. Cobertura de páginas e componentes globais

- **O que faz**: garante que as páginas Painel de Clima, Troca de Unidades de Medida e os componentes globais (header, footer, navegação) estejam totalmente traduzidos.
- **Por que é importante**: define o limite de cobertura desta entrega e evita expectativa de tradução universal.
- **Como funciona em alto nível**: o esforço de tradução é aplicado às páginas e componentes listados; demais áreas permanecem com seus textos atuais.
- **Requisitos funcionais**:
  - RF12. A página de Painel de Clima deve estar 100% traduzida nas duas línguas.
  - RF13. A página de Troca de Unidades de Medida deve estar 100% traduzida nas duas línguas.
  - RF14. Componentes globais (header, footer, navegação) devem estar 100% traduzidos nas duas línguas.
  - RF15. Telas de loading, empty e error das páginas do escopo devem estar 100% traduzidas nas duas línguas.

### 5. Idioma padrão e ciclo de sessão

- **O que faz**: define o comportamento de idioma na chegada e ao longo da sessão do usuário.
- **Por que é importante**: estabelece expectativa clara para primeira visita e retorno.
- **Como funciona em alto nível**: a aplicação carrega em inglês por padrão; o usuário pode trocar para português durante a sessão; ao iniciar uma nova sessão, volta ao padrão.
- **Requisitos funcionais**:
  - RF16. O idioma padrão na primeira renderização deve ser inglês (en-US).
  - RF17. A seleção feita pelo usuário deve valer pelo restante da sessão atual.
  - RF18. Em uma nova sessão (nova aba, nova janela ou retorno após fechar o navegador), o idioma volta a ser o padrão (inglês).

## Experiência do usuário

- **Personas e necessidades**:
  - *Usuário internacional (primária)*: precisa entender a interface em inglês para utilizar o produto.
  - *Usuário falante de português (secundária)*: prefere operar em português, mas convive com o padrão em inglês até trocar.
  - *Usuário bilíngue (secundária)*: alterna conforme contexto (ex.: leitura, demonstração) e espera fluidez na troca.
- **Fluxos principais**:
  1. Usuário acessa a aplicação → interface carrega em inglês por padrão → seletor no cabeçalho indica EN ativo.
  2. Usuário clica no seletor → escolhe português → interface atualiza em tempo real para PT mantendo estado da página.
  3. Usuário navega entre Painel de Clima e Troca de Unidades → idioma escolhido permanece consistente em todas as páginas durante a sessão.
  4. Usuário fecha e reabre a aplicação em nova sessão → interface volta ao idioma padrão (inglês).
- **Considerações e requisitos de UI/UX**:
  - O seletor deve ser facilmente identificável (rótulo claro, ícone de globo ou siglas PT/EN), com indicação visual do idioma ativo.
  - A troca de idioma deve ser percebida como instantânea, sem flashes de conteúdo não traduzido nem recarregamento de página.
  - A nomenclatura do idioma no seletor deve ser apresentada de forma reconhecível independentemente do idioma atual (ex.: "Português" / "English" exibidos sempre nos respectivos idiomas).
  - Textos traduzidos devem caber nos espaços de UI sem quebrar o layout, considerando a expansão típica do inglês para o português.
- **Requisitos de acessibilidade**:
  - O seletor de idioma deve ser operável por teclado (foco visível, ativação por Enter/Espaço).
  - O seletor deve ter rótulo acessível (aria-label) que descreva sua função no idioma ativo.
  - O atributo `lang` do documento HTML deve refletir o idioma ativo (`pt-BR` ou `en-US`) para apoiar leitores de tela.
  - O contraste e a hierarquia visual do seletor devem cumprir WCAG 2.1 AA.

## Restrições técnicas de alto nível

- **Sistemas existentes com os quais interagir**: aplicação web frontend (React) deste repositório; integra-se ao layout global existente (cabeçalho compartilhado entre páginas).
- **Conformidade e segurança**: nenhum dado pessoal adicional é coletado; a feature não introduz novos requisitos regulatórios.
- **Desempenho**: a troca de idioma deve refletir-se em até 1 segundo na viewport atual; o pacote de traduções não deve degradar de forma perceptível o tempo de carregamento inicial.
- **Privacidade**: nenhum dado de preferência de idioma é persistido em storage local, cookie ou backend nesta entrega.
- **Tecnologia não negociável**: a feature é restrita ao frontend; nenhuma alteração de contrato de API é exigida.

Os detalhes de implementação serão tratados na Especificação Técnica.

## Fora do escopo

- Idiomas adicionais além de português (pt-BR) e inglês (en-US).
- Tradução de conteúdos retornados por APIs externas (ex.: descrições de condições climáticas vindas de provedores de dados).
- Tradução de mensagens originadas no backend desta aplicação.
- Suporte a layouts da direita para a esquerda (RTL), como árabe ou hebraico.
- SEO multilíngue, incluindo rotas por idioma (`/pt/...`, `/en/...`) e tags `hreflang`.
- Persistência da preferência de idioma entre sessões (localStorage, cookie, perfil de usuário).
- Detecção automática do idioma do navegador.
- Formatação localizada de números, datas e unidades de medida conforme locale.
- Tradução de páginas e componentes fora do escopo listado (Painel de Clima, Troca de Unidades de Medida, componentes globais e estados das páginas do escopo).

(Nota: riscos técnicos de implementação serão detalhados na Especificação Técnica.)
