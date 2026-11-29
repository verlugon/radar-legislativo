-- =====================================================================
-- gold/006_chaves.sql — chaves estrangeiras do modelo estrela (M7). Idempotente.
-- Só cria a FK se ela ainda não existir. As cargas (020/030) deixam de fora os
-- registros sem par, que aparecem na verificação de integridade do builder,
-- em vez de quebrar a carga diária.
-- Relações sem FK (dimensões incompletas ou referências fora da janela de carga)
-- estão documentadas no modelo de dados.
-- =====================================================================

CREATE OR REPLACE FUNCTION gold._criar_fk(tabela TEXT, nome TEXT, definicao TEXT) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = nome AND connamespace = 'gold'::regnamespace) THEN
        EXECUTE format('ALTER TABLE gold.%I ADD CONSTRAINT %I %s', tabela, nome, definicao);
    END IF;
END $$;

-- fatos → dimensões
SELECT gold._criar_fk('fato_proposicao', 'fk_fprop_tipo',
       'FOREIGN KEY (sigla_tipo) REFERENCES gold.dim_tipo_proposicao (sigla_tipo)');
SELECT gold._criar_fk('fato_proposicao', 'fk_fprop_tema',
       'FOREIGN KEY (tema_ia) REFERENCES gold.dim_tema (nome) ON UPDATE CASCADE');
SELECT gold._criar_fk('fato_despesa', 'fk_fdesp_deputado',
       'FOREIGN KEY (sk_deputado) REFERENCES gold.dim_deputado (sk_deputado)');

-- fatos → fatos (cabeçalho/detalhe)
SELECT gold._criar_fk('fato_voto', 'fk_fvoto_votacao',
       'FOREIGN KEY (id_votacao) REFERENCES gold.fato_votacao (id_votacao)');
SELECT gold._criar_fk('fato_orientacao', 'fk_forient_votacao',
       'FOREIGN KEY (id_votacao) REFERENCES gold.fato_votacao (id_votacao)');
SELECT gold._criar_fk('fato_pauta_item', 'fk_fpauta_evento',
       'FOREIGN KEY (id_evento) REFERENCES gold.fato_evento (id_evento)');
SELECT gold._criar_fk('fato_presenca_evento', 'fk_fpres_evento',
       'FOREIGN KEY (id_evento) REFERENCES gold.fato_evento (id_evento)');

-- pontes → dimensões
SELECT gold._criar_fk('ponte_bloco_partido', 'fk_pbloco_bloco',
       'FOREIGN KEY (id_bloco) REFERENCES gold.dim_bloco (id_bloco)');
SELECT gold._criar_fk('ponte_bloco_partido', 'fk_pbloco_partido',
       'FOREIGN KEY (id_partido) REFERENCES gold.dim_partido (id_partido)');

-- órgãos e frentes (M7, passo 2): dim_orgao com a lista completa da API (+ "não cadastrado na API")
-- e dim_frente com as frentes de legislaturas anteriores
SELECT gold._criar_fk('fato_tramitacao', 'fk_ftram_orgao',
       'FOREIGN KEY (id_orgao) REFERENCES gold.dim_orgao (id_orgao)');
SELECT gold._criar_fk('fato_votacao', 'fk_fvotacao_orgao',
       'FOREIGN KEY (id_orgao) REFERENCES gold.dim_orgao (id_orgao)');
SELECT gold._criar_fk('fato_evento', 'fk_fevento_orgao',
       'FOREIGN KEY (id_orgao_principal) REFERENCES gold.dim_orgao (id_orgao)');
SELECT gold._criar_fk('ponte_orgao_membro', 'fk_porgao_orgao',
       'FOREIGN KEY (id_orgao) REFERENCES gold.dim_orgao (id_orgao)');
SELECT gold._criar_fk('ponte_frente_membro', 'fk_pfrente_frente',
       'FOREIGN KEY (id_frente) REFERENCES gold.dim_frente (id_frente)');

-- votação → evento e proposição-objeto (M7, passo 3): com os órfãos buscados (eventos desde 2003 e
-- proposições citadas fora da janela), a carga deixa nula a referência ainda não carregada
SELECT gold._criar_fk('fato_votacao', 'fk_fvotacao_evento',
       'FOREIGN KEY (id_evento) REFERENCES gold.fato_evento (id_evento)');
SELECT gold._criar_fk('fato_votacao', 'fk_fvotacao_proposicao',
       'FOREIGN KEY (id_proposicao_objeto) REFERENCES gold.fato_proposicao (id_proposicao)');
