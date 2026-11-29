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
separado**, na nuvem, com acesso somente leitura:

> **Em preparação.** O link do projeto e a conexão de leitura entram aqui quando a cópia for publicada.

A cópia traz as tabelas analíticas (fatos, dimensões, pontes e marts) e é atualizada sob demanda; a fonte
oficial continua sendo o banco da VPS.

## Outras formas de ver os dados sem acessar o banco

- **Painéis:** https://verlugonservicos.github.io/radar-legislativo/ — cada gráfico tem "Ver dados em
  tabela" e os dados de cada página estão em `data/*.json` do próprio site.
- **Modelo de dados** e **dicionário de dados** nesta pasta.

## Números do banco (29/11/2026)

| Camada | Tamanho | Tabelas |
|---|---:|---:|
| Bronze | 1,37 GB | 78 (uma por endpoint) |
| Silver | 0,56 GB | 39 |
| Gold (com marts e embeddings) | 0,68 GB | 23 + 26 marts |
| ops | 23 MB | execuções, cobertura, custos, rejeições, alertas |
| **Total** | **~2,2 GB** | |

Carga contínua desde **01/07/2026** — cerca de 5 meses, bem acima dos 30 dias pedidos —, atualizada todo
dia às 06:00, além das proposições e dos eventos antigos citados por esses registros.
