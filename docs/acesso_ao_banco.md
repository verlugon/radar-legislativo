# Acesso ao banco

## Banco de produção: sem porta pública, por decisão de segurança

O pipeline grava num PostgreSQL 17 (Supabase *self-hosted*) na VPS do autor. **A porta desse banco não é
aberta na internet** e não será aberta para a avaliação:

- o banco não publica porta; o pipeline e o n8n o acessam pela rede interna da VPS;
- o autor acessa por **túnel SSH** (`make tunnel`), com chave, a partir da própria máquina;
- o projeto tem papéis separados: um de escrita, usado só pelo pipeline, e um somente leitura;
- backup diário (`pg_dump`) com teste mensal de restauração.

Abrir a porta para terceiros exporia o servidor (que hospeda outros serviços) a varreduras e tentativas de
senha, sem ganho para quem só precisa ler os dados.

## Cópia de leitura para os avaliadores

Para quem quiser consultar ou fazer algo com os dados, há uma **cópia da camada Gold num projeto Supabase
separado**, na nuvem, com um usuário somente leitura:

| Campo | Valor |
|---|---|
| Host | `aws-2-us-east-1.pooler.supabase.com` |
| Porta | `5432` (Session pooler) |
| Banco | `postgres` |
| Usuário | `avaliador_radar.oioiirarsyrdifuytrue` |
| Senha | enviada aos professores junto com a entrega (não fica no repositório) |
| Schema | `gold` |

Funciona em qualquer cliente PostgreSQL (DBeaver, psql, pgAdmin, Python). Exemplo:

```bash
psql "postgresql://avaliador_radar.oioiirarsyrdifuytrue@aws-2-us-east-1.pooler.supabase.com:5432/postgres"
```

```sql
-- quando a cópia foi feita e qual a janela dos painéis
SELECT * FROM gold._sobre;
-- proposições mais relevantes, com tema e resumo da IA
SELECT sigla_tipo, numero, ano, tema_ia, nivel_impacto, relevancia_score, resumo_executivo
FROM gold.fato_proposicao ORDER BY relevancia_score DESC NULLS LAST LIMIT 10;
```

**O que tem na cópia:** as 22 tabelas da Gold (fatos, dimensões e pontes) com as chaves primárias e as
chaves estrangeiras, e os 27 marts dos painéis como tabelas. Fica de fora só `proposicao_embeddings` (os
vetores de 1.536 dimensões; o tema, o resumo e a relevância que eles produzem já estão em
`fato_proposicao`), por isso a cópia tem 19 FKs e a produção, 20. Ocupa ~190 MB (13/12/2026).

A cópia vista no Supabase (Table Editor), com os campos que a IA preenche em `gold.fato_proposicao`:

![Cópia de leitura no Supabase: tabela gold.fato_proposicao com os campos da IA](imagens/banco_supabase_fato_proposicao.png)

**Proteções do usuário de leitura:** só tem permissão de `SELECT` no schema `gold`; a sessão é somente
leitura; consultas são interrompidas depois de 60 s (o projeto está no plano gratuito); não enxerga as
tabelas internas do Supabase. Testado: `INSERT`, `UPDATE`, `DELETE` e `CREATE` são recusados.

**Atualização:** a cópia é recriada por inteiro, numa transação, **todo dia depois da carga** (último passo
do WF01, que chama o runner em `POST /copia/supabase`; leva cerca de 1 minuto). Isso mantém os dados em dia e o
projeto gratuito do Supabase ativo, já que um projeto sem atividade por cerca de 7 dias é pausado. Também dá para
rodar à mão com `make copia-supabase`. A data da última cópia está em `gold._sobre`. A fonte oficial continua sendo o banco da VPS.

## Outras formas de ver os dados sem acessar o banco

- **Painéis:** https://verlugon.github.io/radar-legislativo/ — cada gráfico tem "Ver dados em
  tabela" e os dados de cada página estão em `data/*.json` do próprio site.
- **Modelo de dados** e **dicionário de dados** nesta pasta.

## Números do banco (12/12/2026)

| Camada | Tamanho | Tabelas |
|---|---:|---:|
| Bronze | 1,30 GB | 78 (uma por endpoint) |
| Silver | 0,51 GB | 39 |
| Gold (com marts e embeddings) | 0,58 GB | 23 + 27 marts |
| ops | 22 MB | execuções, cobertura, custos, rejeições, alertas |
| **Total** | **~2,4 GB** | |

Carga contínua desde **01/07/2026** — cerca de 5 meses e meio, bem acima dos 30 dias pedidos —, atualizada todo
dia às 06:00, além das proposições e dos eventos antigos citados por esses registros.
