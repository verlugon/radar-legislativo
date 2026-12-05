"""Regra da linha da média nos gráficos de barras (dez/2026): a linha passa por TRÁS das barras e dos números.

O ECharts desenha a markLine sempre na camada z 5 e ignora o `z` dela; por isso as barras sobem para uma camada
acima (rotuloSobreLinha em charts.js), os números ganham contorno na cor do card e uma barra semitransparente
vira cor sólida (senão a linha aparece através dela). Sem Node no CI, o teste confere essas regras no código.
"""

import re
from pathlib import Path

JS = Path(__file__).resolve().parents[1] / "src" / "radar" / "dashboard" / "static" / "js"
CHARTS = (JS / "charts.js").read_text(encoding="utf-8")
Z_MARKLINE_ECHARTS = 5  # camada fixa da markLine no ECharts 5


def _corpo(fonte: str, assinatura: str) -> str:
    """Corpo de uma função de nível superior: da assinatura até o primeiro '}' sozinho no início da linha."""
    ini = fonte.index(assinatura)
    fim = fonte.index("\n}\n", ini)
    return fonte[ini:fim]


def test_barras_ficam_numa_camada_acima_da_linha_da_media():
    z = int(re.search(r"export const Z_ACIMA_DA_MEDIA = (\d+);", CHARTS).group(1))
    assert z > Z_MARKLINE_ECHARTS
    corpo = _corpo(CHARTS, "export function rotuloSobreLinha(")
    assert "Z_ACIMA_DA_MEDIA" in corpo and "s.z" in corpo


def test_numeros_ganham_contorno_e_barra_semitransparente_vira_solida():
    corpo = _corpo(CHARTS, "export function rotuloSobreLinha(")
    assert "textBorderColor" in corpo and "textBorderWidth" in corpo
    # a troca só vale se a condição for de fato "opacidade abaixo de 1" (não desligada) e gravar opacidade 1
    assert re.search(r"if \(op !== undefined && op < 1 &&", corpo)
    assert "opacity: 1" in corpo


def test_as_duas_formas_de_media_aplicam_a_regra_nas_barras():
    for assinatura in ("export function linhaMedia(", "function mediaNaLegenda("):
        corpo = _corpo(CHARTS, assinatura)
        assert re.search(r"x\.type === 'bar'\) rotuloSobreLinha\(x, t\)", corpo), assinatura


def test_numero_dentro_da_barra_fica_sem_contorno():
    corpo = _corpo(CHARTS, "function ajustarRotulos(")
    assert "textBorderWidth: 0" in corpo


def test_linha_de_media_montada_a_mao_nas_paginas_tambem_segue_a_regra():
    """Uma markLine escrita direto numa página (fora de linhaMedia) precisa chamar rotuloSobreLinha — salvo em
    gráfico sem barras (dispersão), onde não há barra para esconder a linha."""
    for arq in sorted((JS / "pages").glob("*.js")):
        fonte = arq.read_text(encoding="utf-8")
        for m in re.finditer(r"markLine\s*[:=]", fonte):
            antes, depois = (
                fonte[max(0, m.start() - 900) : m.start()],
                fonte[m.start() : m.start() + 900],
            )
            if "type: 'scatter'" in antes:
                continue
            assert "rotuloSobreLinha(" in antes + depois, (
                f"{arq.name}: markLine sem rotuloSobreLinha"
            )
