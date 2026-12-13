# Radar Legislativo

[![CI](https://github.com/verlugon/radar-legislativo/actions/workflows/ci.yml/badge.svg)](https://github.com/verlugon/radar-legislativo/actions/workflows/ci.yml)

**Pipeline de dados com IA que transforma a API de Dados Abertos da Câmara dos Deputados em inteligência
legislativa pronta para uso:** proposições classificadas por tema e resumidas para executivos, alertas no
Telegram, e-mail semanal com o Top 5 e painéis públicos atualizados todo dia às 06:00, sem ninguém olhando.

**[Abrir os painéis](https://verlugon.github.io/radar-legislativo/)** ·
**[Documentação técnica](docs/README.md)** ·
**[Banco em modo leitura](#banco-em-modo-leitura)**

![Visão Executiva dos painéis](docs/imagens/painel_visao_executiva.png)

No cabeçalho de cada painel, três botões ajustam a leitura, e a escolha fica salva no navegador:
**tema claro ou escuro**; **cores para daltônicos**, que troca o verde→vermelho dos gráficos e do mapa pelo
azul→laranja da paleta Okabe-Ito; e o **visual do site**: o *Plenário*, inspirado no carpete verde da Câmara
e nas cúpulas do Congresso, em 8 paletas brasileiras (Amazônia, Bandeira, Café, Câmara, Cerrado, Cordel, Ouro
Preto e Pantanal; o site abre na Câmara), ou o Original, em grafite neutro.

**Cores para daltônicos** — o mesmo mapa de Deputados com as cores padrão e com o botão ligado: quem não
distingue verde de vermelho continua vendo onde a métrica é maior (azul) e menor (laranja).

![Mapa de Deputados com as cores padrão e com as cores para daltônicos](docs/imagens/daltonico_mapa_deputados.png)

## O problema

A **Bússola Pública** vende inteligência legislativa a escritórios de advocacia e áreas de Relações
Governamentais (R$ 15 mil por mês por cliente). Hoje, dois analistas leem o site da Câmara o dia inteiro
para montar um relatório semanal, e isso não escala:

- não existe base de dados, só planilhas pessoais, e o histórico consultado se perde;
- cada analista classifica os temas do seu jeito;
- os alertas dependem da memória do analista;
- nenhum indicador é medido: quantas proposições por tema, qual partido vota mais, qual deputado é mais ativo.

## A solução

| O que antes era manual | O que o Radar entrega |
|---|---|
| Ler o site da Câmara todo dia | Carga automática dos **78 endpoints** da API, todo dia às 06:00 |
| Planilhas pessoais | Banco PostgreSQL em camadas (Bronze → Silver → Gold), com histórico e **20 chaves estrangeiras** |
| Tema escolhido por cada analista | **Tema por IA** (embeddings + similaridade de cosseno), 82,7% de acerto contra os temas oficiais (avaliação sem vazamento) |
| Ler a ementa e escrever o resumo | **Resumo executivo por LLM** em até 3 linhas, com impacto e setores afetados |
| Alerta de memória | **Alerta no Telegram** para proposição de tema crítico com alta relevância |
| Relatório semanal feito à mão | **E-mail de segunda-feira** com o Top 5 da semana |
| Nenhum indicador | **9 painéis públicos**: proposições, votações e partidos, deputados, despesas, agenda, articulação e a operação do próprio pipeline |

## Como funciona

```mermaid
flowchart TB
    N["n8n · todo dia 06:00"] -. orquestra .-> API["API da Câmara · 78 endpoints"]
    API --> L[/"Landing · JSON bruto"/] --> B[("Bronze")] --> S[("Silver · validada")] --> G[("Gold · estrela")] --> M[("27 marts")]
    G <-- "tema, resumo, impacto" --> IA["OpenAI"]
    M --> P["Painéis no GitHub Pages"]
    M --> T["Alertas no Telegram"]
    M --> E["E-mail semanal"]
```

O n8n chama um runner HTTP na VPS, que extrai com `requests` (paginação, *retry*, tratamento de erro por
endpoint), guarda o JSON bruto, valida com Pandas, modela em estrela no PostgreSQL, roda a IA com teto de
custo, recria os marts e publica os painéis. Detalhes em **[arquitetura](docs/arquitetura.md)**,
**[modelo de dados](docs/modelo_dados.md)**, **[camada de IA](docs/ia.md)** e
**[automação](docs/automacao.md)**; o porquê de cada escolha em **[decisões](docs/decisoes.md)**.

## Resultados (13/12/2026)

| Indicador | Valor |
|---|---|
| Cobertura da API | **78/78** endpoints |
| Dados carregados | desde **01/07/2026** (cerca de 5 meses e meio), atualizados todo dia |
| Volume na Gold | 35.218 proposições · 230.396 tramitações · 10.334 votações · 70.215 votos · 118.161 despesas |
| Acurácia da IA | **85,9%** na base inteira · **82,7%** sem vazamento (amostra que não vê os temas oficiais) |
| Custo total de IA | **US$ 2,95** (~16,5 mil resumos e 11,4 mil embeddings, incluindo testes) |
| Execução diária | de 2 h a 4 h 20 min por dia, sem intervenção (cresce com o número de proposições em tramitação, que dobrou na reta final antes do recesso); histórico no painel Operação e Qualidade |
| Qualidade de código | mais de 300 testes, CI a cada envio, detecção de segredos no *pre-commit* |
| Lighthouse (site inteiro) | **≥ 99** em desempenho e **100** em acessibilidade, boas práticas e SEO nas 9 páginas, celular e computador |

**Lighthouse** — [PageSpeed Insights](https://pagespeed.web.dev) (Lighthouse 13) no site publicado, em
13/12/2026. Acessibilidade, boas práticas e SEO deram **100** em todas as páginas; o desempenho:

| Página | Celular | Computador |
|---|---|---|
| Visão Executiva | 100 | 100 |
| Proposições e Temas | 100 | 100 |
| Votações e Partidos | 100 | 100 ¹ |
| Deputados | 100 | 99 |
| Despesas da Cota | 100 | 100 |
| Agenda e Órgãos | 100 | 100 |
| Articulação Política | 100 | 100 |
| Operação e Qualidade | 100 | 100 |
| Glossário | 100 | 100 |

Para chegar aqui, a fonte passou a ser servida pelo próprio site, o CSS virou um arquivo só e cada gráfico é
desenhado quando chega perto da tela (a menor nota foi de 82 para 99). Nesta rodada, o contraste do dourado da
barra lateral (4,4:1) derrubou a acessibilidade no computador para 96; o tom foi clareado (5,5:1) e todas as
páginas voltaram a 100. ¹ O desempenho varia alguns pontos de uma rodada para outra no PageSpeed; em Votações, a
primeira rodada deu 94 e a repetição, 100.

## Banco em modo leitura

O banco de produção fica na VPS, sem porta aberta na internet ([por quê](docs/acesso_ao_banco.md)). Para consultar
os dados, há uma **cópia da camada Gold no Supabase**, recriada todo dia depois da carga, com um usuário que só lê:

| Campo | Valor |
|---|---|
| Host | `aws-2-us-east-1.pooler.supabase.com` (porta `5432`) |
| Banco / schema | `postgres` / `gold` |
| Usuário | `avaliador_radar.oioiirarsyrdifuytrue` |
| Senha | enviada aos professores junto com a entrega |

```sql
-- as 10 proposições mais relevantes, com o tema, o impacto e o resumo escritos pela IA
SELECT sigla_tipo || ' ' || numero || '/' || ano AS proposicao, tema_ia, nivel_impacto,
       round(relevancia_score::numeric, 2) AS relevancia, resumo_executivo
FROM gold.fato_proposicao ORDER BY relevancia_score DESC NULLS LAST LIMIT 10;
```

A cópia no Supabase (Table Editor), com as 35.218 proposições de `gold.fato_proposicao` e as colunas que a IA
preenche: tema, segundo tema, relevância, impacto, resumo executivo, setores afetados, modelo e versão do prompt.

![Cópia de leitura no Supabase: tabela gold.fato_proposicao com os campos da IA](docs/imagens/banco_supabase_fato_proposicao.png)

Detalhes, proteções do usuário de leitura e outros exemplos em **[acesso ao banco](docs/acesso_ao_banco.md)**.

## Prints

**Proposições e Temas** — classificação por IA, acurácia, tramitação e setores afetados:

![Proposições e Temas](docs/imagens/painel_proposicoes_temas.png)

**Votações e Partidos** — votações aprovadas e rejeitadas por semana, cada uma com a sua média (um indicador
que antes ninguém media):

![Votações por semana](docs/imagens/painel_votacoes_semana.png)

**Deputados** — mapa por UF ou região com filtros e destaques; rankings Top 15 com a lista completa e ordenável em tabela:

![Deputados](docs/imagens/painel_deputados.png)

**Operação e Qualidade** — o próprio pipeline como painel (execuções, banco, cobertura, funil):

![Operação e Qualidade](docs/imagens/painel_operacao.png)

**Telegram e e-mail** — a IA na saída: cada alerta e cada item do Top 5 semanal levam o tema e o resumo
executivo gerados pela IA (mais exemplos, inclusive aviso de carga parcial e de falha, em [automação](docs/automacao.md)):

<img src="docs/imagens/telegram_alertas.png" alt="Telegram: aviso de carga concluída e alertas de proposições de tema crítico" width="380"> <img src="docs/imagens/email_semanal_top5.png" alt="E-mail Top 5 da semana com tema, resumo e link de cada proposição" width="520">

**n8n** — ingestão diária executada com sucesso (os prints dos outros workflows estão em
[automação](docs/automacao.md)):

![WF01 no n8n](docs/imagens/n8n_WF01_ingestao_diaria.png)

## O desafio, etapa por etapa

| Etapa | Onde está |
|---|---|
| 1. Exploração da API | [`notebooks/01_exploracao_api.ipynb`](notebooks/01_exploracao_api.ipynb); catálogo dos 78 endpoints em [`config/endpoints.yaml`](config/endpoints.yaml); [dicionário de dados](docs/dicionario_de_dados.md) |
| 2. Extração com Python | [`src/radar/extract/`](src/radar/extract/) — `requests`, paginação, *retry*/`try-except`, JSON bruto salvo antes de transformar |
| 3. Pandas + PostgreSQL | [`src/radar/silver/`](src/radar/silver/) (validações com Pandas, quarentena) e [`sql/gold/`](sql/gold/) (fatos `votacao`, `proposicao`, `despesa`; dimensões `deputado`, `partido`…), carga com SQLAlchemy/psycopg |
| 4. Camada de IA | [`src/radar/ai/`](src/radar/ai/) — caminho A (embeddings + cosseno) **e** caminho B (resumo por LLM); [prompts](docs/ia.md); avaliação em [`notebooks/02_avaliacao_ia.ipynb`](notebooks/02_avaliacao_ia.ipynb) |
| 5. n8n + GitHub | [`n8n/workflows/`](n8n/workflows/) (WF01, WF02, WF03, WF99), 220+ commits por marco, [`.gitignore`](.gitignore), [`requirements.txt`](requirements.txt) |

| Entregável | Onde está |
|---|---|
| Repositório com o pipeline e README | este repositório |
| Banco com ≥ 30 dias de dados | ~5 meses e meio na produção; [cópia de leitura no Supabase](#banco-em-modo-leitura), atualizada todo dia depois da carga, com print |
| Workflow n8n exportado + print | [`n8n/workflows/`](n8n/workflows/) + [automação](docs/automacao.md) |
| Documentação técnica (diagrama, modelo, decisões, prompts) | [docs/](docs/README.md) |
| Apresentação executiva | [slides em PDF](docs/pitch/Radar_Legislativo_pitch.pdf) e [roteiro de fala](docs/pitch/roteiro.md) |

## Como rodar

Requer Python 3.12 e acesso a um PostgreSQL com a extensão `pgvector`.

```bash
make setup            # ambiente virtual, dependências (requirements.txt) e hooks do pre-commit
cp .env.example .env  # preencha as credenciais; o .env nunca vai para o Git
make tunnel           # em outro terminal: túnel SSH até o banco (no caso do autor, na VPS)
make db-init          # cria os schemas bronze, silver, gold e ops
make test             # testes unitários
```

Uma carga completa, do jeito que o n8n faz todo dia:

```bash
python -m radar run --mode incremental              # API → Bronze → Silver → Gold → IA → marts
python -m radar run --mode incremental --skip-ai    # sem a etapa de IA
python -m radar dashboard build                     # gera os painéis em site/
```

### Rodar sem a VPS do autor

O túnel (`make tunnel`) só serve para o banco do autor. Para rodar em outro ambiente, use qualquer
PostgreSQL 16+ com a extensão `pgvector`: um projeto gratuito do Supabase ou o mesmo contêiner usado no CI.

```bash
docker run -d --name radar-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 pgvector/pgvector:pg16
```

No `.env`, aponte `DATABASE_URL` para esse banco (por exemplo,
`postgresql+psycopg://postgres:postgres@localhost:5432/postgres`) e pule o `make tunnel`. Depois, `make db-init`
cria os schemas e a extensão, e a primeira `python -m radar run --mode incremental` carrega os últimos 7 dias.
Sem `OPENAI_API_KEY`, a etapa de IA é pulada com um aviso e o resto do pipeline roda normalmente. Os testes
unitários (`make test`) não precisam de banco.

Outros comandos: `python -m radar catalog check` (cobertura 78/78 contra o OpenAPI), `make ai-avaliar`
(acurácia da IA), `make copia-supabase` (cópia de leitura da Gold) e `python -m radar --help`.
Infraestrutura da VPS (provisionamento, túnel, backup, runner): `infra/vps/README.md`.

## Organização

| Pasta | Conteúdo |
|---|---|
| `src/radar/` | código do pipeline (CLI `python -m radar`): extração, Bronze, Silver, Gold, IA, painéis, runner |
| `sql/` | DDL e cargas das camadas (`gold/`, `ops/`) |
| `config/` | catálogo dos endpoints, OpenAPI oficial, temas da IA, glossário dos painéis |
| `n8n/workflows/` | workflows para importar no n8n |
| `infra/vps/` | scripts e *stack* do Docker Swarm usados na VPS |
| `notebooks/` | exploração da API e avaliação da IA |
| `tests/` | testes unitários e de integração (com respostas reais da API como fixtures) |
| `docs/` | documentação pública e imagens |

## Andamento

| Marco | Status |
|---|---|
| M0 Setup · M0.A Infra VPS | ✅ `v0.0-setup` |
| M1 Catálogo dos 78 endpoints | ✅ `v0.1-catalogo` |
| M2 Landing + Bronze | ✅ `v0.2-bronze` |
| M3 Silver + Gold | ✅ `v0.3-silver-gold` |
| M4 IA | ✅ `v0.4-ia` |
| M5 Dashboards | ✅ `v0.5-dashboards` (27/11/2026) |
| M6 Automação | ✅ `v0.6-automacao` (28/11/2026) |
| M7 Documentação e pitch | 🔄 documentação pública pronta; pitch e verificação final em andamento |

## Próximos passos

- **Produto multi-cliente:** temas críticos e canais de alerta por cliente (hoje são globais).
- **Busca semântica** nas proposições, aproveitando os embeddings já gerados.
- **Texto integral** das proposições (PDF) no resumo, além da ementa.
- **Histórico maior** (legislaturas anteriores) com particionamento da Bronze.
