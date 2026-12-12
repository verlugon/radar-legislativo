# Modelo de dados — camada Gold

Gerado a partir do próprio banco (`pg_constraint`) em 29/11/2026. Colunas completas de cada tabela da API:
[dicionário de dados](dicionario_de_dados.md).

## Como ler

- **Camadas:** Landing (JSON bruto em arquivo) → **Bronze** (JSON versionado no banco) → **Silver**
  (tabelas limpas e validadas, uma por entidade da API) → **Gold** (modelo estrela para análise) → **marts**
  (27 visões materializadas que alimentam os painéis).
- **Gold em estrela:** 10 **fatos** (o que acontece: proposições, votações, votos, despesas, eventos…),
  8 **dimensões** (quem/o quê/quando: deputado, partido, órgão, tema, tempo…) e 4 **pontes** (relações
  muitos-para-muitos: autores, membros de frentes e de órgãos, partidos de blocos).
- **Nos diagramas:** linha **contínua** = chave estrangeira (FK) declarada no banco, garantida pelo
  PostgreSQL; linha **pontilhada** = ligação lógica, usada nas consultas mas sem FK (motivo na seção final).
- **Silver sem FK, de propósito:** no padrão medalhão a Silver é a cópia limpa da fonte, com chave primária
  em todas as 39 tabelas; a integridade entre tabelas é garantida na Gold, que é o modelo de análise.

Números de 12/12/2026: 23 tabelas na Gold, **20 FKs**, 35.211 proposições, 70.215 votos nominais,
118.161 despesas, 1.754 órgãos.

## 1. Proposições e IA

```mermaid
erDiagram
    dim_tipo_proposicao ||--o{ fato_proposicao : "sigla_tipo"
    dim_tema ||--o{ fato_proposicao : "tema_ia (IA)"
    dim_tempo ||--o{ fato_proposicao : "data_apresentacao"
    fato_proposicao ||--o| proposicao_embeddings : "id_proposicao"
    fato_proposicao ||..o{ fato_tramitacao : "id_proposicao"
    dim_orgao ||--o{ fato_tramitacao : "id_orgao"
    fato_proposicao ||..o{ ponte_proposicao_autor : "id_proposicao"
    dim_deputado ||..o{ ponte_proposicao_autor : "id_deputado"

    fato_proposicao {
        int id_proposicao PK
        varchar sigla_tipo FK
        date data_apresentacao FK
        text ementa
        varchar tema_ia FK "classificação por embeddings"
        text resumo_executivo "resumo do LLM"
        varchar nivel_impacto "baixo | medio | alto"
        numeric relevancia_score
    }
    proposicao_embeddings {
        int id_proposicao PK, FK
        vector embedding "1536 dimensões"
        text modelo
    }
    dim_tema {
        int id_tema PK
        varchar nome UK
        bool critico "dispara alerta"
        vector embedding
    }
    dim_tipo_proposicao {
        varchar sigla_tipo PK
        numeric peso_relevancia
    }
    fato_tramitacao {
        int id_proposicao PK
        int sequencia PK
        int id_orgao FK
        date data
    }
    ponte_proposicao_autor {
        int id_proposicao PK
        text nome_autor PK
        int id_deputado
    }
    dim_orgao {
        int id_orgao PK
        text sigla
        text nome
    }
    dim_tempo {
        date data PK
    }
    dim_deputado {
        bigint sk_deputado PK
        int id_deputado
    }
```

## 2. Votações e agenda

```mermaid
erDiagram
    fato_votacao ||--o{ fato_voto : "id_votacao"
    fato_votacao ||--o{ fato_orientacao : "id_votacao"
    dim_deputado ||--o{ fato_voto : "sk_deputado"
    dim_orgao ||--o{ fato_votacao : "id_orgao"
    dim_tempo ||--o{ fato_votacao : "data"
    fato_evento ||--o{ fato_votacao : "id_evento"
    fato_proposicao ||--o{ fato_votacao : "id_proposicao_objeto"
    dim_orgao ||--o{ fato_evento : "id_orgao_principal"
    fato_evento ||--o{ fato_pauta_item : "id_evento"
    fato_evento ||--o{ fato_presenca_evento : "id_evento"
    fato_proposicao ||..o{ fato_pauta_item : "id_proposicao"
    dim_deputado ||..o{ fato_presenca_evento : "id_deputado"
    dim_deputado ||..o{ fato_discurso : "id_deputado"

    fato_votacao {
        varchar id_votacao PK
        date data FK
        int id_orgao FK
        int id_evento FK
        int id_proposicao_objeto FK
        int votos_sim
        int votos_nao
    }
    fato_voto {
        varchar id_votacao PK, FK
        int id_deputado PK
        bigint sk_deputado FK
        varchar tipo_voto
        bool seguiu_partido
        bool seguiu_governo
    }
    fato_orientacao {
        varchar id_votacao PK, FK
        text sigla_partido_bloco PK
        varchar orientacao_voto
    }
    fato_evento {
        int id_evento PK
        int id_orgao_principal FK
        date data
        int qtd_itens_criticos
    }
    fato_pauta_item {
        int id_evento PK, FK
        int ordem PK
        int id_proposicao PK
        bool critico
    }
    fato_presenca_evento {
        int id_evento PK, FK
        int id_deputado PK
    }
    fato_discurso {
        int id_deputado PK
        timestamptz data_hora_inicio PK
    }
    fato_proposicao {
        int id_proposicao PK
    }
    dim_deputado {
        bigint sk_deputado PK
        int id_deputado
    }
    dim_orgao {
        int id_orgao PK
    }
    dim_tempo {
        date data PK
    }
```

