# Arquitetura

O Radar Legislativo transforma a API de Dados Abertos da Câmara dos Deputados num produto de inteligência
legislativa: dados organizados num banco, proposições classificadas e resumidas por IA, alertas e um
e-mail semanal automáticos e painéis públicos atualizados todo dia.

## Visão geral

```mermaid
flowchart TB
    API["API de Dados Abertos da Câmara<br/>78 endpoints"]

    subgraph VPS["VPS do autor — sem porta pública"]
        N8N["n8n<br/>WF01 todo dia 06:00"]
        RUN["Runner HTTP (FastAPI)<br/>extração com requests, paginação e retry"]
        LA[/"Landing<br/>JSON bruto em disco"/]
        subgraph PG["PostgreSQL 17 + pgvector"]
            BR[("Bronze<br/>JSON versionado")]
            SI[("Silver<br/>39 tabelas validadas")]
            GO[("Gold<br/>modelo estrela · 20 FKs")]
            MA[("27 marts")]
        end
    end

    OAI["OpenAI<br/>embeddings + gpt-4o-mini"]
    SITE["Painéis no GitHub Pages"]
    TG["Telegram<br/>WF02 alertas 10:00"]
    EM["E-mail<br/>WF03 Top 5 segunda 10:00"]

    N8N -- "POST /run" --> RUN
    API --> RUN
    RUN --> LA --> BR --> SI --> GO --> MA
    GO <-- "ementa → tema, resumo, impacto" --> OAI
    MA --> SITE
    MA --> TG
    MA --> EM
```

## Camadas (arquitetura medalhão)

| Camada | Onde | O que guarda | Por quê |
|---|---|---|---|
| **Landing** | disco (`data/landing/`) | resposta da API como veio, uma página por arquivo | se a transformação quebrar, não é preciso chamar a API de novo (pedido do desafio) |
| **Bronze** | schema `bronze` | o mesmo JSON, versionado por hash (só grava o que mudou) | histórico auditável; reprocessar a Silver sem a API |
| **Silver** | schema `silver` | 39 tabelas tipadas, validadas e sem duplicatas | regras de qualidade com Pandas; registros inválidos vão para a quarentena (`ops.qualidade_rejeicoes`) |
| **Gold** | schema `gold` | modelo estrela: 10 fatos, 8 dimensões, 4 pontes, 20 chaves estrangeiras | análise e IA; ver [modelo de dados](modelo_dados.md) |
| **Marts** | schema `gold` | 27 visões materializadas, uma por gráfico ou indicador | painéis rápidos e consultas do n8n |
| **ops** | schema `ops` | execuções, cobertura por endpoint, custos de IA, rejeições | observabilidade: o próprio pipeline vira um painel (Operação e Qualidade) |

## Uma execução, passo a passo

1. **Extração** (`src/radar/extract/`): o catálogo `config/endpoints.yaml` descreve os 78 endpoints (caminho,
   paginação, janela de datas, frequência, de onde vêm os IDs). Chamadas com `requests`, paginação até a
   última página, *retry* com espera crescente e tratamento de erro por endpoint: uma falha vira status
   "parcial", não derruba a carga.
2. **Bronze** (`src/radar/bronze/`): cada registro é gravado com o hash do conteúdo; só versões novas entram.
3. **Silver** (`src/radar/silver/`): `pd.json_normalize`, tipos, validações (campos obrigatórios, datas em
   faixa válida, valores monetários, deduplicação), limpeza de HTML dos textos e reconciliação
   `lidos = gravados + rejeitados + duplicados` por entidade.
4. **Órfãos**: IDs citados sem cadastro (deputado de um voto, proposição de uma pauta, evento de uma votação)
   são buscados na execução seguinte, para que a Gold consiga ligar tudo.
5. **Gold** (`sql/gold/`): dimensões, fatos e pontes por SQL idempotente (*upsert*), com verificação de
   integridade registrada no log.
6. **IA** (`src/radar/ai/`): embeddings das proposições novas, tema por similaridade de cosseno, resumo
   executivo por LLM, relevância. Teto de custo por execução. Ver [camada de IA](ia.md).
7. **Marts** e **painéis**: os marts são recriados; o site estático (Jinja2 + ECharts) é gerado e publicado
   na branch `gh-pages`.

Uma execução diária leva em média ~75 min, quase tudo em chamadas à API (os sub-recursos de milhares de
proposições). O histórico completo está no painel **Operação e Qualidade**.

## Infraestrutura

- **Banco:** PostgreSQL 17 do Supabase instalado na VPS do autor, num banco dedicado ao projeto, com papéis
  separados para escrita (pipeline) e leitura. A porta do banco **não é publicada na internet**: o
  desenvolvimento usa túnel SSH; os serviços da VPS acessam pela rede interna. Ver
  [acesso ao banco](acesso_ao_banco.md).
- **Runner:** serviço FastAPI em contêiner (imagem construída na VPS), sem porta publicada; só o n8n o chama,
  pela rede interna, com token. Uma execução por vez.
- **n8n:** já existente na VPS; orquestra a carga, os alertas e o e-mail. Ver [automação](automacao.md).
- **Backup:** `pg_dump` diário às 03:00 (7 diários + 4 semanais) e teste mensal de restauração.
- **Publicação:** o runner envia o site ao GitHub com uma *deploy key* de escrita restrita a este repositório.
- **Qualidade de código:** mais de 300 testes (unitários e de integração com PostgreSQL + pgvector no CI), `ruff`,
  *pre-commit* com detecção de segredos e GitHub Actions a cada envio.

## Tecnologias

Python 3.12 · requests · Pandas · SQLAlchemy 2 + psycopg 3 · PostgreSQL 17 + pgvector · FastAPI ·
OpenAI (`text-embedding-3-small`, `gpt-4o-mini`) · n8n · Docker Swarm · Jinja2 + Apache ECharts ·
GitHub Actions + GitHub Pages.
