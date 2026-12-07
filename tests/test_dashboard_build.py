"""Build dos dashboards com marts simulados (SPEC V3 seção 18): sem banco, roda no CI."""

import json
import re
from datetime import UTC

import pytest

from radar.dashboard import build as b
from radar.dashboard import queries

PAGINAS = [p["slug"] for p in b.carregar_config()["paginas"]]


def _fixtures():
    meta = {"atualizado_em": "2026-11-23T12:00:00+00:00", "periodo": {"inicio": "2026-08-22", "fim": "2026-11-19"},
            "versao": "0.5.0", "cobertura": "78/78", "execucao": {"id": 9, "modo": "incremental", "status": "success"},
            "temas": [{"nome": "Saúde", "cor": "#0F766E", "critico": False}],
            "ia": {"acuracia": 0.859, "acuracia_sem_vazamento": 0.81, "custo_total_usd": 0.83}}  # fmt: skip
    dados = {nome: [] for nome in queries.DATASETS}
    dados["kpis_diarios"] = [{"data": "2026-11-19", "proposicoes": 3, "proposicoes_relevantes": 1, "votacoes": 2,
                              "votacoes_aprovadas": 2, "eventos": 1, "discursos": 0, "valor_despesas": 10.5,
                              "alertas_enviados": 0}]  # fmt: skip
    dados["deputados"] = [
        {"id_deputado": 1, "nome": "Fulana", "sigla_partido": "XX", "sigla_uf": "SP"}
    ]
    dados.update(similares={}, meta=meta)
    return dados


@pytest.fixture(scope="module")
def site(tmp_path_factory):
    out = tmp_path_factory.mktemp("site")
    r = b.build(out, fixtures=_fixtures())
    return out, r


def test_gera_as_9_paginas_com_titulo_idioma_e_navegacao(site):
    out, r = site
    assert r["paginas"] == 9 and len(PAGINAS) == 9  # 8 painéis + glossário
    for slug in PAGINAS:
        html = (out / f"{slug}.html").read_text(encoding="utf-8")
        assert '<html lang="pt-BR"' in html and re.search(r"<title>[^<]+</title>", html)
        assert '<meta name="viewport"' in html and '<meta name="description"' in html
        assert len(re.findall(r'<nav class="nav">.*?</nav>', html, re.S)) == 1
        assert all(f'href="{p}.html"' in html for p in PAGINAS)  # navegação com os 9 links
        assert (
            "&amp;" not in re.sub(r"<script.*?</script>", "", html, flags=re.S).split("<main")[0]
        )  # sem "&" nos títulos
        assert html.count('aria-current="page"') == 1
        assert re.search(
            rf'src="static/js/pages/{slug}\.[0-9a-f]{{10}}\.js"', html
        )  # módulo da página (com hash)
        if slug != "glossario":
            assert 'integrity="sha384-' in html  # ECharts da CDN com SRI


def test_datasets_no_formato_meta_dados_e_dentro_do_limite(site):
    out, _ = site
    for arq in (out / "data").glob("*.json"):
        assert arq.stat().st_size <= 1_000_000
        corpo = json.loads(arq.read_text(encoding="utf-8"))
        assert set(corpo) == {"meta", "dados"} and corpo["meta"]["dataset"] == arq.stem
    meta = json.loads((out / "data" / "meta.json").read_text(encoding="utf-8"))["dados"]
    assert meta["cobertura"] == "78/78"
    assert set(queries.DATASETS) | {"similares", "meta"} == {
        p.stem for p in (out / "data").glob("*.json")
    }


def test_paginas_referenciam_datasets_existentes(site):
    out, _ = site
    usados = set()
    for js in (out / "static" / "js" / "pages").glob("*.js"):
        usados |= set(re.findall(r"dados\('([a-z_]+)'\)", js.read_text(encoding="utf-8")))
    assert usados and usados <= set(queries.DATASETS) | {"similares", "meta"}


def test_cache_busting_reescreve_imports_dos_modulos(site):
    out, _ = site
    js = (out / "static" / "js" / "pages").glob("index.*.js").__next__().read_text(encoding="utf-8")
    imports = re.findall(r"from '([^']+)'", js)
    assert imports and all(re.search(r"\.[0-9a-f]{10}\.js$", i) for i in imports)
    for i in imports:  # cada import aponta para um arquivo que existe
        assert (out / "static" / "js" / "pages" / i).resolve().exists()


def _ler_partes(caminho):
    principal = json.loads(caminho.read_text())
    nomes = principal["meta"].get("partes", [caminho.name])
    corpos = [json.loads((caminho.parent / n).read_text()) for n in nomes]
    return principal, corpos


