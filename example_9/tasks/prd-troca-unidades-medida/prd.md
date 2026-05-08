# Documento de Requisitos do Produto (PRD)

## Visão Geral

A **Troca de Unidades de Medida** é uma extensão do Painel de Clima existente que permite ao usuário alternar, com um único controle, entre o sistema **métrico** (padrão atual) e o sistema **imperial** para todos os valores numéricos exibidos no painel — temperatura, velocidade do vento, pressão atmosférica, precipitação e visibilidade.

O problema central é que usuários acostumados ao sistema imperial (especialmente em locales como Estados Unidos e Reino Unido) chegam ao painel, encontram valores apenas em °C/km/h/hPa/mm/km e tendem a abandonar a página antes de obter o valor pretendido — seja por dificuldade de interpretação rápida, seja por percepção de que o produto não foi desenhado para eles.

A funcionalidade é direcionada a qualquer usuário final do painel, com ênfase em públicos internacionais que utilizam unidades imperiais. O valor entregue é a leitura imediata e familiar das condições climáticas, sem que o usuário precise fazer conversões mentais ou recorrer a ferramentas externas.

## Objetivos

- **Reduzir abandono em locales imperiais**: diminuir a taxa de bounce de visitantes provenientes de locales imperiais (ex.: `en-US`, `en-GB`) em pelo menos **15%** após o lançamento, comparado ao período imediatamente anterior.
- **Cobertura completa**: 100% dos valores numéricos com unidade exibidos no painel respeitam a unidade selecionada (sem mistura de sistemas em uma mesma tela).
- **Tempo de troca**: ao acionar o controle, a UI reflete a nova unidade em até **300 ms**, sem recarregar a página.
- **Sem regressão de desempenho**: a feature não deve aumentar o P95 do tempo total de carregamento percebido do painel além do limite atual definido (≤ 3 s).
- **Acessibilidade do controle**: 100% das interações do toggle devem ser plenamente operáveis via teclado.

## Histórias de Usuário

- Como **visitante de locale imperial**, quero **alternar todas as unidades do painel para o sistema imperial com um clique**, para que **eu leia os valores em unidades familiares sem fazer conversões mentais**.
- Como **visitante**, quero **ver claramente em qual sistema (métrico ou imperial) estou neste momento**, para que **eu não interprete um valor na unidade errada**.
- Como **visitante**, quero **que a unidade escolhida seja aplicada simultaneamente a temperatura, vento, pressão, precipitação e visibilidade**, para que **eu não veja telas misturando sistemas diferentes**.
- Como **visitante que retorna durante a mesma sessão**, quero **manter minha escolha de unidade enquanto navego no painel**, para que **eu não precise alternar de novo a cada interação**.
- Como **usuário que navega por teclado**, quero **alcançar e operar o controle de unidades sem usar mouse**, para que **eu utilize o painel de forma equivalente a quem usa apontador**.
- Como **visitante de locale métrico**, quero **que o painel continue, por padrão, em unidades métricas**, para que **a experiência atual seja preservada**.

## Principais funcionalidades

### 1. Controle global de troca de unidades

- **O quê**: um único controle visível na parte superior do painel (header) que alterna o sistema entre **Métrico** e **Imperial**.
- **Por quê**: é a forma mais direta e descoberta de adaptar todos os números do painel à preferência do usuário, com o menor número de decisões a tomar.
- **Como em alto nível**: o controle define um estado global de "sistema de unidades" no painel; toda a UI que exibe valores com unidade lê esse estado e formata os números conforme a seleção atual.

**Requisitos funcionais:**

- **RF-01** O sistema deve exibir um controle de troca de unidades **sempre visível no topo do painel** (header), em todas as telas onde valores climáticos são apresentados.
- **RF-02** O controle deve oferecer exatamente **duas opções**: **Métrico** e **Imperial**.
- **RF-03** O controle deve indicar visualmente, de forma inequívoca, qual sistema está ativo no momento.
- **RF-04** Ao acionar o controle, **todos os valores numéricos com unidade** exibidos no painel devem ser atualizados imediatamente para o sistema selecionado, sem recarregar a página.
- **RF-05** A unidade padrão inicial é o sistema **Métrico**.

