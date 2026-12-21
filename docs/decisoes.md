# Decisões e por quê

Resumo das principais decisões do projeto, no formato *decisão → por quê → consequência*. Os registros
completos (ADRs) ficam nas anotações internas do autor.

## Dados e modelagem

**Arquitetura medalhão (Landing → Bronze → Silver → Gold → marts).**
Cada camada tem um papel: a Landing guarda a resposta da API como veio (se a transformação quebrar, não é
preciso chamar a API de novo); a Bronze versiona esse JSON no banco; a Silver limpa e valida; a Gold modela
para análise. → Qualquer número dos painéis pode ser rastreado até a resposta original da API.

**Catálogo com os 78 endpoints da API, e não só os 4 sugeridos.**
O valor para a Bússola Pública está no cruzamento (proposição × tramitação × pauta × votação × voto ×
orientação do partido). Um catálogo declarativo (`config/endpoints.yaml`) descreve cada endpoint, e um
teste confere a cobertura contra o OpenAPI oficial (78/78). → Um extrator genérico em vez de 78 scripts.

**Carga gradual: 7 dias, depois 30, depois o histórico.**
Em vez de baixar tudo de uma vez, cada etapa mediu volume, tempo e tamanho antes da seguinte:

| Data | Janela | Resultado |
|---|---|---|
| 22/11/2026 | 7 dias (15 a 21/11) | 78/78 endpoints, 37.968 chamadas em 2 h 9 min; banco com 375 MB |
| 23/11/2026 | 30 dias (23/10 a 14/11) | 76.877 chamadas, 0 erros, 4 h 33 min; banco com 880 MB |
| 24/11/2026 | 01/07 a 22/10 | um mês por vez, do mais recente para o mais antigo, sem IA; a IA veio depois, com teto de custo |
| desde então | incremental | todo dia às 05:00, pelo n8n (06:00 até 20/12/2026) |

→ A medição de 7 dias decidiu manter a Bronze no mesmo banco, e a de 30 dias confirmou a decisão. Problemas
apareceram cedo e baratos (sinal do valor líquido, IDs órfãos) e a data de corte (01/07/2026) foi escolhida
com o custo conhecido.

**Campos: a Bronze guarda tudo, a Silver só o que tem uso.**
Cada resposta vai inteira para a Bronze; a Silver fica com os campos que respondem a uma pergunta de negócio
ou ligam uma tabela a outra. Ficam de fora, por exemplo, o `cpf` dos deputados (dado pessoal sem uso no
produto), os `uri*` que só apontam para outro recurso (o dado vem do endpoint próprio, com chave estrangeira)
e o `statusProposicao` além da situação atual (o histórico vem de `proposicoes_tramitacoes`). A tabela
completa, campo a campo e com o motivo, está na seção 0 de `notebooks/01_exploracao_api.ipynb`. → Dá para
passar a usar um campo depois sem chamar a API de novo: basta reprocessar a Bronze.

**Gold em estrela, com 20 chaves estrangeiras.**
Fatos (proposição, votação, voto, despesa, evento…), dimensões (deputado, partido, órgão, tema, tempo…) e
pontes para as relações muitos-para-muitos. A integridade é garantida pelo banco; as poucas ligações sem
FK estão explicadas no [modelo de dados](modelo_dados.md). → O modelo aparece ligado em qualquer ferramenta
(DBeaver, diagramas) e erros de carga viram aviso em vez de dado inconsistente.

**Histórico de deputados (SCD tipo 2).**
Deputados trocam de partido e de UF. `dim_deputado` guarda uma versão por mudança, e votos e despesas
apontam para a versão vigente na data. → "Gasto por partido" e "fidelidade partidária" usam o partido da
época, não o de hoje.

**Quarentena em vez de descarte.**
Registros que falham nas regras da Silver (campos obrigatórios nulos, datas fora de faixa, valores negativos,
duplicatas) vão para `ops.qualidade_rejeicoes`, com a regra e o registro original. → O painel de qualidade
mostra quantos e por quê; nada some sem explicação.

**Sinal do valor líquido das despesas corrigido na Silver.**
Na primeira carga, 89% das despesas vinham com valor líquido negativo e documento positivo (somar dava
R$ −29 milhões). A Silver corrige o sinal só quando o módulo bate com documento − glosa e conta cada caso
como aviso; estornos verdadeiros vão para a quarentena. → Totais coerentes, regra auditável pela Bronze.

**Órfãos buscados na execução seguinte.**
Um voto de ex-deputado, uma pauta que cita proposição antiga, uma votação de 2003 citando um evento: IDs
citados sem cadastro são buscados na carga seguinte. → A Gold consegue ligar tudo sem baixar anos de
histórico.

## Camada de IA

