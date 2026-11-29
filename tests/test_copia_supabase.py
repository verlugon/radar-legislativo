"""Cópia de leitura da Gold no Supabase (M7): DDL, chaves copiáveis e conexão."""

from radar.copia_supabase import Tabela, ddl_tabela, dsn, restricoes_copiaveis


def test_dsn_aceita_url_do_sqlalchemy_e_do_supabase():
    assert dsn("postgresql+psycopg://u:s@h:5433/db") == "postgresql://u:s@h:5433/db"
    assert dsn("postgres://u:s@h:5432/postgres") == "postgresql://u:s@h:5432/postgres"
    assert dsn("postgresql://u:s@h:5432/postgres") == "postgresql://u:s@h:5432/postgres"


def test_ddl_usa_schema_gold_tipos_e_not_null():
    t = Tabela(
        "fato_voto",
        False,
        [("id_votacao", "character varying(40)", True), ("tipo_voto", "text", False)],
    )
    texto = ddl_tabela(t).as_string(None)
    assert (
        texto
        == 'CREATE TABLE "gold"."fato_voto" ("id_votacao" character varying(40) NOT NULL, "tipo_voto" text)'
    )


def test_fk_para_tabela_nao_copiada_fica_de_fora():
    t = Tabela("x", False, [], [
        ("x_pkey", "p", "PRIMARY KEY (id)"),
        ("fk_ok", "f", "FOREIGN KEY (a) REFERENCES gold.dim_tempo(data)"),
        ("fk_fora", "f", "FOREIGN KEY (b) REFERENCES gold.proposicao_embeddings(id_proposicao)"),
    ])  # fmt: skip
    nomes = [n for n, _, _ in restricoes_copiaveis(t, {"x", "dim_tempo"})]
    assert nomes == ["x_pkey", "fk_ok"]