### 2. Conversão e exibição por medida

- **O quê**: aplicação consistente das unidades em cada tipo de medida exibida no painel.
- **Por quê**: cobertura completa evita a confusão de telas com sistemas misturados.

**Requisitos funcionais:**

- **RF-06** **Temperatura** (atual, sensação térmica, mínima e máxima da previsão): exibir em **°C** no sistema métrico e em **°F** no sistema imperial.
- **RF-07** **Velocidade do vento**: exibir em **km/h** no sistema métrico e em **mph** no sistema imperial.
- **RF-08** **Pressão atmosférica**: exibir em **hPa** no sistema métrico e em **inHg** no sistema imperial.
- **RF-09** **Precipitação**: exibir em **mm** no sistema métrico e em **in** (polegadas) no sistema imperial.
- **RF-10** **Visibilidade**: exibir em **km** no sistema métrico e em **mi** (milhas) no sistema imperial.
- **RF-11** Cada valor numérico exibido deve estar **acompanhado da sua unidade** (símbolo) de forma legível e adjacente ao número.
- **RF-12** Os valores convertidos devem ser apresentados com **precisão adequada à leitura humana** (ex.: temperaturas com no máximo uma casa decimal), evitando excesso de dígitos que dificulte a leitura.
- **RF-13** Em uma mesma tela, o sistema **não deve** misturar unidades de sistemas diferentes (ex.: temperatura em °F e vento em km/h ao mesmo tempo).

### 3. Persistência da preferência

- **O quê**: comportamento de memória da preferência do usuário durante a sessão.
- **Por quê**: evita que o usuário precise alternar repetidamente, mantendo a experiência consistente enquanto ele permanece no produto.

**Requisitos funcionais:**

- **RF-14** A preferência de unidade selecionada deve ser **mantida durante toda a sessão atual** do usuário enquanto o painel estiver aberto.
- **RF-15** A preferência **não deve** ser persistida entre sessões: ao iniciar uma nova sessão, o sistema retorna ao padrão (**Métrico**).
- **RF-16** A troca de cidade ou de visualização dentro do painel **não deve** alterar a preferência atual de unidade.

### 4. Estados, feedback e erros

**Requisitos funcionais:**

- **RF-17** A transição entre sistemas deve fornecer **feedback visual imediato** (atualização dos números) sem provocar saltos de layout que confundam o usuário.
- **RF-18** Caso uma medida específica não esteja disponível em uma resposta (ex.: provedor não retornou pressão para um instante), o sistema deve continuar exibindo as demais medidas normalmente, sinalizando a indisponibilidade do dado faltante de forma discreta — independente do sistema de unidades ativo.
- **RF-19** A troca de unidades **não pode** disparar nova chamada ao serviço externo de clima — a conversão deve ser uma operação puramente de apresentação a partir dos dados já carregados.

## Experiência do usuário

**Personas e necessidades:**

- **Visitante imperial**: chega ao painel, identifica rapidamente que pode alternar para unidades imperiais e prossegue a consulta. Necessidade central: encontrar o controle sem esforço e confiar que **todas** as medidas foram convertidas.
- **Visitante métrico**: prossegue normalmente; a presença do toggle não deve adicionar fricção nem confusão.
- **Usuário que navega por teclado**: precisa alcançar e operar o toggle exclusivamente via teclado, com indicação de foco clara.

**Fluxos principais:**

1. Usuário abre o painel → vê o controle no header com **Métrico** ativo por padrão.
2. Usuário aciona o controle → todos os valores numéricos do painel são atualizados imediatamente para **Imperial**.
3. Usuário realiza nova busca de cidade → painel exibe os dados já no sistema selecionado.
4. Usuário fecha a sessão e retorna depois → painel volta ao padrão **Métrico**.