**Os dois caminhos do desafio: embeddings para o tema e LLM para o resumo.**
O tema por similaridade é barato, estável e explicável (cosseno contra a descrição de cada tema); o resumo
precisa de linguagem natural. → Tema e resumo alimentam alerta, e-mail e painéis; detalhes em
[camada de IA](ia.md).

**`gpt-4o-mini` em vez de `gpt-5-nano`.**
Teste com 5 proposições: o `gpt-5-nano` saiu ~40% mais barato, mas passou do limite de 350 caracteres e
acrescentou fatos que não estavam na ementa. → Para um produto vendido a executivos, fidelidade vale mais
que o centavo.

**Avaliação sem vazamento e limiar de 0,30.**
A acurácia na base (85,9%) é otimista porque o texto inclui os temas oficiais; a avaliação reportada embute
de novo uma amostra sem eles (82,7%). O limiar de 0,30 foi escolhido porque, abaixo dele, a IA erra mais do
que acerta. → Número honesto, defendido com dados.

**Prompt versionado e refeito só quando precisa.**
"Serviços" aparecia em 89% dos resumos; o `resumo-v4` restringiu os setores e, num teste com 50 proposições,
"Serviços" caiu de 42 para 7. Resumos de outra versão voltam à fila sozinhos. → Melhorias de prompt sem
reprocessar à mão e sem pagar duas vezes pelo que não mudou.

**Teto de custo por execução.**
A projeção é checada antes de cada lote. → Uma carga grande nunca estoura o orçamento: termina como parcial
e continua no dia seguinte. Custo total até 13/12/2026: US$ 2,95.

## Automação e infraestrutura

**Banco no Supabase *self-hosted* da VPS do autor, sem porta pública.**
O autor já mantém uma VPS com Supabase e quis reunir ali o portfólio: sem o limite de 500 MB do plano
gratuito (o banco tem ~2,4 GB) e com backup próprio. A porta do banco não é aberta na internet; para os
avaliadores há uma cópia de leitura (ver [acesso ao banco](acesso_ao_banco.md)). → Segurança por padrão.

**Runner assíncrono chamado pelo n8n.**
Uma carga leva de 30 min a mais de 2 h; uma chamada HTTP aberta todo esse tempo cairia por tempo limite.
O runner devolve um número de job e o n8n consulta a cada 5 min. → Nenhuma chamada longa; uma execução por
vez; falhas avisadas no Telegram. Ver [automação](automacao.md).

**Painéis estáticos no GitHub Pages.**
HTML gerado com Jinja2 + ECharts e publicado a cada carga: sem servidor para manter, rápido, com tabela
acessível em cada gráfico e modo para daltônicos. Os rankings mostram as 15 primeiras barras (o gráfico
continua legível); a tabela do gráfico traz a lista completa, com rolagem e ordenação por coluna. Arquivos de dados acima de 1 MB são divididos em partes,
sem cortar linhas. Para carregar rápido no celular, o CSS vai num arquivo só, a fonte é servida pelo próprio site
(sem Google Fonts, e o IP de quem lê não sai para terceiros) e cada gráfico só é desenhado quando chega perto
da tela. → Qualquer pessoa vê o resultado sem login.

**Leitura acessível e identidade brasileira, à escolha de quem lê.**
Três botões no cabeçalho, com a escolha salva no navegador: tema claro ou escuro; cores para daltônicos (o
verde→âmbar→vermelho vira azul→areia→laranja, extremos da paleta Okabe-Ito, legível para quem não distingue
verde de vermelho); e o visual do site, o *Plenário* em 8 paletas inspiradas no Brasil (Amazônia, Bandeira,
Café, Câmara, Cerrado, Cordel, Ouro Preto e Pantanal), com a Câmara como padrão, ou o Original (grafite
neutro). Nas paletas, o vermelho nunca colore números nem barras, porque no painel ele significa queda. A
barra lateral traz a silhueta do Congresso Nacional (desenho próprio em SVG) na cor de cada tema. → Uma
identidade ligada ao tema do projeto, e cada pessoa lê do jeito que enxerga melhor.

Como fica com o botão de daltônicos ligado (à direita), no mapa de Deputados e na concordância entre partidos:

![Mapa de Deputados: cores padrão e cores para daltônicos](imagens/daltonico_mapa_deputados.png)

![Concordância entre partidos: cores padrão e cores para daltônicos](imagens/daltonico_concordancia_partidos.png)

**Testado em vários aparelhos.**
No tablet, um toque chegava ao mapa como dois cliques (o segundo desfazia o filtro). O mapa passou a ignorar
um clique a menos de 0,7 s do anterior. → Controles que ligam/desligam algo precisam ser testados em telas de
toque.

**Qualidade de engenharia.**
Mais de 300 testes (unitários e de integração com PostgreSQL + pgvector no CI), `ruff`, *pre-commit* com detecção de
segredos, nenhuma chave no repositório (`.env` fora do Git) e histórico de commits por marco (M0 a M7).
