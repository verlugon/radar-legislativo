# Pitch — roteiro de fala

Apresentação executiva de 6 slides (problema, solução, como funciona, demonstração, resultados e próximos
passos). Fala de cerca de 4 minutos, uns 40 segundos por slide. Os slides em PDF ficam nesta pasta
(`Radar_Legislativo_pitch.pdf`).

Na demonstração ao vivo, vale abrir os painéis (https://verlugon.github.io/radar-legislativo/),
mostrar um alerta recebido no Telegram e a execução do dia no n8n.

## 1. O problema

**No slide:** Dois analistas lendo o site da Câmara o dia inteiro não escalam

Toda quarta-feira, 513 deputados decidem pautas que afetam empresas: tributação, regulação, trabalho. Tudo isso é dado público, com API aberta. O problema da Bússola Pública não é falta de dado, é falta de engenharia de dados: hoje dois analistas leem o site da Câmara o dia inteiro para montar um relatório que é vendido a R$ 15 mil por mês por cliente. Isso não escala, não guarda histórico, não tem padrão de classificação e os alertas dependem da memória de alguém.

## 2. A solução

**No slide:** Um pipeline que lê a Câmara todo dia às 06:00

No lugar do trabalho manual, um pipeline que roda sozinho às 6 da manhã. Ele entrega três coisas: nove painéis públicos atualizados todo dia; um alerta no Telegram às 10h quando entra uma proposição de tema crítico com alta relevância; e um e-mail toda segunda com o Top 5 da semana. O ponto central é que a IA muda o que sai: o tema vem da classificação por embeddings e decide o alerta; o resumo vem do LLM e é exatamente o texto que o executivo lê no Telegram e no e-mail.

## 3. Como funciona

**No slide:** Da API ao executivo, em camadas com histórico

A arquitetura é a medalhão. A extração usa requests, com paginação e tratamento de erro, e salva o JSON bruto antes de qualquer transformação. A Bronze versiona esse JSON no banco; a Silver valida com Pandas e manda o que não passa para uma quarentena; a Gold é um modelo estrela com 20 chaves estrangeiras. Depois vem a IA: embeddings para o tema, gpt-4o-mini para o resumo, e uma fórmula de relevância. O n8n orquestra tudo às 6h. O banco fica na minha VPS sem porta aberta na internet; para os professores há uma cópia somente leitura no Supabase, atualizada todo dia depois da carga.

## 4. Demonstração

**No slide:** Os dados de ontem, prontos antes do expediente

Aqui está o resultado no ar. À esquerda, a Visão Executiva: proposições e votações por semana, os temas classificados pela IA e o Top 5 da semana com o resumo de cada uma. À direita, a execução de hoje no n8n: começou às 6h, a carga rodou, os painéis foram gerados e publicados, o aviso chegou no Telegram e a cópia dos avaliadores no Supabase foi atualizada, sem ninguém olhando. Os painéis foram testados em computador, celular e tablet; no tablet achei e corrigi um bug em que um toque no mapa virava dois cliques e desfazia o filtro.

## 5. Resultados

**No slide:** O que já está rodando, em números

Em números: os 78 endpoints da API estão cobertos e um teste confere isso contra o OpenAPI oficial. São cerca de cinco meses e meio de dados, atualizados todo dia sem intervenção. A classificação acerta o tema em 82,7% dos casos numa avaliação sem vazamento, em que o modelo não vê os temas oficiais; na base inteira são 85,9%. O custo total de IA, incluindo testes e a troca de versão do prompt, foi de 2,95 dólares para cerca de 16 mil e 500 resumos. A carga diária leva de duas a quatro horas e meia, porque cresce com o número de proposições em tramitação, e, se um endpoint falha, a execução termina como parcial e avisa, em vez de cair. Ao fim de cada carga, os nove painéis são gerados de novo e publicados, e medimos todos no PageSpeed Insights, a ferramenta do Google: nota 100 em acessibilidade, boas práticas e SEO, e 99 ou mais de desempenho em todas as páginas, com o conteúdo principal aparecendo em menos de um segundo. Acessibilidade aqui vai além da nota: cada página tem um botão para o tema claro ou escuro e outro que troca o verde e o vermelho dos gráficos e do mapa por azul e laranja, cores da paleta Okabe-Ito, que quem tem daltonismo distingue. Por trás disso, mais de 300 testes e integração contínua a cada envio.

## 6. Próximos passos

**No slide:** De pipeline a produto da Bússola Pública

Os próximos passos transformam o pipeline em produto: temas críticos e canais de alerta por cliente; busca semântica em linguagem natural, aproveitando os embeddings que já existem; resumos a partir do texto integral da proposição; e mais histórico, com a Bronze particionada. Os painéis estão no ar e o código, com toda a documentação, está no GitHub. Obrigado.