def test_json_grande_vira_partes_sem_cortar(tmp_path):
    linhas = [{"i": n, "texto": "x" * 100} for n in range(2000)]
    b.gravar_json(tmp_path / "x.json", "x", linhas, limite=50_000)
    principal, corpos = _ler_partes(tmp_path / "x.json")
    assert len(corpos) > 1 and "cortado" not in principal["meta"]
    assert all(len((tmp_path / n).read_bytes()) <= 50_000 for n in principal["meta"]["partes"])
    assert sum(len(c["dados"]) for c in corpos) == 2000  # nenhuma linha perdida
    assert principal["meta"]["colunas"] == ["i", "texto"]


def test_dicionario_grande_vira_partes(tmp_path):
    sim = {str(n): [{"id": n, "ementa": "y" * 120}] * 3 for n in range(800)}
    b.gravar_json(tmp_path / "s.json", "s", sim, limite=60_000)
    _, corpos = _ler_partes(tmp_path / "s.json")
    junto = {k: v for c in corpos for k, v in c["dados"].items()}
    assert len(corpos) > 1 and junto == sim


def test_partes_antigas_sao_removidas(tmp_path):
    (tmp_path / "x_p7.json").write_text("{}")
    b.gravar_json(tmp_path / "x.json", "x", [{"a": 1}], limite=50_000)
    assert not (tmp_path / "x_p7.json").exists()


def test_json_grande_vira_colunar_antes_de_cortar(tmp_path):
    linhas = [{"identificador_longo": n, "descricao_bem_comprida": "x" * 20} for n in range(1000)]
    tamanho = b.gravar_json(tmp_path / "x.json", "x", linhas, limite=40_000)
    corpo = json.loads((tmp_path / "x.json").read_text())
    assert tamanho <= 40_000 and "cortado" not in corpo["meta"]
    assert corpo["meta"]["colunas"] == ["identificador_longo", "descricao_bem_comprida"]
    assert len(corpo["dados"]) == 1000 and corpo["dados"][0] == [0, "x" * 20]


def test_valores_numericos_e_datas_em_iso():
    from datetime import date, datetime
    from decimal import Decimal

    assert b._valor(Decimal("10")) == 10 and b._valor(Decimal("1.5")) == 1.5
    assert b._valor(date(2026, 11, 19)) == "2026-11-19"
    assert b._valor(datetime(2026, 11, 19, 12, tzinfo=UTC)).startswith("2026-11-19T12:00")


def test_publicacao_recusa_site_incompleto(tmp_path):
    from radar.dashboard.publish import validar_site

    with pytest.raises(RuntimeError):
        validar_site(tmp_path)


def test_glossario_tem_os_termos_pedidos_e_links_validos(site):
    out, _ = site
    g = b.carregar_glossario()
    ids = set(g["termos_por_id"])
    assert {
        "proposicao",
        "evento",
        "eventos-por-dia",
        "tipos",
        "score-atividade",
        "acuracia",
    } <= ids
    html = (out / "glossario.html").read_text(encoding="utf-8")
    assert all(f'id="{i}"' in html for i in ids)
    for slug in PAGINAS:  # todo "O que é?" aponta para um termo que existe
        for termo in re.findall(
            r'href="glossario\.html#([a-z-]+)"', (out / f"{slug}.html").read_text(encoding="utf-8")
        ):
            assert termo in ids, (slug, termo)


def test_build_divide_dataset_grande_e_remove_json_antigo(tmp_path):
    (tmp_path / "data").mkdir()
    (tmp_path / "data" / "dataset_que_nao_existe_mais.json").write_text("{}")
    fx = _fixtures()
    fx["deputados"] = [{"id_deputado": i, "nome": "x" * 400} for i in range(4000)]  # > 1 MB
    r = b.build(tmp_path, fixtures=fx)
    assert r["cortados"] == []  # dividido em partes, nada cortado
    assert (tmp_path / "data" / "deputados_p2.json").exists()
    assert not (tmp_path / "data" / "dataset_que_nao_existe_mais.json").exists()


def test_brl_compacto_igual_ao_formato_do_painel():
    assert b._brl_compacto(10_029_573) == "R$ 10 mi"
    assert b._brl_compacto(1_160_684) == "R$ 1,2 mi"
    assert b._brl_compacto(563_900) == "R$ 563,9 mil"
    assert b._brl_compacto(999_960) == "R$ 1 mi"
    assert b._brl_compacto(451) == "R$ 451"


def test_nota_mensal_de_despesas_gerada_no_build():
    from datetime import datetime

    ms = [{"ano": 2026, "mes": m, "divulgacao": v} for m, v in
          [(4, 10_000_000), (5, 12_100_000), (6, 1_160_000), (7, 248_000), (8, 9_000_000), (9, 9_500_000)]]  # fmt: skip
    texto = str(b.texto_mensal(ms, hoje=datetime(2026, 11, 29)))
    assert texto.startswith(
        "de jun/26 a jul/26 a divulgação da atividade parlamentar caiu para R$ 1,2 mi / R$ 248 mil"
    )
    assert "(era R$ 12,1 mi em mai/26)" in texto
    assert "set/26 ainda estão incompletos" in texto
    assert (
        str(b.texto_mensal([{"ano": 2020, "mes": 1, "divulgacao": 1}], hoje=datetime(2026, 11, 29)))
        == ""
    )