## 3. Deputados, despesas e articulação

```mermaid
erDiagram
    dim_deputado ||--o{ fato_despesa : "sk_deputado"
    dim_partido ||--o{ ponte_bloco_partido : "id_partido"
    dim_bloco ||--o{ ponte_bloco_partido : "id_bloco"
    dim_frente ||--o{ ponte_frente_membro : "id_frente"
    dim_orgao ||--o{ ponte_orgao_membro : "id_orgao"
    dim_deputado ||..o{ ponte_frente_membro : "id_deputado"
    dim_deputado ||..o{ ponte_orgao_membro : "id_deputado"

    dim_deputado {
        bigint sk_deputado PK "chave substituta (SCD2)"
        int id_deputado "id da API"
        timestamptz valido_de
        timestamptz valido_ate
        bool atual
        varchar sigla_partido
        char sigla_uf
    }
    fato_despesa {
        char chave_despesa PK "hash do documento"
        bigint sk_deputado FK "versão do deputado na data"
        date data_documento
        text tipo_despesa
        numeric valor_liquido
    }
    dim_partido {
        int id_partido PK
        varchar sigla
    }
    dim_bloco {
        int id_bloco PK
    }
    ponte_bloco_partido {
        int id_bloco PK, FK
        int id_partido PK, FK
    }
    dim_frente {
        int id_frente PK
        text titulo
        int id_legislatura
    }
    ponte_frente_membro {
        int id_frente PK, FK
        int id_deputado PK
    }
    dim_orgao {
        int id_orgao PK
        text sigla
    }
    ponte_orgao_membro {
        int id_orgao PK, FK
        int id_deputado PK
        int cod_titulo PK
        date data_inicio PK
    }
```

## Papel de cada tabela

| Tabela | Tipo | Grão (uma linha por…) | Linhas (12/12/2026) |
|---|---|---|---:|
| `fato_proposicao` | fato | proposição, com tema, resumo e relevância da IA | 35.211 |
| `fato_tramitacao` | fato | passo de tramitação de uma proposição | 230.396 |
| `fato_votacao` | fato | votação (com contagem dos votos nominais) | 10.334 |
| `fato_voto` | fato | voto de um deputado numa votação | 70.215 |
| `fato_orientacao` | fato | orientação de partido/bloco/governo numa votação | 2.816 |
| `fato_despesa` | fato | documento da cota parlamentar | 118.161 |
| `fato_evento` | fato | evento da agenda (sessão, reunião, audiência) | 2.714 |
| `fato_pauta_item` | fato | item da pauta de um evento | 5.986 |
| `fato_presenca_evento` | fato | presença de um deputado num evento | 36.050 |
| `fato_discurso` | fato | discurso de um deputado | 3.806 |
| `dim_deputado` | dimensão (SCD2) | versão do deputado (muda de partido/UF → nova linha) | 10.819 |
| `dim_partido` | dimensão | partido | 26 |
| `dim_orgao` | dimensão | órgão (Plenário, comissões, Mesa…) | 1.754 |
| `dim_tema` | dimensão | tema da classificação por IA | 13 |
| `dim_tipo_proposicao` | dimensão | tipo (PL, PEC, MPV…) com peso de relevância | 181 |
| `dim_frente` | dimensão | frente parlamentar | 1.230 |
| `dim_bloco` | dimensão | bloco partidário | 7 |
| `dim_tempo` | dimensão | dia do calendário | 31.046 |
| `ponte_proposicao_autor` | ponte | autor de uma proposição | 45.468 |
| `ponte_frente_membro` | ponte | deputado numa frente | 146.325 |
| `ponte_orgao_membro` | ponte | mandato de um deputado num órgão | 14.194 |
| `ponte_bloco_partido` | ponte | partido num bloco | 15 |
| `proposicao_embeddings` | IA | vetor da ementa (pgvector) | 11.164 |

## Ligações sem FK (pontilhadas) e por quê

| Ligação | Motivo |
|---|---|
| tramitação e autor → proposição | 261 citações são de **documentos acessórios** (avulsos, substitutivos, emendas, relatórios) que a API devolve sem ementa; a regra de qualidade da Silver os barra e eles não viram proposição |
| item de pauta → proposição | o id da proposição faz parte da chave do item; uma pauta pode citar uma proposição que ainda não foi carregada, e a FK descartaria o item (a busca de órfãos a traz no dia seguinte) |
| presença, discurso, autor, membros → deputado pelo `id_deputado` | `dim_deputado` guarda o histórico (SCD2): o mesmo `id_deputado` aparece em várias versões, então a FK só é possível pela chave substituta `sk_deputado` (usada em votos e despesas) |

**Como as FKs convivem com a carga diária.** Registros sem par (por exemplo, a orientação de uma votação que
não entrou) ficam de fora e aparecem na verificação de integridade do log, em vez de derrubar a carga. Um
tipo de proposição ou órgão que a API ainda não lista entra na dimensão como "não catalogado" / "não
cadastrado na API". Uma votação que cita evento ou proposição ainda não carregados fica com a referência
nula; a busca de órfãos traz o que falta e a carga seguinte preenche.

**Como as dimensões foram completadas.** A lista de órgãos passou a ser lida sem filtro de datas (com o
filtro, a API devolvia só os órgãos criados na legislatura e ficavam de fora Plenário, Mesa e comissões
permanentes); as frentes de legislaturas anteriores vêm da lista de frentes de cada deputado; eventos e
proposições citados fora da janela de carga são buscados pelo mecanismo de órfãos.
