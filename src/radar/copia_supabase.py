"""Cópia de leitura da camada Gold num projeto Supabase separado (M7).

O banco de produção fica na VPS do autor, sem porta pública. Para quem avalia o projeto, este comando
copia a Gold (fatos, dimensões, pontes, chaves e os marts como tabelas) para um Supabase na nuvem e cria
um usuário somente leitura. É repetível: cada execução recria o schema `gold` da cópia numa transação
(se algo falhar, a cópia anterior continua lá).

Fica de fora só `proposicao_embeddings` (vetores de 1.536 dimensões, ~160 MB com o índice): o tema, o
resumo e a relevância que eles produzem já estão em `fato_proposicao`, e o plano gratuito tem 500 MB.
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from datetime import datetime

import psycopg
from psycopg import sql

from radar.config import get_settings

log = logging.getLogger("radar.copia")

SCHEMA = "gold"
USUARIO_LEITURA = "avaliador_radar"
EXCLUIR = {"proposicao_embeddings"}
BLOCO = 1 << 20  # 1 MiB por escrita no COPY


@dataclass
class Tabela:
    nome: str
    mart: bool
    colunas: list[tuple[str, str, bool]]  # (nome, tipo, not null)
    restricoes: list[tuple[str, str, str]] = field(
        default_factory=list
    )  # (nome, tipo p/u/f, definição)
    comentario: str | None = None


def dsn(url: str) -> str:
    """URL do SQLAlchemy (`postgresql+psycopg://`) ou do Supabase → DSN do psycopg."""
    return url.replace("postgresql+psycopg://", "postgresql://", 1).replace(
        "postgres://", "postgresql://", 1
    )


def ddl_tabela(t: Tabela) -> sql.Composed:
    cols = sql.SQL(", ").join(
        sql.SQL("{} {}{}").format(
            sql.Identifier(n), sql.SQL(tipo), sql.SQL(" NOT NULL" if nn else "")
        )
        for n, tipo, nn in t.colunas
    )
    return sql.SQL("CREATE TABLE {}.{} ({})").format(
        sql.Identifier(SCHEMA), sql.Identifier(t.nome), cols
    )


def restricoes_copiaveis(t: Tabela, copiadas: set[str]) -> list[tuple[str, str, str]]:
    """PK e únicas sempre; FK só se aponta para uma tabela também copiada."""
    saida = []
    for nome, tipo, definicao in t.restricoes:
        if tipo == "f":
            alvo = definicao.split("REFERENCES", 1)[1].strip().split("(", 1)[0].strip()
            if alvo.split(".")[-1] not in copiadas:
                continue
        saida.append((nome, tipo, definicao))
    return saida


def _ler_catalogo(origem: psycopg.Connection) -> list[Tabela]:
    with origem.cursor() as cur:
        cur.execute(
            """SELECT c.oid, c.relname, c.relkind = 'm', obj_description(c.oid)
               FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
               WHERE n.nspname = %s AND c.relkind IN ('r', 'm') ORDER BY c.relkind, c.relname""",
            (SCHEMA,),
        )
        rels = [r for r in cur.fetchall() if r[1] not in EXCLUIR]
        tabelas = []
        for oid, nome, mart, comentario in rels:
            cur.execute(
                """SELECT a.attname, format_type(a.atttypid, a.atttypmod), a.attnotnull
                   FROM pg_attribute a WHERE a.attrelid = %s AND a.attnum > 0 AND NOT a.attisdropped
                   ORDER BY a.attnum""",
                (oid,),
            )
            # vetores (pgvector) ficam de fora: não servem para consulta e pesam no plano gratuito
            colunas = [(n, t, nn) for n, t, nn in cur.fetchall() if "vector" not in t]
            cur.execute(
                """SELECT conname, contype, pg_get_constraintdef(oid) FROM pg_constraint
                   WHERE conrelid = %s AND contype IN ('p', 'u', 'f') ORDER BY contype DESC, conname""",
                (oid,),
            )
            tabelas.append(Tabela(nome, mart, colunas, cur.fetchall(), comentario))
    return tabelas


def _copiar_dados(origem: psycopg.Connection, destino: psycopg.Connection, t: Tabela) -> None:
    cols = sql.SQL(", ").join(sql.Identifier(n) for n, _, _ in t.colunas)
    alvo = sql.SQL("{}.{}").format(sql.Identifier(SCHEMA), sql.Identifier(t.nome))
    with (
        origem.cursor().copy(
            sql.SQL("COPY (SELECT {} FROM {}) TO STDOUT").format(cols, alvo)
        ) as saida,
        destino.cursor().copy(sql.SQL("COPY {} ({}) FROM STDIN").format(alvo, cols)) as entrada,
    ):
        for bloco in saida:
            entrada.write(bloco)


def _tamanho_estimado_mb(origem: psycopg.Connection, tabelas: list[Tabela]) -> float:
    with origem.cursor() as cur:
        cur.execute(
            "SELECT coalesce(sum(pg_table_size(c.oid)), 0) / 1048576.0 FROM pg_class c "
            "JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = %s AND c.relname = ANY(%s)",
            (SCHEMA, [t.nome for t in tabelas]),
        )
        return float(cur.fetchone()[0])


def copiar(dry_run: bool = False) -> dict:
    """Recria a cópia de leitura da Gold no Supabase. Devolve tabelas, linhas e duração."""
    s = get_settings()
    t0 = time.monotonic()
    with psycopg.connect(dsn(s.exigir("database_url"))) as origem:
        origem.read_only = True
        tabelas = _ler_catalogo(origem)
        estimado = _tamanho_estimado_mb(origem, tabelas)
        log.info("cópia: %d tabelas (%d marts), ~%.0f MB de dados", len(tabelas),
                 sum(t.mart for t in tabelas), estimado)  # fmt: skip
        if estimado > s.supabase_copia_limite_mb:
            raise RuntimeError(f"cópia estimada em {estimado:.0f} MB passa do limite de "
                               f"{s.supabase_copia_limite_mb} MB (SUPABASE_COPIA_LIMITE_MB)")  # fmt: skip
        if dry_run:
            return {"tabelas": len(tabelas), "estimado_mb": round(estimado), "dry_run": True}
        url_destino = s.exigir("supabase_copia_url")
        senha_leitura = s.exigir("supabase_copia_senha_leitura")
        with origem.cursor() as cur:
            cur.execute("SELECT data_ref, data_inicio FROM gold.vw_data_referencia")
            data_ref, data_inicio = cur.fetchone()
        copiadas = {t.nome for t in tabelas}
        linhas: dict[str, int] = {}
        with (
            psycopg.connect(dsn(url_destino), prepare_threshold=None) as destino,
            destino.transaction(),
        ):
            destino.execute(
                sql.SQL("DROP SCHEMA IF EXISTS {} CASCADE").format(sql.Identifier(SCHEMA))
            )
            destino.execute(sql.SQL("CREATE SCHEMA {}").format(sql.Identifier(SCHEMA)))
            for t in tabelas:
                destino.execute(ddl_tabela(t))
                _copiar_dados(origem, destino, t)
                linhas[t.nome] = destino.execute(
                    sql.SQL("SELECT count(*) FROM {}.{}").format(
                        sql.Identifier(SCHEMA), sql.Identifier(t.nome)
                    )
                ).fetchone()[0]
                log.info("cópia: %s %d linhas", t.nome, linhas[t.nome])
            # chaves depois dos dados (mais rápido e independente da ordem da carga)
            for tipo in ("p", "u", "f"):
                for t in tabelas:
                    for nome, tp, definicao in restricoes_copiaveis(t, copiadas):
                        if tp == tipo:
                            destino.execute(sql.SQL("ALTER TABLE {}.{} ADD CONSTRAINT {} {}").format(
                                sql.Identifier(SCHEMA), sql.Identifier(t.nome), sql.Identifier(nome),
                                sql.SQL(definicao)))  # fmt: skip
            for t in tabelas:
                texto = t.comentario or ("Mart (cópia em tabela)" if t.mart else None)
                if texto:
                    destino.execute(sql.SQL("COMMENT ON TABLE {}.{} IS {}").format(
                        sql.Identifier(SCHEMA), sql.Identifier(t.nome), sql.Literal(texto)))  # fmt: skip
            destino.execute(sql.SQL(
                "CREATE TABLE {}._sobre AS SELECT {}::timestamptz AS copiado_em, {}::date AS data_referencia, "
                "{}::date AS janela_inicio, {}::text AS origem").format(
                sql.Identifier(SCHEMA), sql.Literal(datetime.now().astimezone()), sql.Literal(data_ref),
                sql.Literal(data_inicio),
                sql.Literal("Radar Legislativo — cópia de leitura da camada Gold (produção na VPS do autor)")))  # fmt: skip
            _usuario_leitura(destino, senha_leitura)
    duracao = round(time.monotonic() - t0, 1)
    log.info(
        "cópia concluída: %d tabelas, %d linhas, %.1f s", len(linhas), sum(linhas.values()), duracao
    )
    return {"tabelas": len(linhas), "linhas": sum(linhas.values()), "duracao_s": duracao,
            "por_tabela": linhas, "data_referencia": str(data_ref)}  # fmt: skip


def _usuario_leitura(destino: psycopg.Connection, senha: str) -> None:
    """Cria (ou atualiza a senha de) um usuário que só consulta o schema da cópia."""
    u = sql.Identifier(USUARIO_LEITURA)
    existe = destino.execute(
        "SELECT 1 FROM pg_roles WHERE rolname = %s", (USUARIO_LEITURA,)
    ).fetchone()
    acao = "ALTER" if existe else "CREATE"
    destino.execute(sql.SQL(acao + " ROLE {} WITH LOGIN PASSWORD {}").format(u, sql.Literal(senha)))
    # defesa em profundidade: sessão sempre só leitura e consultas limitadas a 60 s (plano gratuito)
    destino.execute(sql.SQL("ALTER ROLE {} SET default_transaction_read_only = on").format(u))
    destino.execute(sql.SQL("ALTER ROLE {} SET statement_timeout = '60s'").format(u))
    s = sql.Identifier(SCHEMA)
    destino.execute(sql.SQL("GRANT USAGE ON SCHEMA {} TO {}").format(s, u))
    destino.execute(sql.SQL("GRANT SELECT ON ALL TABLES IN SCHEMA {} TO {}").format(s, u))
    destino.execute(sql.SQL("REVOKE CREATE ON SCHEMA public FROM {}").format(u))