def test_hash_do_modulo_muda_quando_a_dependencia_muda(tmp_path, monkeypatch):
    """Cache busting em cascata: se `ui.js` muda, a página que o importa também ganha nome novo (antes o hash
    vinha do arquivo original e a página em cache seguia pedindo o `ui.js` antigo)."""
    from radar.dashboard import build

    fonte = tmp_path / "static"
    (fonte / "js" / "pages").mkdir(parents=True)
    (fonte / "js" / "ui.js").write_text("export const versao = 1;\n", encoding="utf-8")
    (fonte / "js" / "pages" / "index.js").write_text(
        "import { versao } from '../ui.js';\n", encoding="utf-8"
    )
    monkeypatch.setattr(build, "STATIC", fonte)

    antes = build.copiar_static(tmp_path / "site1")
    (fonte / "js" / "ui.js").write_text("export const versao = 2;\n", encoding="utf-8")
    depois = build.copiar_static(tmp_path / "site2")

    assert antes["js/ui.js"] != depois["js/ui.js"]
    assert antes["js/pages/index.js"] != depois["js/pages/index.js"]  # a página muda junto
    pagina = (tmp_path / "site2" / depois["js/pages/index.js"]).read_text(encoding="utf-8")
    assert f"'../{depois['js/ui.js'].split('/')[-1]}'" in pagina  # e importa o ui.js novo


def test_css_num_arquivo_so_e_fonte_servida_pelo_site(tmp_path):
    """06/12/2026: um <link> de CSS (eram 4 bloqueando a pintura) e a Archivo do próprio site (sem Google Fonts)."""
    mapa = b.copiar_static(tmp_path)
    pacote = (tmp_path / mapa["css/site.css"]).read_text(encoding="utf-8")
    partes = [(b.STATIC / rel).read_text(encoding="utf-8") for rel in b.CSS_PACOTE]
    assert pacote == "\n".join(partes)  # ordem da cascata preservada
    for fonte in ("fonts/archivo-latin.woff2", "fonts/archivo-latin-ext.woff2"):
        assert (tmp_path / mapa[fonte]).read_bytes()[:4] == b"wOF2"
        assert f'url("../{fonte}")' in pacote
    base = (b.TEMPLATES / "base.html.j2").read_text(encoding="utf-8")
    assert "fonts.googleapis" not in base and "gstatic" not in base
    assert base.count('rel="stylesheet"') == 1


def test_cards_fora_da_tela_sao_desenhados_sob_demanda():
    """seguro() registra o card e devolve logo (a página não espera o desenho); um observador desenha os cards na
    ordem de chamada quando chegam perto da tela; capturas e impressão desenham tudo."""
    app = (b.STATIC / "js" / "app.js").read_text(encoding="utf-8")
    assert "new IntersectionObserver(" in app
    assert "window.radarDesenharTudo = desenharTudo" in app
    assert "addEventListener('beforeprint', desenharTudo)" in app
    corpo = app[app.index("export function seguro(") :]
    assert "return Promise.resolve();" in corpo.split("\n}\n")[0]


def test_conteiner_do_grafico_tem_papel_antes_do_desenho():
    """Com o desenho sob demanda, o Lighthouse audita cards ainda não desenhados: aria-label numa div sem papel é
    'atributo ARIA proibido' (acessibilidade caiu para 96 em 06/12/2026). O papel img vem já no HTML."""
    comp = (b.TEMPLATES / "partials" / "componentes.html.j2").read_text(encoding="utf-8")
    for div in re.findall(r"<div [^>]*aria-label=[^>]*>", comp):
        assert 'role="' in div, div


def test_fila_de_desenho_nao_trava_quando_nada_esta_pendente():
    """07/12/2026: se a função da fila terminasse sem nenhum `await` (nada pendente), ela zerava `rodando` antes de o
    `pedir` gravar a promessa, e a fila travava (no tablet, Rejeições e Custo de IA nunca apareciam). A função tem
    de ceder a vez antes de tudo e liberar a fila num `finally`; card desenhado deixa de ser observado."""
    app = (b.STATIC / "js" / "app.js").read_text(encoding="utf-8")
    corpo = app[app.index("async function desenharPendentes(") :].split("\n}\n")[0]
    primeira = corpo.split("\n")[1].strip()
    assert primeira.startswith("await new Promise("), primeira
    assert "finally {\n    rodando = null;" in corpo
    assert "observador.unobserve(c.el)" in corpo
    assert "rodando ||=" not in app
