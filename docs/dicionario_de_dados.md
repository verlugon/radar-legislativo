# Dicionário de dados — Bronze → Silver

Gerado por `python -m radar catalog dicionario` a partir de `config/endpoints.yaml`, `config/destino_silver.yaml` e das respostas reais em `tests/fixtures/api/`. **Todos os campos vão para a Bronze** (payload JSONB integral); esta página mostra os campos observados na amostra e para onde cada endpoint segue na Silver. Campos aninhados aparecem como `pai.filho` e listas de objetos como `lista[].campo`.

Cobertura: **78 endpoints**.

## Resumo

| Grupo | Endpoint (tabela Bronze) | Tipo | Frequência | Destino na Silver |
|-------|--------------------------|------|------------|-------------------|
| referencias | [`referencias_deputados`](#bronzereferenciasdeputados) | referencia | semanal | referencias |
| referencias | [`referencias_deputados_cod_situacao`](#bronzereferenciasdeputadoscodsituacao) | referencia | semanal | referencias |
| referencias | [`referencias_deputados_cod_tipo_profissao`](#bronzereferenciasdeputadoscodtipoprofissao) | referencia | semanal | referencias |
| referencias | [`referencias_deputados_sigla_uf`](#bronzereferenciasdeputadossiglauf) | referencia | semanal | referencias |
| referencias | [`referencias_deputados_tipo_despesa`](#bronzereferenciasdeputadostipodespesa) | referencia | semanal | referencias |
| referencias | [`referencias_eventos`](#bronzereferenciaseventos) | referencia | semanal | referencias |
| referencias | [`referencias_eventos_cod_situacao_evento`](#bronzereferenciaseventoscodsituacaoevento) | referencia | semanal | referencias |
| referencias | [`referencias_eventos_cod_tipo_evento`](#bronzereferenciaseventoscodtipoevento) | referencia | semanal | referencias |
| referencias | [`referencias_orgaos`](#bronzereferenciasorgaos) | referencia | semanal | referencias |
| referencias | [`referencias_orgaos_cod_situacao`](#bronzereferenciasorgaoscodsituacao) | referencia | semanal | referencias |
| referencias | [`referencias_orgaos_cod_tipo_orgao`](#bronzereferenciasorgaoscodtipoorgao) | referencia | semanal | referencias |
| referencias | [`referencias_proposicoes`](#bronzereferenciasproposicoes) | referencia | semanal | referencias |
| referencias | [`referencias_proposicoes_cod_situacao`](#bronzereferenciasproposicoescodsituacao) | referencia | semanal | referencias |
| referencias | [`referencias_proposicoes_cod_tema`](#bronzereferenciasproposicoescodtema) | referencia | semanal | referencias |
| referencias | [`referencias_proposicoes_cod_tipo_autor`](#bronzereferenciasproposicoescodtipoautor) | referencia | semanal | referencias |
| referencias | [`referencias_proposicoes_cod_tipo_tramitacao`](#bronzereferenciasproposicoescodtipotramitacao) | referencia | semanal | referencias |
| referencias | [`referencias_proposicoes_sigla_tipo`](#bronzereferenciasproposicoessiglatipo) | referencia | semanal | referencias |
| referencias | [`referencias_situacoes_deputado`](#bronzereferenciassituacoesdeputado) | referencia | semanal | referencias |
| referencias | [`referencias_situacoes_evento`](#bronzereferenciassituacoesevento) | referencia | semanal | referencias |
| referencias | [`referencias_situacoes_orgao`](#bronzereferenciassituacoesorgao) | referencia | semanal | referencias |
| referencias | [`referencias_situacoes_proposicao`](#bronzereferenciassituacoesproposicao) | referencia | semanal | referencias |
| referencias | [`referencias_tipos_autor`](#bronzereferenciastiposautor) | referencia | semanal | referencias |
| referencias | [`referencias_tipos_evento`](#bronzereferenciastiposevento) | referencia | semanal | referencias |
| referencias | [`referencias_tipos_orgao`](#bronzereferenciastiposorgao) | referencia | semanal | referencias |
| referencias | [`referencias_tipos_proposicao`](#bronzereferenciastiposproposicao) | referencia | semanal | referencias |
| referencias | [`referencias_tipos_tramitacao`](#bronzereferenciastipostramitacao) | referencia | semanal | referencias |
| referencias | [`referencias_uf`](#bronzereferenciasuf) | referencia | semanal | referencias, ufs |
| legislaturas | [`legislaturas`](#bronzelegislaturas) | lista | mensal | legislaturas |
| legislaturas | [`legislaturas_detalhe`](#bronzelegislaturasdetalhe) | detalhe | mensal | legislaturas |
| legislaturas | [`legislaturas_lideres`](#bronzelegislaturaslideres) | subrecurso | mensal | legislaturas_lideres |
| legislaturas | [`legislaturas_mesa`](#bronzelegislaturasmesa) | subrecurso | mensal | legislaturas_mesa |
| partidos | [`partidos`](#bronzepartidos) | lista | diária | partidos |
| partidos | [`partidos_detalhe`](#bronzepartidosdetalhe) | detalhe | semanal | partidos |
| partidos | [`partidos_lideres`](#bronzepartidoslideres) | subrecurso | semanal | partidos_lideres |
| partidos | [`partidos_membros`](#bronzepartidosmembros) | subrecurso | semanal | partidos_membros |
| blocos | [`blocos`](#bronzeblocos) | lista | semanal | blocos |
| blocos | [`blocos_detalhe`](#bronzeblocosdetalhe) | detalhe | semanal | blocos |
| blocos | [`blocos_partidos`](#bronzeblocospartidos) | subrecurso | semanal | blocos_partidos |
| deputados | [`deputados`](#bronzedeputados) | lista | diária | deputados |
| deputados | [`deputados_detalhe`](#bronzedeputadosdetalhe) | detalhe | semanal | deputados |
| deputados | [`deputados_despesas`](#bronzedeputadosdespesas) | subrecurso | diária | despesas |
| deputados | [`deputados_discursos`](#bronzedeputadosdiscursos) | subrecurso | diária | discursos |
| deputados | [`deputados_eventos`](#bronzedeputadoseventos) | subrecurso | diária | eventos_deputados (conformada) |
| deputados | [`deputados_frentes`](#bronzedeputadosfrentes) | subrecurso | semanal | deputados_frentes (conformada) |
| deputados | [`deputados_historico`](#bronzedeputadoshistorico) | subrecurso | semanal | deputados_historico |
| deputados | [`deputados_mandatos_externos`](#bronzedeputadosmandatosexternos) | subrecurso | semanal | deputados_mandatos_externos |
| deputados | [`deputados_ocupacoes`](#bronzedeputadosocupacoes) | subrecurso | semanal | deputados_ocupacoes |
| deputados | [`deputados_orgaos`](#bronzedeputadosorgaos) | subrecurso | semanal | deputados_orgaos (conformada), orgaos_membros (conformada) |
| deputados | [`deputados_profissoes`](#bronzedeputadosprofissoes) | subrecurso | semanal | deputados_profissoes |
| orgaos | [`orgaos`](#bronzeorgaos) | lista | semanal | orgaos |
| orgaos | [`orgaos_detalhe`](#bronzeorgaosdetalhe) | detalhe | semanal | orgaos |
| orgaos | [`orgaos_eventos`](#bronzeorgaoseventos) | subrecurso | diária | eventos_orgaos (conformada) |
| orgaos | [`orgaos_membros`](#bronzeorgaosmembros) | subrecurso | semanal | orgaos_membros (conformada), deputados_orgaos (conformada) |
| orgaos | [`orgaos_votacoes`](#bronzeorgaosvotacoes) | subrecurso | diária | votacoes_proposicoes (conformada) |
| eventos | [`eventos`](#bronzeeventos) | lista | diária | eventos, eventos_orgaos (conformada) |
| eventos | [`eventos_detalhe`](#bronzeeventosdetalhe) | detalhe | diária | eventos |
| eventos | [`eventos_deputados`](#bronzeeventosdeputados) | subrecurso | diária | eventos_deputados (conformada) |
| eventos | [`eventos_orgaos`](#bronzeeventosorgaos) | subrecurso | diária | eventos_orgaos (conformada) |
| eventos | [`eventos_pauta`](#bronzeeventospauta) | subrecurso | diária | eventos_pauta |
| eventos | [`eventos_votacoes`](#bronzeeventosvotacoes) | subrecurso | diária | votacoes_proposicoes (conformada) |
| frentes | [`frentes`](#bronzefrentes) | lista | semanal | frentes |
| frentes | [`frentes_detalhe`](#bronzefrentesdetalhe) | detalhe | semanal | frentes |
| frentes | [`frentes_membros`](#bronzefrentesmembros) | subrecurso | semanal | frentes_membros, deputados_frentes (conformada) |
| grupos | [`grupos`](#bronzegrupos) | lista | mensal | grupos |
| grupos | [`grupos_detalhe`](#bronzegruposdetalhe) | detalhe | mensal | grupos |
| grupos | [`grupos_historico`](#bronzegruposhistorico) | subrecurso | mensal | grupos_historico |
| grupos | [`grupos_membros`](#bronzegruposmembros) | subrecurso | mensal | grupos_membros |
| proposicoes | [`proposicoes`](#bronzeproposicoes) | lista | diária | proposicoes |
| proposicoes | [`proposicoes_detalhe`](#bronzeproposicoesdetalhe) | detalhe | diária | proposicoes |
| proposicoes | [`proposicoes_autores`](#bronzeproposicoesautores) | subrecurso | diária | proposicoes_autores |
| proposicoes | [`proposicoes_relacionadas`](#bronzeproposicoesrelacionadas) | subrecurso | diária | proposicoes_relacionadas |
| proposicoes | [`proposicoes_temas`](#bronzeproposicoestemas) | subrecurso | diária | proposicoes_temas |
| proposicoes | [`proposicoes_tramitacoes`](#bronzeproposicoestramitacoes) | subrecurso | diária | proposicoes_tramitacoes |
| proposicoes | [`proposicoes_votacoes`](#bronzeproposicoesvotacoes) | subrecurso | diária | votacoes_proposicoes (conformada) |
| votacoes | [`votacoes`](#bronzevotacoes) | lista | diária | votacoes, votacoes_proposicoes (conformada) |
| votacoes | [`votacoes_detalhe`](#bronzevotacoesdetalhe) | detalhe | diária | votacoes, votacoes_proposicoes (conformada) |
| votacoes | [`votacoes_orientacoes`](#bronzevotacoesorientacoes) | subrecurso | diária | votacoes_orientacoes |
| votacoes | [`votacoes_votos`](#bronzevotacoesvotos) | subrecurso | diária | votos |

## Referencias

### `bronze.referencias_deputados`

`GET /referencias/deputados` · referencia · semanal · chave: `objeto_unico`

**Destino na Silver:** `silver.referencias`
**Observação:** Agregada: dados é um objeto com várias listas (confirmado na fixture); 1 linha na Bronze, explodida na Silver.

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `siglaUF.cod` | texto | 0/1 | 6 |
| `siglaUF.sigla` | texto | 0/1 | AC |
| `siglaUF.nome` | texto | 0/1 | ACRE |
| `siglaUF.descricao` | nulo | 1/1 |  |
| `siglaSituacao.cod` | nulo | 1/1 |  |
| `siglaSituacao.sigla` | texto | 0/1 | A |
| `siglaSituacao.nome` | texto | 0/1 | Afastado |
| `siglaSituacao.descricao` | nulo | 1/1 |  |
| `codTipoProfissao.cod` | texto | 0/1 | 1 |
| `codTipoProfissao.sigla` | nulo | 1/1 |  |
| `codTipoProfissao.nome` | texto | 0/1 | Administrador |
| `codTipoProfissao.descricao` | nulo | 1/1 |  |

### `bronze.referencias_deputados_cod_situacao`

`GET /referencias/deputados/codSituacao` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 8 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | nulo | 5/5 |  |
| `sigla` | texto | 0/5 | A |
| `nome` | texto | 0/5 | Afastado |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_deputados_cod_tipo_profissao`

`GET /referencias/deputados/codTipoProfissao` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 174 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 1 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Administrador |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_deputados_sigla_uf`

`GET /referencias/deputados/siglaUF` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 27 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 6 |
| `sigla` | texto | 0/5 | AC |
| `nome` | texto | 0/5 | ACRE |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_deputados_tipo_despesa`

`GET /referencias/deputados/tipoDespesa` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 26 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 1 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | MANUTENÇÃO DE ESCRITÓRIO DE APOIO À ATIV… |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_eventos`

`GET /referencias/eventos` · referencia · semanal · chave: `objeto_unico`

**Destino na Silver:** `silver.referencias`
**Observação:** Agregada: dados é um objeto com várias listas (confirmado na fixture); 1 linha na Bronze, explodida na Silver.

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `codTipoEvento.cod` | texto | 0/1 | 110 |
| `codTipoEvento.sigla` | nulo | 1/1 |  |
| `codTipoEvento.nome` | texto | 0/1 | Sessão Deliberativa |
| `codTipoEvento.descricao` | nulo | 1/1 |  |
| `codSituacao.cod` | texto | 0/1 | 1 |
| `codSituacao.sigla` | nulo | 1/1 |  |
| `codSituacao.nome` | texto | 0/1 | Não Confirmada            |
| `codSituacao.descricao` | nulo | 1/1 |  |

### `bronze.referencias_eventos_cod_situacao_evento`

`GET /referencias/eventos/codSituacaoEvento` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 10 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 1 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Não Confirmada            |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_eventos_cod_tipo_evento`

`GET /referencias/eventos/codTipoEvento` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 41 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 110 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Sessão Deliberativa |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_orgaos`

`GET /referencias/orgaos` · referencia · semanal · chave: `objeto_unico`

**Destino na Silver:** `silver.referencias`
**Observação:** Agregada: dados é um objeto com várias listas (confirmado na fixture); 1 linha na Bronze, explodida na Silver.

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `idTipoOrgao.cod` | texto | 0/1 | 1 |
| `idTipoOrgao.sigla` | nulo | 1/1 |  |
| `idTipoOrgao.nome` | texto | 0/1 | Comissão Diretora |
| `idTipoOrgao.descricao` | nulo | 1/1 |  |
| `idSituacao.cod` | texto | 0/1 | 2 |
| `idSituacao.sigla` | nulo | 1/1 |  |
| `idSituacao.nome` | texto | 0/1 | Pronta para criação |
| `idSituacao.descricao` | nulo | 1/1 |  |

### `bronze.referencias_orgaos_cod_situacao`

`GET /referencias/orgaos/codSituacao` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 20 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 2 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Pronta para criação |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_orgaos_cod_tipo_orgao`

`GET /referencias/orgaos/codTipoOrgao` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 55 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 1 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Comissão Diretora |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_proposicoes`

`GET /referencias/proposicoes` · referencia · semanal · chave: `objeto_unico`

**Destino na Silver:** `silver.referencias`
**Observação:** Agregada: dados é um objeto com várias listas (confirmado na fixture); 1 linha na Bronze, explodida na Silver.

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `siglaTipo.cod` | texto | 0/1 | 27 |
| `siglaTipo.sigla` | texto | 0/1 | OF |
| `siglaTipo.nome` | texto | 0/1 | Ofício do Congresso Nacional |
| `siglaTipo.descricao` | nulo | 1/1 |  |
| `codSituacao.cod` | texto | 0/1 | 900 |
| `codSituacao.sigla` | nulo | 1/1 |  |
| `codSituacao.nome` | texto | 0/1 | Aguardando Autógrafos na Mesa |
| `codSituacao.descricao` | nulo | 1/1 |  |
| `tiposTramitacao.cod` | texto | 0/1 | 5 |
| `tiposTramitacao.sigla` | nulo | 1/1 |  |
| `tiposTramitacao.nome` | texto | 0/1 | Não Informado |
| `tiposTramitacao.descricao` | nulo | 1/1 |  |
| `codTema.cod` | texto | 0/1 | 34 |
| `codTema.sigla` | nulo | 1/1 |  |
| `codTema.nome` | texto | 0/1 | Administração Pública |
| `codTema.descricao` | nulo | 1/1 |  |
| `codTipoAutor.cod` | texto | 0/1 | 1 |
| `codTipoAutor.sigla` | nulo | 1/1 |  |
| `codTipoAutor.nome` | texto | 0/1 | COMISSÃO DIRETORA |
| `codTipoAutor.descricao` | nulo | 1/1 |  |

### `bronze.referencias_proposicoes_cod_situacao`

`GET /referencias/proposicoes/codSituacao` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 99 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 900 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Aguardando Autógrafos na Mesa |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_proposicoes_cod_tema`

`GET /referencias/proposicoes/codTema` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 32 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 34 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Administração Pública |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_proposicoes_cod_tipo_autor`

`GET /referencias/proposicoes/codTipoAutor` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 58 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 1 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | COMISSÃO DIRETORA |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_proposicoes_cod_tipo_tramitacao`

`GET /referencias/proposicoes/codTipoTramitacao` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 235 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 5 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Não Informado |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_proposicoes_sigla_tipo`

`GET /referencias/proposicoes/siglaTipo` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 544 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 27 |
| `sigla` | texto | 0/5 | OF |
| `nome` | texto | 0/5 | Ofício do Congresso Nacional |
| `descricao` | texto | 1/5 | Consulta |

### `bronze.referencias_situacoes_deputado`

`GET /referencias/situacoesDeputado` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 8 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | nulo | 5/5 |  |
| `sigla` | texto | 0/5 | A |
| `nome` | texto | 0/5 | Afastado |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_situacoes_evento`

`GET /referencias/situacoesEvento` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 10 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 1 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Não Confirmada            |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_situacoes_orgao`

`GET /referencias/situacoesOrgao` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 20 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 2 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Pronta para criação |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_situacoes_proposicao`

`GET /referencias/situacoesProposicao` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 99 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 900 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Aguardando Autógrafos na Mesa |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_tipos_autor`

`GET /referencias/tiposAutor` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 58 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 1 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | COMISSÃO DIRETORA |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_tipos_evento`

`GET /referencias/tiposEvento` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 41 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 110 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Sessão Deliberativa |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_tipos_orgao`

`GET /referencias/tiposOrgao` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 55 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 1 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Comissão Diretora |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_tipos_proposicao`

`GET /referencias/tiposProposicao` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 544 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 27 |
| `sigla` | texto | 0/5 | OF |
| `nome` | texto | 0/5 | Ofício do Congresso Nacional |
| `descricao` | texto | 1/5 | Consulta |

### `bronze.referencias_tipos_tramitacao`

`GET /referencias/tiposTramitacao` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`

Amostra: 235 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 5 |
| `sigla` | nulo | 5/5 |  |
| `nome` | texto | 0/5 | Não Informado |
| `descricao` | nulo | 5/5 |  |

### `bronze.referencias_uf`

`GET /referencias/uf` · referencia · semanal · chave: `cod`

**Destino na Silver:** `silver.referencias`, `silver.ufs`

Amostra: 27 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cod` | texto | 0/5 | 6 |
| `sigla` | texto | 0/5 | AC |
| `nome` | texto | 0/5 | ACRE |
| `descricao` | nulo | 5/5 |  |


## Legislaturas

### `bronze.legislaturas`

`GET /legislaturas` · lista · mensal · paginado · chave: `id`

**Destino na Silver:** `silver.legislaturas`

Amostra: 5 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 57 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `dataInicio` | texto | 0/5 | 2023-02-01 |
| `dataFim` | texto | 0/5 | 2027-01-31 |

### `bronze.legislaturas_detalhe`

`GET /legislaturas/{id}` · detalhe · mensal · chave: `id`

**Destino na Silver:** `silver.legislaturas`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/1 | 57 |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `dataInicio` | texto | 0/1 | 2023-02-01 |
| `dataFim` | texto | 0/1 | 2027-01-31 |

### `bronze.legislaturas_lideres`

`GET /legislaturas/{id}/lideres` · subrecurso · mensal · paginado · chave: `{id_pai}, parlamentar.id, titulo, dataInicio`

**Destino na Silver:** `silver.legislaturas_lideres`

Amostra: 5 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `parlamentar.id` | inteiro | 0/5 | 133439 |
| `parlamentar.uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `parlamentar.nome` | texto | 0/5 | André Figueiredo |
| `parlamentar.siglaPartido` | texto | 0/5 | PDT |
| `parlamentar.uriPartido` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `parlamentar.siglaUf` | texto | 0/5 | CE |
| `parlamentar.idLegislatura` | inteiro | 0/5 | 57 |
| `parlamentar.email` | texto | 0/5 | dep.andrefigueiredo@camara.leg.br |
| `parlamentar.urlFoto` | texto | 0/5 | https://www.camara.leg.br/internet/deput… |
| `titulo` | texto | 0/5 | Presidente |
| `bancada.tipo` | texto | 0/5 | Partido Político |
| `bancada.nome` | texto | 0/5 | PDT |
| `bancada.uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `dataInicio` | texto | 0/5 | 2023-01-31 |
| `dataFim` | texto | 2/5 | 2025-09-17 |

### `bronze.legislaturas_mesa`

`GET /legislaturas/{id}/mesa` · subrecurso · mensal · chave: `{id_pai}, id, codTitulo, dataInicio`

**Destino na Silver:** `silver.legislaturas_mesa`

Amostra: 22 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 178947 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `nome` | texto | 0/5 | Sóstenes Cavalcante |
| `siglaPartido` | texto | 0/5 | PL |
| `uriPartido` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `siglaUf` | texto | 0/5 | RJ |
| `idLegislatura` | inteiro | 0/5 | 57 |
| `urlFoto` | texto | 0/5 | https://www.camara.leg.br/internet/deput… |
| `email` | nulo | 5/5 |  |
| `dataInicio` | texto | 0/5 | 2023-02-01 |
| `dataFim` | texto | 2/5 | 2025-02-01 |
| `titulo` | texto | 0/5 | 2º Vice-Presidente |
| `codTitulo` | texto | 0/5 | 3 |


## Partidos

### `bronze.partidos`

`GET /partidos` · lista · diária · paginado · chave: `id`

**Destino na Silver:** `silver.partidos`

Amostra: 5 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 36898 |
| `sigla` | texto | 0/5 | AVANTE |
| `nome` | texto | 0/5 | Avante |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |

### `bronze.partidos_detalhe`

`GET /partidos/{id}` · detalhe · semanal · chave: `id`

**Destino na Silver:** `silver.partidos`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/1 | 36898 |
| `sigla` | texto | 0/1 | AVANTE |
| `nome` | texto | 0/1 | Avante |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `status.data` | texto | 0/1 | 2026-04-15T21:26 |
| `status.idLegislatura` | texto | 0/1 | 57 |
| `status.situacao` | texto | 0/1 | Ativo |
| `status.totalPosse` | texto | 0/1 | 7 |
| `status.totalMembros` | texto | 0/1 | 5 |
| `status.uriMembros` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `status.lider.uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `status.lider.nome` | texto | 0/1 | Waldemar Oliveira |
| `status.lider.siglaPartido` | texto | 0/1 | AVANTE |
| `status.lider.uriPartido` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `status.lider.uf` | texto | 0/1 | PE |
| `status.lider.idLegislatura` | inteiro | 0/1 | 57 |
| `status.lider.urlFoto` | texto | 0/1 | https://www.camara.leg.br/internet/deput… |
| `numeroEleitoral` | nulo | 1/1 |  |
| `urlLogo` | texto | 0/1 | https://www.camara.leg.br/internet/Deput… |
| `urlWebSite` | nulo | 1/1 |  |
| `urlFacebook` | nulo | 1/1 |  |

### `bronze.partidos_lideres`

`GET /partidos/{id}/lideres` · subrecurso · semanal · paginado · chave: `{id_pai}, id, codTitulo, dataInicio`

**Destino na Silver:** `silver.partidos_lideres`

Amostra: 4 registro(s) na resposta de 2026-11-22 (4 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/4 | 160510 |
| `uri` | texto | 0/4 | https://dadosabertos.camara.leg.br/api/v… |
| `idLegislatura` | inteiro | 0/4 | 57 |
| `nome` | texto | 0/4 | Luis Tibé |
| `siglaPartido` | texto | 0/4 | AVANTE |
| `uriPartido` | texto | 0/4 | https://dadosabertos.camara.leg.br/api/v… |
| `siglaUf` | texto | 0/4 | MG |
| `email` | texto | 0/4 | dep.luistibe@camara.leg.br |
| `urlFoto` | texto | 0/4 | https://www.camara.leg.br/internet/deput… |
| `titulo` | texto | 0/4 | Presidente |
| `codTitulo` | inteiro | 0/4 | 1 |
| `dataInicio` | texto | 0/4 | 2026-03-31 |
| `dataFim` | nulo | 4/4 |  |

### `bronze.partidos_membros`

`GET /partidos/{id}/membros` · subrecurso · semanal · paginado · chave: `{id_pai}, id`

**Destino na Silver:** `silver.partidos_membros`

Amostra: 5 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 91228 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `nome` | texto | 0/5 | Waldemar Oliveira |
| `siglaPartido` | texto | 0/5 | AVANTE |
| `uriPartido` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `siglaUf` | texto | 0/5 | PE |
| `idLegislatura` | inteiro | 0/5 | 57 |
| `urlFoto` | texto | 0/5 | https://www.camara.leg.br/internet/deput… |
| `email` | texto | 0/5 | dep.waldemaroliveira@camara.leg.br |


## Blocos

### `bronze.blocos`

`GET /blocos` · lista · semanal · paginado · chave: `id`

**Destino na Silver:** `silver.blocos`

Amostra: 5 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | texto | 0/5 | 590 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `nome` | texto | 0/5 | AVANTE, SOLIDARIEDADE, PRD |
| `idLegislatura` | texto | 0/5 | 57 |
| `federacao` | booleano | 0/5 | False |

### `bronze.blocos_detalhe`

`GET /blocos/{id}` · detalhe · semanal · chave: `id`

**Destino na Silver:** `silver.blocos`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | texto | 0/1 | 590 |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `nome` | texto | 0/1 | AVANTE, SOLIDARIEDADE, PRD |
| `idLegislatura` | texto | 0/1 | 57 |
| `federacao` | booleano | 0/1 | False |

### `bronze.blocos_partidos`

`GET /blocos/{id}/partidos` · subrecurso · semanal · chave: `{id_pai}, sigla`

**Destino na Silver:** `silver.blocos_partidos`

Amostra: 3 registro(s) na resposta de 2026-11-22 (3 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/3 | 584 |
| `sigla` | texto | 0/3 | PT |
| `nome` | texto | 0/3 | Partido dos Trabalhadores |
| `uri` | texto | 0/3 | https://dadosabertos.camara.leg.br/api/v… |


## Deputados

### `bronze.deputados`

`GET /deputados` · lista · diária · paginado · chave: `id`

**Destino na Silver:** `silver.deputados`

Amostra: 100 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 220593 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `nome` | texto | 0/5 | Abilio Brunini |
| `siglaPartido` | texto | 0/5 | PL |
| `uriPartido` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `siglaUf` | texto | 0/5 | MT |
| `idLegislatura` | inteiro | 0/5 | 57 |
| `urlFoto` | texto | 0/5 | https://www.camara.leg.br/internet/deput… |
| `email` | texto | 1/5 | dep.acaciofavacho@camara.leg.br |

### `bronze.deputados_detalhe`

`GET /deputados/{id}` · detalhe · semanal · chave: `id`

**Destino na Silver:** `silver.deputados`
**Fica só na Bronze:** `cpf` (dado pessoal sem uso no produto)

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/1 | 220593 |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `nomeCivil` | texto | 0/1 | ABILIO JACQUES BRUNINI MOUMER |
| `ultimoStatus.id` | inteiro | 0/1 | 220593 |
| `ultimoStatus.uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `ultimoStatus.nome` | texto | 0/1 | Abilio Brunini |
| `ultimoStatus.siglaPartido` | texto | 0/1 | PL |
| `ultimoStatus.uriPartido` | nulo | 1/1 |  |
| `ultimoStatus.siglaUf` | texto | 0/1 | MT |
| `ultimoStatus.idLegislatura` | inteiro | 0/1 | 57 |
| `ultimoStatus.urlFoto` | texto | 0/1 | https://www.camara.leg.br/internet/deput… |
| `ultimoStatus.email` | nulo | 1/1 |  |
| `ultimoStatus.data` | texto | 0/1 | 2025-01-01 |
| `ultimoStatus.nomeEleitoral` | texto | 0/1 | Abilio Brunini |
| `ultimoStatus.gabinete.nome` | nulo | 1/1 |  |
| `ultimoStatus.gabinete.predio` | nulo | 1/1 |  |
| `ultimoStatus.gabinete.sala` | nulo | 1/1 |  |
| `ultimoStatus.gabinete.andar` | nulo | 1/1 |  |
| `ultimoStatus.gabinete.telefone` | nulo | 1/1 |  |
| `ultimoStatus.gabinete.email` | nulo | 1/1 |  |
| `ultimoStatus.situacao` | texto | 0/1 | Vacância |
| `ultimoStatus.condicaoEleitoral` | texto | 0/1 | Titular |
| `ultimoStatus.descricaoStatus` | nulo | 1/1 |  |
| `cpf` | texto | 0/1 | 00000000000 |
| `sexo` | texto | 0/1 | M |
| `urlWebsite` | nulo | 1/1 |  |
| `redeSocial` | nulo | 1/1 |  |
| `dataNascimento` | texto | 0/1 | 1984-01-31 |
| `dataFalecimento` | nulo | 1/1 |  |
| `ufNascimento` | texto | 0/1 | MT |
| `municipioNascimento` | texto | 0/1 | Cuiabá |
| `escolaridade` | texto | 0/1 | Superior |

### `bronze.deputados_despesas`

`GET /deputados/{id}/despesas` · subrecurso · diária · paginado · chave: `{id_pai}, ano, mes, codDocumento, numDocumento, parcela, valorDocumento`

**Destino na Silver:** `silver.despesas`
**Observação:** Sem datas a API retorna 6 meses.

Amostra: 5 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `ano` | inteiro | 0/5 | 2026 |
| `mes` | inteiro | 0/5 | 10 |
| `tipoDespesa` | texto | 0/5 | HOSPEDAGEM ,EXCETO DO PARLAMENTAR NO DIS… |
| `codDocumento` | texto | 0/5 | 8161842 |
| `tipoDocumento` | texto | 0/5 | Nota Fiscal |
| `codTipoDocumento` | inteiro | 0/5 | 0 |
| `dataDocumento` | texto | 0/5 | 2026-10-05T00:00:00 |
| `numDocumento` | texto | 0/5 | 12722 |
| `valorDocumento` | decimal | 0/5 | 1542.25 |
| `urlDocumento` | texto | 3/5 | https://www.camara.leg.br/cota-parlament… |
| `nomeFornecedor` | texto | 0/5 | M C G MONTEIRO LTDA |
| `cnpjCpfFornecedor` | texto | 0/5 | 07810282000212 |
| `valorLiquido` | decimal | 0/5 | -1542.25 |
| `valorGlosa` | decimal | 0/5 | 0.0 |
| `numRessarcimento` | texto | 2/5 | 0 |
| `codLote` | inteiro | 0/5 | 2268134 |
| `parcela` | inteiro | 0/5 | 0 |

### `bronze.deputados_discursos`

`GET /deputados/{id}/discursos` · subrecurso · diária · paginado · chave: `{id_pai}, dataHoraInicio, tipoDiscurso, urlTexto`

**Destino na Silver:** `silver.discursos`
**Observação:** Sem datas a API retorna 7 dias.

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `dataHoraInicio` | texto | 0/1 | 2026-11-04T15:04 |
| `dataHoraFim` | nulo | 1/1 |  |
| `uriEvento` | nulo | 1/1 |  |
| `faseEvento.titulo` | texto | 0/1 | Breves Comunicações |
| `faseEvento.dataHoraInicio` | nulo | 1/1 |  |
| `faseEvento.dataHoraFim` | nulo | 1/1 |  |
| `tipoDiscurso` | texto | 0/1 | BREVES COMUNICAÇÕES |
| `urlTexto` | texto | 0/1 | https://imagem.camara.gov.br/dc_20b.asp?… |
| `urlAudio` | nulo | 1/1 |  |
| `urlVideo` | nulo | 1/1 |  |
| `keywords` | texto | 0/1 | Candidato reeleito,Amazonas,Eleitorado,I… |
| `sumario` | texto | 0/1 | O Deputado agradeceu os mais de 137 mil … |
| `transcricao` | texto | 0/1 | O SR. ADAIL FILHO (Bloco/MDB - AM. Sem r… |

### `bronze.deputados_eventos`

`GET /deputados/{id}/eventos` · subrecurso · diária · paginado · chave: `{id_pai}, id`

**Destino na Silver:** `silver.eventos_deputados (conformada)`

Amostra: 2 registro(s) na resposta de 2026-11-22 (2 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/2 | 83363 |
| `uri` | texto | 0/2 | https://dadosabertos.camara.leg.br/api/v… |
| `dataHoraInicio` | texto | 0/2 | 2026-11-17T13:55 |
| `dataHoraFim` | texto | 1/2 | 2026-11-17T18:11 |
| `situacao` | texto | 0/2 | Encerrada |
| `descricaoTipo` | texto | 0/2 | Sessão Deliberativa |
| `descricao` | texto | 0/2 | Sessão Deliberativa Extraordinária Semip… |
| `localExterno` | nulo | 2/2 |  |
| `orgaos` | lista | 0/2 |  |
| `orgaos[].id` | inteiro | 0/2 | 180 |
| `orgaos[].uri` | texto | 0/2 | https://dadosabertos.camara.leg.br/api/v… |
| `orgaos[].sigla` | texto | 0/2 | PLEN |
| `orgaos[].nome` | texto | 0/2 | Plenário |
| `orgaos[].apelido` | texto | 0/2 | Plenário |
| `orgaos[].codTipoOrgao` | inteiro | 0/2 | 26 |
| `orgaos[].tipoOrgao` | texto | 0/2 | Plenário Virtual |
| `orgaos[].nomePublicacao` | texto | 0/2 | Plenário |
| `orgaos[].nomeResumido` | texto | 0/2 | Plenário |
| `localCamara.nome` | texto | 0/2 | Plenário da Câmara dos Deputados |
| `localCamara.predio` | nulo | 2/2 |  |
| `localCamara.sala` | nulo | 2/2 |  |
| `localCamara.andar` | nulo | 2/2 |  |
| `urlRegistro` | texto | 1/2 | https://www.youtube.com/watch?v=XwiLj7eS… |

### `bronze.deputados_frentes`

`GET /deputados/{id}/frentes` · subrecurso · semanal · chave: `{id_pai}, id`

**Destino na Silver:** `silver.deputados_frentes (conformada)`
**Observação:** Sem paginação: lista completa numa resposta (confirmado: centenas de registros, só link self).

Amostra: 134 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 55606 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `titulo` | texto | 0/5 | Frente Parlamentar em Defesa da Polícia … |
| `idLegislatura` | inteiro | 0/5 | 57 |

### `bronze.deputados_historico`

`GET /deputados/{id}/historico` · subrecurso · semanal · chave: `{id_pai}, dataHora, idLegislatura, siglaPartido, situacao`

**Destino na Silver:** `silver.deputados_historico`
**Observação:** situacao pode vir nula (entra vazia na chave_registro).

Amostra: 3 registro(s) na resposta de 2026-11-22 (3 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/3 | 220593 |
| `uri` | texto | 0/3 | https://dadosabertos.camara.leg.br/api/v… |
| `nome` | texto | 0/3 | Abilio Brunini |
| `nomeEleitoral` | texto | 0/3 | ABILIO BRUNINI |
| `siglaPartido` | texto | 0/3 | PL |
| `uriPartido` | texto | 0/3 | https://dadosabertos.camara.leg.br/api/v… |
| `siglaUf` | texto | 0/3 | MT |
| `idLegislatura` | inteiro | 0/3 | 57 |
| `email` | nulo | 3/3 |  |
| `urlFoto` | texto | 0/3 | https://www.camara.leg.br/internet/deput… |
| `dataHora` | texto | 0/3 | 2023-02-01T00:00 |
| `situacao` | texto | 1/3 | Exercício |
| `condicaoEleitoral` | texto | 1/3 | Titular |
| `descricaoStatus` | texto | 0/3 | Nome no início da legislatura / Partido … |

### `bronze.deputados_mandatos_externos`

`GET /deputados/{id}/mandatosExternos` · subrecurso · semanal · chave: `{id_pai}, cargo, siglaUf, municipio, anoInicio`

**Destino na Silver:** `silver.deputados_mandatos_externos`

Amostra: 2 registro(s) na resposta de 2026-11-22 (2 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `cargo` | texto | 0/2 | Vereador(a) |
| `siglaUf` | texto | 0/2 | MT |
| `municipio` | texto | 0/2 | Cuiabá |
| `anoInicio` | texto | 0/2 | 2017 |
| `anoFim` | texto | 1/2 | 2020 |
| `siglaPartidoEleicao` | texto | 0/2 | PSC |
| `uriPartidoEleicao` | texto | 0/2 | https://dadosabertos.camara.leg.br/api/v… |

### `bronze.deputados_ocupacoes`

`GET /deputados/{id}/ocupacoes` · subrecurso · semanal · chave: `{id_pai}, titulo, entidade, anoInicio`

**Destino na Silver:** `silver.deputados_ocupacoes`
**Observação:** Campos da chave podem vir nulos (entram vazios na chave_registro).

Amostra: 7 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `titulo` | texto | 0/5 | Conselheira - Membro do Conselho Curador |
| `entidade` | texto | 0/5 | Fundação Julita |
| `entidadeUF` | texto | 0/5 | SP |
| `entidadePais` | texto | 0/5 | BRASIL |
| `anoInicio` | inteiro | 0/5 | 2016 |
| `anoFim` | inteiro | 2/5 | 2016 |

### `bronze.deputados_orgaos`

`GET /deputados/{id}/orgaos` · subrecurso · semanal · paginado · chave: `{id_pai}, idOrgao, codTitulo, dataInicio`

**Destino na Silver:** `silver.deputados_orgaos (conformada)`, `silver.orgaos_membros (conformada)`

Amostra: 5 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `idOrgao` | inteiro | 0/5 | 2006 |
| `uriOrgao` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `siglaOrgao` | texto | 0/5 | CDU |
| `nomeOrgao` | texto | 0/5 | Comissão de Desenvolvimento Urbano |
| `nomePublicacao` | texto | 0/5 | Comissão de Desenvolvimento Urbano |
| `titulo` | texto | 0/5 | Suplente |
| `codTitulo` | texto | 0/5 | 102 |
| `dataInicio` | texto | 0/5 | 2023-03-15T00:00 |
| `dataFim` | texto | 0/5 | 2024-02-04T00:00 |

### `bronze.deputados_profissoes`

`GET /deputados/{id}/profissoes` · subrecurso · semanal · chave: `{id_pai}, codTipoProfissao, dataHora`

**Destino na Silver:** `silver.deputados_profissoes`

Amostra: 2 registro(s) na resposta de 2026-11-22 (2 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `dataHora` | texto | 0/2 | 2022-11-14T08:01 |
| `codTipoProfissao` | inteiro | 0/2 | 31 |
| `titulo` | texto | 0/2 | Arquiteto |


## Orgaos

### `bronze.orgaos`

`GET /orgaos` · lista · semanal · paginado · chave: `id`

**Destino na Silver:** `silver.orgaos`
**Observação:** Sem janela de datas (M7). Com dataInicio/dataFim a API devolve só os órgãos criados no período e ficavam de fora Plenário, Mesa e comissões permanentes; sem filtro vêm ~1.700.

Amostra: 5 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 539056 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `sigla` | texto | 0/5 | TESTECOM |
| `nome` | texto | 0/5 | TESTE PARA GERAÇÃO DO ESPELHO DA COMISSÃ… |
| `apelido` | texto | 0/5 | TESTE COMISSÃO |
| `codTipoOrgao` | inteiro | 0/5 | 3 |
| `tipoOrgao` | texto | 0/5 | Comissão Especial |
| `nomePublicacao` | texto | 0/5 | COMISSÃO ESPECIAL - TESTE COMISSÃO |
| `nomeResumido` | texto | 3/5 | Perda de Nacionalidade |

### `bronze.orgaos_detalhe`

`GET /orgaos/{id}` · detalhe · semanal · chave: `id`

**Destino na Silver:** `silver.orgaos`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/1 | 539056 |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `sigla` | texto | 0/1 | TESTECOM |
| `nome` | texto | 0/1 | TESTE PARA GERAÇÃO DO ESPELHO DA COMISSÃ… |
| `apelido` | texto | 0/1 | TESTE COMISSÃO |
| `codTipoOrgao` | inteiro | 0/1 | 3 |
| `tipoOrgao` | texto | 0/1 | Comissão Especial |
| `nomePublicacao` | texto | 0/1 | COMISSÃO ESPECIAL - TESTE COMISSÃO |
| `nomeResumido` | nulo | 1/1 |  |
| `dataInicio` | texto | 0/1 | 2024-02-27T00:00 |
| `dataInstalacao` | texto | 0/1 | 2025-02-22T00:00 |
| `dataFim` | nulo | 1/1 |  |
| `dataFimOriginal` | nulo | 1/1 |  |
| `casa` | nulo | 1/1 |  |
| `sala` | nulo | 1/1 |  |
| `urlWebsite` | nulo | 1/1 |  |

### `bronze.orgaos_eventos`

`GET /orgaos/{id}/eventos` · subrecurso · diária · paginado · chave: `{id_pai}, id`

**Destino na Silver:** `silver.eventos_orgaos (conformada)`

Amostra: 4 registro(s) na resposta de 2026-11-22 (4 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/4 | 83088 |
| `uri` | texto | 0/4 | https://dadosabertos.camara.leg.br/api/v… |
| `dataHoraInicio` | texto | 0/4 | 2026-11-18T10:58 |
| `dataHoraFim` | texto | 0/4 | 2026-11-18T11:48 |
| `situacao` | texto | 0/4 | Encerrada |
| `descricaoTipo` | texto | 0/4 | Sessão Não Deliberativa Solene |
| `descricao` | texto | 0/4 | Homenagem aos 80 anos de Relações Diplom… |
| `localExterno` | nulo | 4/4 |  |
| `orgaos` | lista | 0/4 |  |
| `orgaos[].id` | inteiro | 0/4 | 180 |
| `orgaos[].uri` | texto | 0/4 | https://dadosabertos.camara.leg.br/api/v… |
| `orgaos[].sigla` | texto | 0/4 | PLEN |
| `orgaos[].nome` | texto | 0/4 | Plenário |
| `orgaos[].apelido` | texto | 0/4 | Plenário |
| `orgaos[].codTipoOrgao` | inteiro | 0/4 | 26 |
| `orgaos[].tipoOrgao` | texto | 0/4 | Plenário Virtual |
| `orgaos[].nomePublicacao` | texto | 0/4 | Plenário |
| `orgaos[].nomeResumido` | texto | 0/4 | Plenário |
| `localCamara.nome` | texto | 0/4 | Plenário da Câmara dos Deputados |
| `localCamara.predio` | nulo | 4/4 |  |
| `localCamara.sala` | nulo | 4/4 |  |
| `localCamara.andar` | nulo | 4/4 |  |
| `urlRegistro` | texto | 0/4 | https://www.youtube.com/watch?v=VNnnyn6U… |

### `bronze.orgaos_membros`

`GET /orgaos/{id}/membros` · subrecurso · semanal · paginado · chave: `{id_pai}, id, codTitulo, dataInicio`

**Destino na Silver:** `silver.orgaos_membros (conformada)`, `silver.deputados_orgaos (conformada)`

Amostra: 5 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 73701 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `nome` | texto | 0/5 | Benedita da Silva |
| `siglaPartido` | texto | 0/5 | PT |
| `uriPartido` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `siglaUf` | texto | 0/5 | RJ |
| `idLegislatura` | inteiro | 0/5 | 57 |
| `urlFoto` | texto | 0/5 | https://www.camara.leg.br/internet/deput… |
| `email` | texto | 0/5 | dep.beneditadasilva@camara.leg.br |
| `titulo` | texto | 0/5 | Titular |
| `codTitulo` | inteiro | 0/5 | 101 |
| `dataInicio` | texto | 0/5 | 2025-02-21 |
| `dataFim` | nulo | 5/5 |  |

### `bronze.orgaos_votacoes`

`GET /orgaos/{id}/votacoes` · subrecurso · diária · paginado · chave: `{id_pai}, id`

**Destino na Silver:** `silver.votacoes_proposicoes (conformada)`
**Observação:** Datas no mesmo ano e intervalo de no máximo 3 meses (HTTP 400 acima disso, testado em 22/11/2026); máximo de 100 itens por página.

Amostra: 68 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | texto | 0/5 | 2654020-4 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `data` | texto | 0/5 | 2026-11-18 |
| `dataHoraRegistro` | texto | 0/5 | 2026-11-18T14:31:54 |
| `siglaOrgao` | texto | 0/5 | CCULT |
| `uriOrgao` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `uriEvento` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `proposicaoObjeto` | texto | 1/5 | SLD 4/2026 CCULT |
| `uriProposicaoObjeto` | texto | 1/5 | https://dadosabertos.camara.leg.br/api/v… |
| `descricao` | texto | 0/5 | Aprovada. |
| `aprovacao` | inteiro | 0/5 | 1 |


## Eventos

### `bronze.eventos`

`GET /eventos` · lista · diária · paginado · chave: `id`

**Destino na Silver:** `silver.eventos`, `silver.eventos_orgaos (conformada)`
**Observação:** Sem datas a API retorna ±5 dias.

Amostra: 99 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 81022 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `dataHoraInicio` | texto | 0/5 | 2026-11-10T15:00 |
| `dataHoraFim` | texto | 0/5 | 2026-11-10T17:30 |
| `situacao` | texto | 0/5 | Encerrada (Final) |
| `descricaoTipo` | texto | 0/5 | Outro Evento |
| `descricao` | texto | 0/5 | Cerimônia de Entrega do Prêmio Paulo Gus… |
| `localExterno` | texto | 3/5 | Salão Nobre |
| `orgaos` | lista | 0/5 |  |
| `orgaos[].id` | inteiro | 0/5 | 536996 |
| `orgaos[].uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `orgaos[].sigla` | texto | 0/5 | CCULT |
| `orgaos[].nome` | texto | 0/5 | Comissão de Cultura |
| `orgaos[].apelido` | texto | 0/5 | Cultura |
| `orgaos[].codTipoOrgao` | inteiro | 0/5 | 2 |
| `orgaos[].tipoOrgao` | texto | 0/5 | Comissão Permanente |
| `orgaos[].nomePublicacao` | texto | 0/5 | Comissão de Cultura |
| `orgaos[].nomeResumido` | texto | 0/5 | Cultura |
| `localCamara.nome` | texto | 2/5 | Anexo II, Plenário 09 |
| `localCamara.predio` | nulo | 5/5 |  |
| `localCamara.sala` | nulo | 5/5 |  |
| `localCamara.andar` | nulo | 5/5 |  |
| `urlRegistro` | texto | 2/5 | https://www.youtube.com/watch?v=YERVmdii… |

### `bronze.eventos_detalhe`

`GET /eventos/{id}` · detalhe · diária · chave: `id`

**Destino na Silver:** `silver.eventos`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `uriDeputados` | nulo | 1/1 |  |
| `uriConvidados` | nulo | 1/1 |  |
| `fases` | nulo | 1/1 |  |
| `id` | inteiro | 0/1 | 83102 |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `dataHoraInicio` | texto | 0/1 | 2026-11-17T11:00 |
| `dataHoraFim` | texto | 0/1 | 2026-11-17T12:13 |
| `situacao` | texto | 0/1 | Encerrada |
| `descricaoTipo` | texto | 0/1 | Sessão Não Deliberativa Solene |
| `descricao` | texto | 0/1 | Homenagem aos 60 anos da instituição do … |
| `localExterno` | nulo | 1/1 |  |
| `orgaos` | lista | 0/1 |  |
| `orgaos[].id` | inteiro | 0/1 | 180 |
| `orgaos[].uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `orgaos[].sigla` | texto | 0/1 | PLEN |
| `orgaos[].nome` | texto | 0/1 | Plenário |
| `orgaos[].apelido` | texto | 0/1 | Plenário |
| `orgaos[].codTipoOrgao` | inteiro | 0/1 | 26 |
| `orgaos[].tipoOrgao` | texto | 0/1 | Plenário Virtual |
| `orgaos[].nomePublicacao` | texto | 0/1 | Plenário |
| `orgaos[].nomeResumido` | texto | 0/1 | Plenário |
| `requerimentos` | lista | 0/1 |  |
| `requerimentos[].titulo` | texto | 0/1 | REQ 1842/2026 |
| `requerimentos[].uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `localCamara.nome` | texto | 0/1 | Plenário da Câmara dos Deputados |
| `localCamara.predio` | nulo | 1/1 |  |
| `localCamara.sala` | nulo | 1/1 |  |
| `localCamara.andar` | nulo | 1/1 |  |
| `urlDocumentoPauta` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `urlRegistro` | texto | 0/1 | https://www.youtube.com/watch?v=kRHfNqKJ… |

### `bronze.eventos_deputados`

`GET /eventos/{id}/deputados` · subrecurso · diária · chave: `{id_pai}, id`

**Destino na Silver:** `silver.eventos_deputados (conformada)`

Amostra: 51 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 69871 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `nome` | texto | 0/5 | Bacelar |
| `siglaPartido` | texto | 0/5 | PV |
| `uriPartido` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `siglaUf` | texto | 0/5 | BA |
| `idLegislatura` | inteiro | 0/5 | 57 |
| `urlFoto` | texto | 0/5 | https://www.camara.leg.br/internet/deput… |
| `email` | texto | 0/5 | dep.bacelar@camara.leg.br |

### `bronze.eventos_orgaos`

`GET /eventos/{id}/orgaos` · subrecurso · diária · chave: `{id_pai}, id`

**Destino na Silver:** `silver.eventos_orgaos (conformada)`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/1 | 180 |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `sigla` | texto | 0/1 | PLEN |
| `nome` | texto | 0/1 | Plenário |
| `apelido` | texto | 0/1 | Plenário |
| `codTipoOrgao` | inteiro | 0/1 | 26 |
| `tipoOrgao` | texto | 0/1 | Plenário Virtual |
| `nomePublicacao` | texto | 0/1 | Plenário |
| `nomeResumido` | texto | 0/1 | Plenário |

### `bronze.eventos_pauta`

`GET /eventos/{id}/pauta` · subrecurso · diária · chave: `{id_pai}, ordem, proposicao_.id`

**Destino na Silver:** `silver.eventos_pauta`

Amostra: 35 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `ordem` | inteiro | 0/5 | 1 |
| `topico` | texto | 0/5 | Medidas Provisórias |
| `regime` | texto | 0/5 | Urgência (Art. 62, CF) |
| `codRegime` | inteiro | 0/5 | 100 |
| `titulo` | texto | 0/5 | MPV 1383/2026 |
| `proposicao_.id` | inteiro | 0/5 | 2652098 |
| `proposicao_.uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `proposicao_.siglaTipo` | texto | 0/5 | RRL |
| `proposicao_.codTipo` | inteiro | 0/5 | 667 |
| `proposicao_.numero` | inteiro | 0/5 | 1 |
| `proposicao_.ano` | inteiro | 0/5 | 0 |
| `proposicao_.ementa` | texto | 0/5 | VOTO: pela aprovação da Medida Provisóri… |
| `proposicao_.dataApresentacao` | texto | 0/5 | 2026-08-13T00:00 |
| `relator.id` | inteiro | 0/2 | 73588 |
| `relator.uri` | texto | 0/2 | https://dadosabertos.camara.leg.br/api/v… |
| `relator.nome` | texto | 0/2 | Mauro Benevides |
| `relator.siglaPartido` | texto | 1/2 | PP |
| `relator.uriPartido` | texto | 1/2 | https://dadosabertos.camara.leg.br/api/v… |
| `relator.siglaUf` | texto | 1/2 | PR |
| `relator.idLegislatura` | inteiro | 1/2 | 57 |
| `relator.urlFoto` | texto | 0/2 | https://www.camara.leg.br/internet/deput… |
| `relator.email` | texto | 0/2 | dep.maurobenevides@camara.leg.br |
| `textoParecer` | texto | 4/5 | VOTO: pela aprovação da Medida Provisóri… |
| `proposicaoRelacionada_.id` | inteiro | 0/5 | 2643429 |
| `proposicaoRelacionada_.uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `proposicaoRelacionada_.siglaTipo` | texto | 0/5 | MPV |
| `proposicaoRelacionada_.codTipo` | texto | 0/5 | 291 |
| `proposicaoRelacionada_.numero` | texto | 0/5 | 1383 |
| `proposicaoRelacionada_.ano` | texto | 0/5 | 2026 |
| `proposicaoRelacionada_.ementa` | texto | 0/5 | Abre crédito extraordinário, em favor do… |
| `proposicaoRelacionada_.dataApresentacao` | nulo | 5/5 |  |
| `uriVotacao` | nulo | 5/5 |  |
| `situacaoItem` | texto | 0/5 | Lido o Relatório pelo Relator, Deputado … |
| `relator` | nulo | 3/3 |  |

### `bronze.eventos_votacoes`

`GET /eventos/{id}/votacoes` · subrecurso · diária · chave: `{id_pai}, id`

**Destino na Silver:** `silver.votacoes_proposicoes (conformada)`

Amostra: 15 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | texto | 0/5 | 2630021-23 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `data` | texto | 0/5 | 2026-11-04 |
| `dataHoraRegistro` | texto | 0/5 | 2026-11-04T15:42:46 |
| `siglaOrgao` | texto | 0/5 | CMULHER |
| `uriOrgao` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `uriEvento` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `proposicaoObjeto` | nulo | 5/5 |  |
| `uriProposicaoObjeto` | nulo | 5/5 |  |
| `descricao` | texto | 0/5 | Aprovado o Parecer. |
| `aprovacao` | inteiro | 0/5 | 1 |


## Frentes

### `bronze.frentes`

`GET /frentes` · lista · semanal · paginado · chave: `id`

**Destino na Silver:** `silver.frentes`
**Observação:** Sem idLegislatura retorna tudo desde 2003.

Amostra: 5 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 55703 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `titulo` | texto | 0/5 | Frente Parlamentar Mista do Serviço Exte… |
| `idLegislatura` | inteiro | 0/5 | 57 |

### `bronze.frentes_detalhe`

`GET /frentes/{id}` · detalhe · semanal · chave: `id`

**Destino na Silver:** `silver.frentes`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/1 | 55703 |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `titulo` | texto | 0/1 | Frente Parlamentar Mista do Serviço Exte… |
| `idLegislatura` | inteiro | 0/1 | 57 |
| `telefone` | texto | 0/1 | 3215-5344 |
| `email` | texto | 0/1 | dep.duartejr@camara.leg.br |
| `keywords` | nulo | 1/1 |  |
| `idSituacao` | nulo | 1/1 |  |
| `situacao` | texto | 0/1 | 27/10/2025 - Recebidos REQ 4415/2025, at… |
| `urlWebsite` | nulo | 1/1 |  |
| `urlDocumento` | texto | 0/1 | https://www.camara.leg.br/internet/deput… |
| `coordenador.id` | inteiro | 0/1 | 220686 |
| `coordenador.uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `coordenador.nome` | texto | 0/1 | Duarte Jr. |
| `coordenador.siglaPartido` | texto | 0/1 | AVANTE |
| `coordenador.uriPartido` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `coordenador.siglaUf` | texto | 0/1 | MA |
| `coordenador.idLegislatura` | inteiro | 0/1 | 57 |
| `coordenador.urlFoto` | texto | 0/1 | https://www.camara.leg.br/internet/deput… |
| `coordenador.email` | texto | 0/1 | dep.duartejr@camara.leg.br |

### `bronze.frentes_membros`

`GET /frentes/{id}/membros` · subrecurso · semanal · chave: `{id_pai}, id, codTitulo`

**Destino na Silver:** `silver.frentes_membros`, `silver.deputados_frentes (conformada)`
**Observação:** Sem paginação: lista completa numa resposta (confirmado: centenas de registros, só link self).

Amostra: 197 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 220686 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `nome` | texto | 0/5 | Duarte Jr. |
| `siglaPartido` | texto | 0/5 | AVANTE |
| `uriPartido` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `siglaUf` | texto | 0/5 | MA |
| `idLegislatura` | inteiro | 0/5 | 57 |
| `urlFoto` | texto | 0/5 | https://www.camara.leg.br/internet/deput… |
| `email` | texto | 0/5 | dep.duartejr@camara.leg.br |
| `titulo` | texto | 0/5 | Coordenador |
| `codTitulo` | inteiro | 0/5 | 14 |
| `dataInicio` | nulo | 5/5 |  |
| `dataFim` | nulo | 5/5 |  |


## Grupos

### `bronze.grupos`

`GET /grupos` · lista · mensal · paginado · chave: `id`

**Destino na Silver:** `silver.grupos`

Amostra: 5 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 1 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `nome` | texto | 0/5 | Brasil/África |
| `anoCriacao` | texto | 1/5 | 2004 |
| `resolucaoTitulo` | texto | 1/5 | 21/2004 |
| `resolucaoUri` | nulo | 5/5 |  |
| `subvencionado` | texto | 0/5 | 0 |
| `grupoMisto` | texto | 0/5 | 1 |
| `ativo` | texto | 0/5 | 1 |
| `observacoes` | texto | 4/5 | Grupo criado por Publicação no Diário do… |
| `ultimoStatus.idLegislatura` | texto | 0/5 | 55 |
| `ultimoStatus.dataStatus` | texto | 0/5 | 2017-08-18T00:00:00 |
| `ultimoStatus.presidenteNome` | texto | 0/5 | TAKAYAMA |
| `ultimoStatus.presidenteUri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `ultimoStatus.oficioTitulo` | nulo | 5/5 |  |
| `ultimoStatus.oficioUri` | nulo | 5/5 |  |

### `bronze.grupos_detalhe`

`GET /grupos/{id}` · detalhe · mensal · chave: `id`

**Destino na Silver:** `silver.grupos`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/1 | 1 |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `nome` | texto | 0/1 | Brasil/África |
| `anoCriacao` | texto | 0/1 | 2004 |
| `resolucaoTitulo` | texto | 0/1 | 21/2004 |
| `resolucaoUri` | nulo | 1/1 |  |
| `subvencionado` | texto | 0/1 | 0 |
| `grupoMisto` | texto | 0/1 | 1 |
| `ativo` | texto | 0/1 | 1 |
| `observacoes` | nulo | 1/1 |  |
| `ultimoStatus` | nulo | 1/1 |  |
| `projetoTitulo` | texto | 0/1 | 42/2003 |
| `projetoUri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `ultimoStatusID.idLegislatura` | texto | 0/1 | 55 |
| `ultimoStatusID.dataStatus` | texto | 0/1 | 2017-08-18T00:00:00 |
| `ultimoStatusID.presidenteNome` | texto | 0/1 | TAKAYAMA |
| `ultimoStatusID.presidenteUri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `ultimoStatusID.oficioTitulo` | nulo | 1/1 |  |
| `ultimoStatusID.oficioUri` | nulo | 1/1 |  |
| `ultimoStatusID.documento` | texto | 0/1 | 4326/2017 |
| `ultimoStatusID.oficioAutorTipo` | texto | 0/1 | Deputado(a) |
| `ultimoStatusID.oficioAutorNome` | texto | 0/1 | TAKAYAMA |
| `ultimoStatusID.oficioAutorUri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `ultimoStatusID.oficioDataApresentacao` | texto | 0/1 | 2017-08-18T00:00:00 |
| `ultimoStatusID.oficioDataPublicacao` | texto | 0/1 | 2017-08-21T00:00:00 |

### `bronze.grupos_historico`

`GET /grupos/{id}/historico` · subrecurso · mensal · chave: `{id_pai}, idLegislatura, dataStatus, documentoSGM`

**Destino na Silver:** `silver.grupos_historico`
**Observação:** Chave confirmada na fixture (campos do ofício de criação/alteração do grupo).

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `idLegislatura` | texto | 0/1 | 55 |
| `dataStatus` | texto | 0/1 | 2017-08-18T00:00:00 |
| `documentoSGM` | texto | 0/1 | 4326/2017 |
| `oficioTitulo` | nulo | 1/1 |  |
| `oficioAutorTipo` | texto | 0/1 | Deputado(a) |
| `oficioAutor` | texto | 0/1 | TAKAYAMA |
| `oficioAutorUri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `oficioDataApresentacao` | texto | 0/1 | 2017-08-18T00:00:00 |
| `oficioDataPublicacao` | texto | 0/1 | 2017-08-21T00:00:00 |
| `presidente` | texto | 0/1 | TAKAYAMA |
| `presidenteUri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `observacao` | nulo | 1/1 |  |

### `bronze.grupos_membros`

`GET /grupos/{id}/membros` · subrecurso · mensal · chave: `{id_pai}, id`

**Destino na Silver:** `silver.grupos_membros`
**Observação:** Retorna o grupo (id, nome) com a lista membros[] dentro: 1 linha por grupo na Bronze; a Silver desmembra membros[] (confirmado na fixture).

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/1 | 2 |
| `nome` | texto | 0/1 | Brasil/África do Sul |
| `membros` | lista | 0/1 |  |
| `membros[].idLegislatura` | texto | 0/1 | 57 |
| `membros[].ordemEntrada` | nulo | 1/1 |  |
| `membros[].dataInicio` | texto | 0/1 | 2023-02-02T00:00:00 |
| `membros[].dataFim` | nulo | 1/1 |  |
| `membros[].nome` | texto | 0/1 | MARCELO CRIVELLA |
| `membros[].tipo` | texto | 0/1 | Deputado(a) |
| `membros[].uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `membros[].cargo` | texto | 0/1 | Presidente |


## Proposicoes

### `bronze.proposicoes`

`GET /proposicoes` · lista · diária · paginado · chave: `id`

**Destino na Silver:** `silver.proposicoes`
**Observação:** Passe 1: apresentadas na janela; passe 2: com tramitação na janela.

Amostra: 100 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/5 | 2648812 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `siglaTipo` | texto | 0/5 | RIC |
| `codTipo` | inteiro | 0/5 | 148 |
| `numero` | inteiro | 0/5 | 2802 |
| `ano` | inteiro | 0/5 | 2026 |
| `ementa` | texto | 0/5 | Solicita informações a Senhora Ministra … |
| `dataApresentacao` | texto | 0/5 | 2026-10-23T07:26 |

### `bronze.proposicoes_detalhe`

`GET /proposicoes/{id}` · detalhe · diária · chave: `id`

**Destino na Silver:** `silver.proposicoes`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/1 | 2653962 |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `siglaTipo` | texto | 0/1 | SOR |
| `codTipo` | inteiro | 0/1 | 611 |
| `numero` | inteiro | 0/1 | 1 |
| `ano` | inteiro | 0/1 | 2026 |
| `ementa` | texto | 0/1 | Sugestões e emendas apresentada ao PLOA … |
| `dataApresentacao` | texto | 0/1 | 2026-11-16T08:56 |
| `uriOrgaoNumerador` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `statusProposicao.dataHora` | texto | 0/1 | 2026-11-18T10:00 |
| `statusProposicao.sequencia` | inteiro | 0/1 | 5 |
| `statusProposicao.siglaOrgao` | texto | 0/1 | CDE |
| `statusProposicao.uriOrgao` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `statusProposicao.uriUltimoRelator` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `statusProposicao.regime` | texto | 0/1 | . |
| `statusProposicao.descricaoTramitacao` | texto | 0/1 | Aprovação de Proposição Interna |
| `statusProposicao.codTipoTramitacao` | texto | 0/1 | 241 |
| `statusProposicao.descricaoSituacao` | texto | 0/1 | Aguardando Providências Internas |
| `statusProposicao.codSituacao` | inteiro | 0/1 | 936 |
| `statusProposicao.despacho` | texto | 0/1 | Aprovada a SOR 1/2026 CDE. |
| `statusProposicao.url` | nulo | 1/1 |  |
| `statusProposicao.ambito` | texto | 0/1 | Regimental |
| `statusProposicao.apreciacao` | texto | 0/1 | Indefinida |
| `uriAutores` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `descricaoTipo` | texto | 0/1 | Sugestão de Emenda ao Orçamento - Comiss… |
| `ementaDetalhada` | nulo | 1/1 |  |
| `keywords` | nulo | 1/1 |  |
| `uriPropPrincipal` | nulo | 1/1 |  |
| `uriPropAnterior` | nulo | 1/1 |  |
| `uriPropPosterior` | nulo | 1/1 |  |
| `urlInteiroTeor` | texto | 0/1 | https://www.camara.leg.br/proposicoesWeb… |
| `urnFinal` | nulo | 1/1 |  |
| `texto` | nulo | 1/1 |  |
| `justificativa` | nulo | 1/1 |  |

### `bronze.proposicoes_autores`

`GET /proposicoes/{id}/autores` · subrecurso · diária · chave: `{id_pai}, nome, ordemAssinatura`

**Destino na Silver:** `silver.proposicoes_autores`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `nome` | texto | 0/1 | Comissão de Desenvolvimento Econômico |
| `codTipo` | inteiro | 0/1 | 2 |
| `tipo` | texto | 0/1 | COMISSÃO PERMANENTE |
| `ordemAssinatura` | inteiro | 0/1 | 1 |
| `proponente` | inteiro | 0/1 | 1 |

### `bronze.proposicoes_relacionadas`

`GET /proposicoes/{id}/relacionadas` · subrecurso · diária · chave: `{id_pai}, id`

**Destino na Silver:** `silver.proposicoes_relacionadas`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | inteiro | 0/1 | 2654963 |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `siglaTipo` | texto | 0/1 | REL |
| `codTipo` | texto | 0/1 | 292 |
| `numero` | texto | 0/1 | 1 |
| `ano` | texto | 0/1 | 2026 |
| `ementa` | texto | 0/1 | Dispõe sobre as Emendas da Comissão de D… |
| `dataApresentacao` | texto | 0/1 | 2026-11-17T19:12 |

### `bronze.proposicoes_temas`

`GET /proposicoes/{id}/temas` · subrecurso · diária · chave: `{id_pai}, codTema`

**Destino na Silver:** `silver.proposicoes_temas`

Amostra: 2 registro(s) na resposta de 2026-11-22 (2 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `codTema` | inteiro | 0/2 | 46 |
| `tema` | texto | 0/2 | Educação |
| `relevancia` | inteiro | 0/2 | 0 |

### `bronze.proposicoes_tramitacoes`

`GET /proposicoes/{id}/tramitacoes` · subrecurso · diária · chave: `{id_pai}, sequencia`

**Destino na Silver:** `silver.proposicoes_tramitacoes`

Amostra: 5 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `dataHora` | texto | 0/5 | 2026-11-16T08:56 |
| `sequencia` | inteiro | 0/5 | 1 |
| `siglaOrgao` | texto | 0/5 | CDE |
| `uriOrgao` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `uriUltimoRelator` | texto | 1/5 | https://dadosabertos.camara.leg.br/api/v… |
| `regime` | texto | 0/5 | . |
| `descricaoTramitacao` | texto | 0/5 | Apresentação de Proposição |
| `codTipoTramitacao` | texto | 0/5 | 100 |
| `descricaoSituacao` | texto | 0/5 | Aguardando Providências Internas |
| `codSituacao` | inteiro | 0/5 | 936 |
| `despacho` | texto | 0/5 | Apresentação da SOR n. 1/2026 (Sugestão … |
| `url` | texto | 3/5 | https://www.camara.leg.br/proposicoesWeb… |
| `ambito` | texto | 0/5 | Regimental |
| `apreciacao` | texto | 0/5 | Indefinida |

### `bronze.proposicoes_votacoes`

`GET /proposicoes/{id}/votacoes` · subrecurso · diária · chave: `{id_pai}, id`

**Destino na Silver:** `silver.votacoes_proposicoes (conformada)`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | texto | 0/1 | 2648816-2 |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `data` | texto | 0/1 | 2026-10-27 |
| `dataHoraRegistro` | texto | 0/1 | 2026-10-27T14:16:09 |
| `siglaOrgao` | texto | 0/1 | CSPCCO |
| `uriOrgao` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `uriEvento` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `proposicaoObjeto` | nulo | 1/1 |  |
| `uriProposicaoObjeto` | nulo | 1/1 |  |
| `descricao` | texto | 0/1 | Aprovado o Requerimento. |
| `aprovacao` | inteiro | 0/1 | 1 |


## Votacoes

### `bronze.votacoes`

`GET /votacoes` · lista · diária · paginado · chave: `id`

**Destino na Silver:** `silver.votacoes`, `silver.votacoes_proposicoes (conformada)`
**Observação:** Datas no mesmo ano e intervalo de no máximo 3 meses (HTTP 400 acima disso, testado em 22/11/2026); máximo de 100 itens por página.

Amostra: 100 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `id` | texto | 0/5 | 2654724-2 |
| `uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `data` | texto | 0/5 | 2026-11-18 |
| `dataHoraRegistro` | texto | 0/5 | 2026-11-19T09:37:52 |
| `siglaOrgao` | texto | 0/5 | CCOM |
| `uriOrgao` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `uriEvento` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `proposicaoObjeto` | texto | 0/5 | SLD 5/2026 CCOM |
| `uriProposicaoObjeto` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `descricao` | texto | 0/5 | Rejeitada a Sugestão de Emenda. |
| `aprovacao` | inteiro | 0/5 | 0 |

### `bronze.votacoes_detalhe`

`GET /votacoes/{id}` · detalhe · diária · chave: `id`

**Destino na Silver:** `silver.votacoes`, `silver.votacoes_proposicoes (conformada)`

Amostra: 1 registro(s) na resposta de 2026-11-22 (1 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `efeitosRegistrados` | nulo | 1/1 |  |
| `proposicoesAfetadas` | nulo | 1/1 |  |
| `id` | texto | 0/1 | 2654724-2 |
| `uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `data` | texto | 0/1 | 2026-11-18 |
| `dataHoraRegistro` | texto | 0/1 | 2026-11-19T09:37:52 |
| `siglaOrgao` | texto | 0/1 | CCOM |
| `uriOrgao` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `idOrgao` | inteiro | 0/1 | 539385 |
| `uriEvento` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `idEvento` | inteiro | 0/1 | 83354 |
| `descricao` | texto | 0/1 | Rejeitada a Sugestão de Emenda. |
| `aprovacao` | inteiro | 0/1 | 0 |
| `descUltimaAberturaVotacao` | nulo | 1/1 |  |
| `dataHoraUltimaAberturaVotacao` | nulo | 1/1 |  |
| `ultimaApresentacaoProposicao.dataHoraRegistro` | nulo | 1/1 |  |
| `ultimaApresentacaoProposicao.descricao` | texto | 0/1 | Apresentação da SLD n. 5/2026 (Sugestão … |
| `ultimaApresentacaoProposicao.uriProposicaoCitada` | nulo | 1/1 |  |
| `objetosPossiveis` | lista | 0/1 |  |
| `objetosPossiveis[].id` | inteiro | 0/1 | 2654724 |
| `objetosPossiveis[].uri` | texto | 0/1 | https://dadosabertos.camara.leg.br/api/v… |
| `objetosPossiveis[].siglaTipo` | texto | 0/1 | SLD |
| `objetosPossiveis[].codTipo` | inteiro | 0/1 | 612 |
| `objetosPossiveis[].numero` | inteiro | 0/1 | 5 |
| `objetosPossiveis[].ano` | inteiro | 0/1 | 2026 |
| `objetosPossiveis[].ementa` | texto | 0/1 | SLD n. 05 - Dep Maria Rosas - Requer a i… |
| `objetosPossiveis[].dataApresentacao` | texto | 0/1 | 2026-11-17T12:37 |

### `bronze.votacoes_orientacoes`

`GET /votacoes/{id}/orientacoes` · subrecurso · diária · chave: `{id_pai}, siglaPartidoBloco`

**Destino na Silver:** `silver.votacoes_orientacoes`

Amostra: 9 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `orientacaoVoto` | texto | 1/5 | Não |
| `codTipoLideranca` | texto | 0/5 | B |
| `siglaPartidoBloco` | texto | 0/5 | Minoria |
| `codPartidoBloco` | inteiro | 4/5 | 37901 |
| `uriPartidoBloco` | texto | 4/5 | https://dadosabertos.camara.leg.br/api/v… |

### `bronze.votacoes_votos`

`GET /votacoes/{id}/votos` · subrecurso · diária · chave: `{id_pai}, deputado_.id`

**Destino na Silver:** `silver.votos`
**Observação:** Sem paginação: lista completa numa resposta (confirmado: centenas de registros, só link self).

Amostra: 378 registro(s) na resposta de 2026-11-22 (5 na fixture).

| Campo | Tipo | Nulos na amostra | Exemplo |
|-------|------|------------------|---------|
| `tipoVoto` | texto | 0/5 | Não |
| `dataRegistroVoto` | texto | 0/5 | 2025-08-27T22:46:23 |
| `deputado_.id` | inteiro | 0/5 | 160559 |
| `deputado_.uri` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `deputado_.nome` | texto | 0/5 | Alceu Moreira |
| `deputado_.siglaPartido` | texto | 0/5 | MDB |
| `deputado_.uriPartido` | texto | 0/5 | https://dadosabertos.camara.leg.br/api/v… |
| `deputado_.siglaUf` | texto | 0/5 | RS |
| `deputado_.idLegislatura` | inteiro | 0/5 | 57 |
| `deputado_.urlFoto` | texto | 0/5 | https://www.camara.leg.br/internet/deput… |
| `deputado_.email` | texto | 0/5 | dep.alceumoreira@camara.leg.br |