**Considerações de UI/UX:**

- Posicionamento **fixo no topo do painel**, sempre visível durante a navegação (consultar `DESIGN.md` para alinhamento visual).
- Estado ativo do toggle deve ser claro por **mais de um sinal** (não apenas cor), para evitar dependência exclusiva de cor.
- Microcopy direto em **português (Brasil)**: rótulos curtos como "Métrico" e "Imperial", evitando jargão técnico.
- Transição visual suave, sem animações intensas, respeitando o restante do sistema visual do painel.
- A unidade deve aparecer **explícita** ao lado de cada número (ex.: "23 °C", "12 km/h"), reforçando a consistência mesmo após a troca.

**Acessibilidade:**

- **Navegação por teclado prioritária**: o toggle deve ser alcançável via Tab e operável via Enter/Espaço, com foco visível em conformidade com o restante do painel.
- O controle deve ter rótulo programático claro identificando sua função e o estado atual (ex.: "Sistema de unidades: Métrico, ativo").
- A mudança de unidades deve ser perceptível por usuários de leitor de tela, sem depender exclusivamente do contraste visual.
- Manter contraste de texto e ícones do toggle dentro dos padrões já adotados pelo painel (alinhado à diretriz WCAG do produto).

## Restrições técnicas de alto nível

- **Sem novas chamadas externas**: a troca de unidades é puramente de apresentação. Não deve alterar contratos com a Open-Meteo nem disparar requisições adicionais ao backend ou ao provedor externo.
- **Compatibilidade com o backend atual**: a feature opera sobre os dados já fornecidos pelo endpoint backend existente do Painel de Clima; eventuais ajustes necessários ficam restritos a representação/apresentação.
- **Sessão apenas no cliente**: a preferência é mantida no escopo da sessão do usuário no cliente, sem persistência entre sessões e sem associação a contas/usuários autenticados.
- **Privacidade**: a preferência de unidade não constitui dado sensível e não deve ser enviada a sistemas de telemetria de forma identificável.
- **Desempenho**: a alternância de unidades deve ser percebida como **imediata** (≤ 300 ms) e não pode introduzir reflows perceptíveis que afetem o P95 atual de tempo de carregamento.
- **Responsividade**: o controle deve permanecer utilizável em mobile, tablet e desktop, conforme breakpoints já adotados pelo painel.
- **Conformidade**: respeitar as diretrizes de acessibilidade já praticadas pelo Painel de Clima, em especial navegação por teclado.

Os detalhes de implementação (estado global no frontend, fórmulas e arredondamentos, componentes, testes) serão tratados na Especificação Técnica.

## Fora do escopo

Esta versão **não** incluirá:

- **Tradução/i18n do restante da UI**: a feature trata apenas da troca de unidades de medida; localização de textos (idioma) permanece fora do escopo.
- **Conversão histórica de dados salvos**: não há reconversão de registros antigos eventualmente armazenados; a conversão se aplica apenas à exibição dos dados atuais.
- **Unidades científicas**: Kelvin para temperatura, Pascal para pressão, m/s alternativos, nós (knots) para vento e quaisquer outras unidades técnicas/científicas estão fora do escopo desta versão.
- **API pública para terceiros consumirem unidades**: não será exposto endpoint externo para terceiros lerem ou definirem a preferência de unidades do produto.
- **Toggle granular por medida**: não haverá controles independentes por tipo de medida nesta versão; a alternância é **global** (um único toggle aplica a todas as medidas).
- **Detecção automática por locale**: nesta versão a unidade padrão é fixa (Métrico); a detecção automática por locale fica como consideração futura.
- **Persistência entre sessões**: salvar a preferência em conta, cookie de longo prazo ou armazenamento local entre visitas fica fora do escopo.

(Nota: riscos técnicos de implementação serão detalhados na Especificação Técnica.)
