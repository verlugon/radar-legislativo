"""Build dos dashboards (SPEC V3 12.1): marts → `data/*.json` → páginas Jinja2 → `site/`.

O site é estático: as páginas buscam os JSON com `fetch` e desenham com ECharts no navegador.
Para testar localmente, sirva a pasta por HTTP (`python -m http.server -d site`), porque o
navegador bloqueia `fetch` em `file://`.
"""

from __future__ import annotations

import hashlib
import json
import logging
import os
import re
import shutil
import time
from datetime import UTC, date, datetime
from decimal import Decimal
from pathlib import Path
from typing import Any

import yaml
from jinja2 import Environment, FileSystemLoader, select_autoescape
from markupsafe import Markup, escape
from sqlalchemy import Engine, text

from radar import __version__
from radar.config import RAIZ_PROJETO
from radar.dashboard import queries

log = logging.getLogger("radar.dashboard")

AQUI = Path(__file__).parent
TEMPLATES = AQUI / "templates"
STATIC = AQUI / "static"
CONFIG = RAIZ_PROJETO / "config" / "dashboard.yaml"
GLOSSARIO = RAIZ_PROJETO / "config" / "glossario.yaml"
ECHARTS = {
    "src": "https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.min.js",
    "integrity": "sha384-Mx5lkUEQPM1pOJCwFtUICyX45KNojXbkWdYhkKUKsbv391mavbfoAmONbzkgYPzR",
}


def carregar_config() -> dict:
    return yaml.safe_load(CONFIG.read_text(encoding="utf-8"))


def carregar_glossario() -> dict:
    """Termos do glossário; valida que todo `veja` aponta para um termo existente."""
    g = yaml.safe_load(GLOSSARIO.read_text(encoding="utf-8"))
    ids = {t["id"]: t["termo"] for s in g["secoes"] for t in s["termos"]}
    quebrados = [
        t["veja"]
        for s in g["secoes"]
        for t in s["termos"]
        if t.get("veja") and t["veja"] not in ids
    ]
    if quebrados:
        raise ValueError(f"glossário: 'veja' sem termo correspondente: {quebrados}")
    return {"glossario": g, "termos_por_id": ids}


# ------------------------------------------------------------------ JSON
def _valor(v: Any) -> Any:
    """Números como número, datas ISO, `null` para ausente (SPEC 12.1)."""
    if isinstance(v, Decimal):
        return int(v) if v == v.to_integral_value() and abs(v) < 2**53 else float(v)
    if isinstance(v, datetime):
        return v.astimezone(UTC).isoformat() if v.tzinfo else v.isoformat()
    if isinstance(v, date):
        return v.isoformat()
    if isinstance(v, (list, tuple)):
        return [_valor(x) for x in v]
    if isinstance(v, dict):
        return {k: _valor(x) for k, x in v.items()}
    return v


def _linhas(conn, sql: str) -> list[dict]:
    return [{k: _valor(v) for k, v in r.items()} for r in conn.execute(text(sql)).mappings()]


CORTADOS: list[str] = []  # datasets cortados no último build (aparecem no resumo)


def _corpo(meta: dict, dados: Any) -> str:
    return json.dumps({"meta": meta, "dados": dados}, ensure_ascii=False, separators=(",", ":"))


