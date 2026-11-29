"""Registros órfãos (SPEC V3 9.5): IDs citados na Silver que não têm cadastro.

- deputados citados em votos, autorias e presenças sem `silver.deputados`;
- proposições citadas em pautas, tramitações e votações sem `silver.proposicoes` (M7: em geral
  proposições antigas, fora da janela de carga);
- eventos citados por votações sem `silver.eventos` (votações desde 2003; agenda só desde a 1ª carga).

Na execução seguinte, os endpoints com `ids.incluir_orfaos` (detalhes) buscam esses IDs à força, para
que a Gold consiga ligar o voto/autoria/pauta à dimensão ou ao fato de origem.
"""

from __future__ import annotations

import logging

from sqlalchemy import Engine, text

log = logging.getLogger("radar.extract.orfaos")

# (tabela Silver, coluna) que referenciam deputados
REFERENCIAS = [
    ("votos", "id_deputado"),
    ("proposicoes_autores", "id_deputado"),
    ("eventos_deputados", "id_deputado"),
]
# origem → (tabela de cadastro na Silver, coluna de id, referências (tabela, coluna[, filtro SQL]))
# Votações: só os papéis fortes; "possivel" (proposições talvez relacionadas, ~18 mil) fica de fora.
ORIGENS: dict[str, tuple[str, str, list[tuple[str, ...]]]] = {
    "deputados": ("deputados", "id_deputado", REFERENCIAS),
    "proposicoes": ("proposicoes", "id_proposicao", [
        ("eventos_pauta", "id_proposicao"),
        ("proposicoes_tramitacoes", "id_proposicao"),
        ("votacoes_proposicoes", "id_proposicao", "papel IN ('objeto', 'afetada')"),
    ]),
    "eventos": ("eventos", "id_evento", [("votacoes", "id_evento")]),
}  # fmt: skip
LIMITE = 2000  # teto por execução e por origem; o restante fica para a próxima


def orfaos_por_origem(engine: Engine, limite: int = LIMITE) -> dict[str, list[str]]:
    """{origem: IDs órfãos}, só as origens que têm órfãos."""
    saida = {}
    for origem in ORIGENS:
        ids = orfaos(engine, origem, limite)
        if ids:
            saida[origem] = ids
    return saida


def deputados_orfaos(engine: Engine, limite: int = LIMITE) -> list[str]:
    return orfaos(engine, "deputados", limite)


def orfaos(engine: Engine, origem: str, limite: int = LIMITE) -> list[str]:
    """IDs (texto) referenciados na Silver e ausentes do cadastro da origem, mais recentes primeiro."""
    tabela, coluna, referencias = ORIGENS[origem]
    with engine.connect() as conn:
        if conn.execute(text(f"SELECT to_regclass('silver.{tabela}')")).scalar() is None:
            return []
        existentes = [
            (t, c, *filtro)
            for t, c, *filtro in referencias
            if conn.execute(text(f"SELECT to_regclass('silver.{t}')")).scalar() is not None
        ]
        if not existentes:
            return []
        uniao = " UNION ".join(
            f"SELECT {c} AS id FROM silver.{t} WHERE {c} IS NOT NULL AND {c} > 0"
            + "".join(f" AND {f}" for f in filtro)
            for t, c, *filtro in existentes
        )
        sql = (
            f"SELECT DISTINCT r.id FROM ({uniao}) r "
            f"WHERE NOT EXISTS (SELECT 1 FROM silver.{tabela} d WHERE d.{coluna} = r.id) "
            "ORDER BY r.id DESC LIMIT :limite"
        )
        ids = [str(i) for i in conn.execute(text(sql), {"limite": limite}).scalars()]
    if ids:
        log.info("%d órfão(s) de %s na Silver serão buscados nesta execução", len(ids), origem)
    return ids