def _fatiar(dados: Any, partes: int) -> list:
    """Divide lista (por linhas) ou dicionário (por chaves) em `partes` pedaços em ordem."""
    itens = list(dados.items()) if isinstance(dados, dict) else list(dados)
    tam = -(-len(itens) // partes)
    pedacos = [itens[i : i + tam] for i in range(0, len(itens), tam)]
    return [dict(p) for p in pedacos] if isinstance(dados, dict) else pedacos


def gravar_json(
    caminho: Path, nome: str, dados: Any, limite: int, extra: dict | None = None
) -> int:
    """Grava `{"meta": {...}, "dados": ...}` respeitando o limite por arquivo (RNF04: JSON ≤ 1 MB).

    Acima do limite: 1) lista de objetos vira formato colunar (nomes dos campos uma vez só em
    meta.colunas); 2) se ainda passar, o dataset é dividido em partes (`<nome>.json`, `<nome>_p2.json`…),
    cada uma abaixo do limite; o principal lista as partes em meta.partes e o data.js junta tudo.
    Nada é cortado. Devolve o total de bytes gravados.
    """
    meta = {"dataset": nome, "gerado_em": datetime.now(UTC).isoformat(), **(extra or {})}
    for antigo in caminho.parent.glob(f"{caminho.stem}_p*.json"):  # partes de um build anterior
        antigo.unlink()
    corpo = _corpo(meta, dados)
    if (
        len(corpo.encode()) > limite
        and isinstance(dados, list)
        and dados
        and all(isinstance(r, dict) for r in dados)
    ):
        colunas = list(dados[0].keys())
        meta["colunas"] = colunas
        dados = [[r.get(c) for c in colunas] for r in dados]
        corpo = _corpo(meta, dados)
    if len(corpo.encode()) <= limite or not isinstance(dados, (list, dict)) or len(dados) < 2:
        caminho.write_text(corpo, encoding="utf-8")
        return len(corpo.encode())
    partes = max(2, -(-len(corpo.encode()) // int(limite * 0.9)))
    while True:
        pedacos = _fatiar(dados, partes)
        nomes = [caminho.name] + [f"{caminho.stem}_p{i}.json" for i in range(2, len(pedacos) + 1)]
        corpos = [
            _corpo({**meta, "partes": nomes, "parte": i + 1}, p) for i, p in enumerate(pedacos)
        ]
        if all(len(c.encode()) <= limite for c in corpos) or partes >= len(dados):
            break
        partes += 1
    for n, c in zip(nomes, corpos, strict=True):
        (caminho.parent / n).write_text(c, encoding="utf-8")
    log.info("%s: %d partes de até %d bytes (RNF04)", nome, len(nomes), limite)
    return sum(len(c.encode()) for c in corpos)


def exportar_dados(engine: Engine, data_dir: Path, limite: int) -> dict[str, int]:
    data_dir.mkdir(parents=True, exist_ok=True)
    tamanhos: dict[str, int] = {}
    with engine.connect() as conn:
        for nome, sql in queries.DATASETS.items():
            tamanhos[nome] = gravar_json(
                data_dir / f"{nome}.json", nome, _linhas(conn, sql), limite
            )
        similares: dict[str, list] = {}
        for r in _linhas(conn, queries.SIMILARES):
            similares.setdefault(str(r.pop("id_proposicao")), []).append(r)
        tamanhos["similares"] = gravar_json(
            data_dir / "similares.json", "similares", similares, limite
        )
        tamanhos["meta"] = gravar_json(data_dir / "meta.json", "meta", montar_meta(conn), limite)
    return tamanhos


def montar_meta(conn) -> dict:
    ultima = conn.execute(text(queries.ULTIMA_EXECUCAO)).mappings().first()
    periodo = conn.execute(text(queries.PERIODO)).mappings().one()
    cob = conn.execute(text(queries.COBERTURA)).mappings().one()
    aval = conn.execute(text(queries.AVALIACAO)).mappings().first()
    custo = conn.execute(text(queries.CUSTO_IA)).mappings().one()
    return _valor({
        "atualizado_em": ultima["finalizado_em"] if ultima else None,
        "execucao": {"id": ultima["id_execucao"], "modo": ultima["modo"], "status": ultima["status"]} if ultima else None,
        "periodo": {"inicio": periodo["inicio"], "fim": periodo["data_ref"]},
        "versao": __version__,
        "cobertura": f"{cob['ok']}/{cob['total']}",
        "temas": [dict(r) for r in conn.execute(text(queries.TEMAS)).mappings()],
        "ia": {
            "acuracia": aval["acuracia"], "acuracia_sem_vazamento": float(aval["acuracia_sem_vazamento"] or 0),
            "cobertura": aval["cobertura"], "limiar": aval["limiar"], "avaliadas": aval["avaliadas"],
            "avaliado_em": aval["criado_em"], "custo_total_usd": custo["total"],
        } if aval else {"custo_total_usd": custo["total"]},
    })  # fmt: skip


# ------------------------------------------------------------------ estáticos e páginas
CSS_PACOTE = ("css/tokens.css", "css/layout.css", "css/components.css", "css/plenario.css")
_IMPORT_JS = re.compile(r"""(['"])(\.{1,2}/[^'"]+\.js)\1""")


def copiar_static(out_dir: Path) -> dict[str, str]:
    """Copia `static/` acrescentando hash de conteúdo aos CSS/JS (cache busting). Devolve o mapa.

    Nos módulos ES o hash é calculado DEPOIS de os imports apontarem para os nomes com hash das dependências:
    se `ui.js` muda, mudam também os nomes de `app.js` e das páginas que o importam. Antes o hash vinha do
    arquivo original, e uma página com o mesmo nome em cache seguia pedindo o `ui.js` antigo."""
    destino = out_dir / "static"
    if destino.exists():
        shutil.rmtree(destino)
    mapa: dict[str, str] = {}
    fontes_js: dict[str, str] = {}
    for origem in sorted(STATIC.rglob("*")):
        if origem.is_dir():
            continue
        rel = origem.relative_to(STATIC).as_posix()
        if origem.suffix == ".js":
            fontes_js[rel] = origem.read_text(encoding="utf-8")
            continue
        nome = rel
        if origem.suffix == ".css":
            h = hashlib.sha256(origem.read_bytes()).hexdigest()[:10]
            nome = f"{rel[: -len(origem.suffix)]}.{h}{origem.suffix}"
        alvo = destino / nome
        alvo.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(origem, alvo)
        mapa[rel] = f"static/{nome}"

    # Um CSS só para as páginas (06/12/2026): eram 4 <link> bloqueando a primeira pintura (~450 ms no celular,
    # segundo o PageSpeed). A ordem é a da cascata; os url() relativos continuam valendo (mesma pasta css/).
    partes = [
        (STATIC / rel).read_text(encoding="utf-8") for rel in CSS_PACOTE if (STATIC / rel).exists()
    ]
    if partes:
        pacote = "\n".join(partes)
        nome = f"css/site.{hashlib.sha256(pacote.encode('utf-8')).hexdigest()[:10]}.css"
        (destino / nome).parent.mkdir(parents=True, exist_ok=True)
        (destino / nome).write_text(pacote, encoding="utf-8")
        mapa["css/site.css"] = f"static/{nome}"

    finais: dict[
        str, tuple[str, str]
    ] = {}  # rel -> (nome com hash, conteúdo com imports reescritos)

    def resolver(rel: str, pilha: tuple[str, ...] = ()) -> tuple[str, str]:
        if rel in finais:
            return finais[rel]
        if rel in pilha:
            raise ValueError(f"import circular entre módulos: {' -> '.join((*pilha, rel))}")
        base = Path(rel).parent

        def trocar(m: re.Match) -> str:
            alvo_rel = (base / m.group(2)).as_posix()
            alvo_rel = Path(os.path.normpath(alvo_rel)).as_posix()
            if alvo_rel not in fontes_js:
                return m.group(0)
            nome_dep = Path(resolver(alvo_rel, (*pilha, rel))[0]).name
            return f"{m.group(1)}{Path(m.group(2)).parent.as_posix()}/{nome_dep}{m.group(1)}"

        conteudo = _IMPORT_JS.sub(trocar, fontes_js[rel])
        h = hashlib.sha256(conteudo.encode("utf-8")).hexdigest()[:10]
        finais[rel] = (f"{rel[:-3]}.{h}.js", conteudo)
        return finais[rel]

    for rel in fontes_js:
        nome, conteudo = resolver(rel)
        alvo = destino / nome
        alvo.parent.mkdir(parents=True, exist_ok=True)
        alvo.write_text(conteudo, encoding="utf-8")
        mapa[rel] = f"static/{nome}"
    return mapa


def _ler_dataset(caminho: Path) -> list[dict]:
    """Linhas de um `data/*.json` já gravado (formato normal ou colunar; sem partes)."""
    if not caminho.exists():
        return []
    doc = json.loads(caminho.read_text(encoding="utf-8"))
    dados, colunas = doc.get("dados") or [], doc.get("meta", {}).get("colunas")
    return [dict(zip(colunas, linha, strict=True)) for linha in dados] if colunas else list(dados)


def _num(v: int) -> str:
    return f"{v:,}".replace(",", ".")


def texto_lotes(lotes: list[dict]) -> Markup:
    """Mesmo texto de `textoLotes` (ui.js): a nota nasce no HTML e o JS só a confirma."""
    por_dia: dict[str, list[dict]] = {}
    for lote in lotes:
        por_dia.setdefault(str(lote["data"])[:10], []).append(lote)
    partes = []
    for dia, ls in por_dia.items():
        total = sum(int(x["qtd"]) for x in ls)
        quem = "; ".join(f"{escape(x['nome'])} ({escape(x['sigla_partido'])}-{escape(x['sigla_uf'])}), "
                         f"{_num(int(x['qtd']))}" for x in ls)  # fmt: skip
        sujeito = "um deputado protocolou" if len(ls) == 1 else f"{len(ls)} deputados protocolaram"
        a, m, d = dia.split("-")
        partes.append(f"Em {d}/{m}/{a}, {sujeito} {_num(total)} projetos num só dia — {quem}. "
                      "O pico é real (conferido na API da Câmara), não erro de dados.")  # fmt: skip
    return Markup(" ".join(partes))


MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]


def _brl_compacto(v: float) -> str:
    """Mesmo formato de `fmt.brl` (Intl pt-BR compacto, 1 casa): R$ 10 mi, R$ 1,2 mi, R$ 563,9 mil."""
    escalas = [(1e12, "tri"), (1e9, "bi"), (1e6, "mi"), (1e3, "mil")]
    for i, (lim, suf) in enumerate(escalas):
        if abs(v) >= lim:
            x = round(v / lim, 1)
            if abs(x) >= 1000 and i > 0:  # 999.960 → "R$ 1 mi", não "R$ 1.000 mil"
                lim, suf = escalas[i - 1]
                x = round(v / lim, 1)
            num = f"{x:.1f}".rstrip("0").rstrip(".").replace(".", ",")
            return f"R$ {num} {suf}"
    return f"R$ {round(v):d}"


def texto_mensal(ms: list[dict], hoje: datetime | None = None) -> Markup:
    """Mesmo texto de `notaMensal` (despesas.js): queda da divulgação no período eleitoral e meses recentes
    ainda incompletos. Gerado no build para a nota já nascer no card (sem deslocamento — Lighthouse/CLS)."""
    hoje = hoje or datetime.now()
    nome = lambda d: f"{MESES[int(d['mes']) - 1]}/{str(d['ano'])[2:]}"  # noqa: E731
    partes = []
    comparaveis = ms[:-1]  # o último mês (parcial) fica de fora da comparação
    maior = max([0, *[(d.get("divulgacao") or 0) for d in comparaveis]])
    baixos = [d for d in comparaveis if maior and (d.get("divulgacao") or 0) < 0.2 * maior]
    if baixos:
        i = ms.index(baixos[0])
        antes = ms[i - 1] if i > 0 else None
        valores = " / ".join(_brl_compacto(d.get("divulgacao") or 0) for d in baixos)
        parte = (f"de {nome(baixos[0])} a {nome(baixos[-1])} a divulgação da atividade parlamentar caiu para "
                 f"{valores}")  # fmt: skip
        if antes:
            parte += f" (era {_brl_compacto(antes.get('divulgacao') or 0)} em {nome(antes)})"
        parte += (": em ano eleitoral a Câmara não reembolsa divulgação nos 120 dias antes da eleição; "
                  "as passagens também caem durante a campanha")  # fmt: skip
        partes.append(parte)
    recentes = [
        d for d in ms if (hoje.year - int(d["ano"])) * 12 + (hoje.month - int(d["mes"])) <= 2
    ]
    if recentes:
        partes.append(f"{', '.join(nome(d) for d in recentes)} ainda estão incompletos: "
                      "as notas chegam com até 90 dias de atraso")  # fmt: skip
    return Markup(escape(f"{'. '.join(partes)}.")) if partes else Markup("")


def notas_estaticas(data_dir: Path) -> dict[str, Markup]:
    """Notas de divergência que não dependem de filtro: geradas no build, já no lugar (sem o
    deslocamento de layout que a inserção pelo JS depois do carregamento causava — Lighthouse/CLS)."""
    lotes = _ler_dataset(data_dir / "lotes_autoria.json")
    mensal = _ler_dataset(data_dir / "despesas_mensal.json")
    return {"lotes": texto_lotes(lotes) if lotes else Markup(""),
            "mensal": texto_mensal(mensal) if mensal else Markup("")}  # fmt: skip


def temas_do_filtro(data_dir: Path, iniciais: list[str] | None = None) -> list[dict]:
    """Temas (nome, cor) de data/meta.json: viram os chips do filtro já no HTML. Os `iniciais` vêm primeiro
    (na ordem dada), marcados com `inicial`; os demais seguem na ordem do painel."""
    caminho = data_dir / "meta.json"
    if not caminho.exists():
        return []
    temas = json.loads(caminho.read_text(encoding="utf-8"))["dados"].get("temas", [])
    iniciais = [n for n in (iniciais or []) if any(t["nome"] == n for t in temas)]
    primeiro = sorted(
        (t for t in temas if t["nome"] in iniciais), key=lambda t: iniciais.index(t["nome"])
    )
    return [{**t, "inicial": True} for t in primeiro] + [
        t for t in temas if t["nome"] not in iniciais
    ]


def grade_cobertura(data_dir: Path) -> dict:
    """Grade de cobertura dos endpoints (página Operação) montada no build: com o HTML pronto, o card
    não cresce ~660 px depois do carregamento (Lighthouse/CLS no celular)."""
    linhas = _ler_dataset(data_dir / "cobertura.json")
    caminho = data_dir / "meta.json"
    meta = json.loads(caminho.read_text(encoding="utf-8"))["dados"] if caminho.exists() else {}

    def classe(status: str) -> str:
        return "" if status == "ok" else "is-err" if status in ("erro", "falha") else "is-warn"

    grupos = []
    for nome in dict.fromkeys(c["grupo"] for c in linhas):  # ordem de aparição, como no JS antigo
        cs = [c for c in linhas if c["grupo"] == nome]
        itens = [{"endpoint": c["endpoint"], "status": c["status"], "classe": classe(c["status"]),
                  "linhas": _num(int(c["linhas_bronze"] or 0))} for c in cs]  # fmt: skip
        grupos.append({"nome": nome, "ok": sum(c["status"] == "ok" for c in cs), "total": len(cs),
                       "largo": len(cs) > 12, "itens": itens})  # fmt: skip
    return {"total": meta.get("cobertura", ""), "grupos": grupos}


def renderizar(out_dir: Path, cfg: dict, assets: dict[str, str]) -> list[str]:
    env = Environment(
        loader=FileSystemLoader(TEMPLATES), autoescape=select_autoescape(["html", "j2"]),
        trim_blocks=True, lstrip_blocks=True,
    )  # fmt: skip
    env.globals.update(cfg=cfg, asset=lambda rel: assets[rel], echarts=ECHARTS,
                       ano=datetime.now().year, notas=notas_estaticas(out_dir / "data"),
                       **carregar_glossario())  # fmt: skip
    env.globals["temas_filtro"] = temas_do_filtro(out_dir / "data", cfg.get("temas_iniciais"))
    env.globals["cobertura"] = grade_cobertura(out_dir / "data")
    geradas = []
    for pagina in cfg["paginas"]:
        tpl = env.get_template(f"pages/{pagina['slug']}.html.j2")
        html = tpl.render(pagina=pagina)
        (out_dir / f"{pagina['slug']}.html").write_text(html, encoding="utf-8")
        geradas.append(pagina["slug"])
    return geradas


def validar(out_dir: Path, cfg: dict) -> None:
    faltando = [p["slug"] for p in cfg["paginas"] if not (out_dir / f"{p['slug']}.html").exists()]
    if faltando or not (out_dir / "data" / "meta.json").exists():
        raise RuntimeError(f"build incompleto: páginas faltando {faltando} ou sem data/meta.json")


def gravar_fixtures(data_dir: Path, dados: dict[str, Any], limite: int) -> dict[str, int]:
    """Marts simulados (testes e CI, sem banco): {dataset: linhas} → data/*.json."""
    data_dir.mkdir(parents=True, exist_ok=True)
    return {
        nome: gravar_json(data_dir / f"{nome}.json", nome, _valor(v), limite)
        for nome, v in dados.items()
    }


def build(out_dir: Path, engine: Engine | None = None, readonly: bool = False,
          fixtures: dict[str, Any] | None = None) -> dict:  # fmt: skip
    """Gera o site completo em `out_dir`. Devolve {paginas, datasets, bytes, duracao_s}.

    Com `fixtures` ({dataset: dados}) não consulta o banco — é como o CI testa o build.
    """
    t0 = time.monotonic()
    CORTADOS.clear()
    cfg = carregar_config()
    out_dir.mkdir(parents=True, exist_ok=True)
    limite = cfg.get("limite_json_bytes", 1_000_000)
    # remove datasets de builds anteriores que não existem mais (ex.: despesas → despesas_mensal)
    data_dir = out_dir / "data"
    if data_dir.exists():
        for antigo in data_dir.glob("*.json"):
            antigo.unlink()
    if fixtures is not None:
        tamanhos = gravar_fixtures(out_dir / "data", fixtures, limite)
    else:
        from radar.db import get_engine

        engine = engine or get_engine("database_url_readonly" if readonly else "database_url")
        tamanhos = exportar_dados(engine, out_dir / "data", limite)
    assets = copiar_static(out_dir)
    paginas = renderizar(out_dir, cfg, assets)
    (out_dir / ".nojekyll").write_text("", encoding="utf-8")
    validar(out_dir, cfg)
    total = sum(p.stat().st_size for p in out_dir.rglob("*") if p.is_file())
    r = {"paginas": len(paginas), "datasets": len(tamanhos), "bytes": total,
         "duracao_s": round(time.monotonic() - t0, 1), "cortados": sorted(set(CORTADOS))}  # fmt: skip
    if r["cortados"]:
        log.warning(
            "ATENÇÃO: datasets cortados por tamanho (painéis incompletos): %s", r["cortados"]
        )
    log.info("dashboard: %d páginas, %d datasets, %.1f MB em %.1f s", r["paginas"], r["datasets"],
             total / 1e6, r["duracao_s"])  # fmt: skip
    return r
