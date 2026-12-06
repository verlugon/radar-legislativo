// Gráficos ECharts (SPEC V3 12.2): temas lidos das variáveis CSS, re-render ao trocar o tema,
// ResizeObserver, tooltips em pt-BR e tabela alternativa acessível em <details>.
import * as fmt from './format.8856358c75.js';

/* global echarts */
const montados = new Set();
let coresTemas = {};
export const definirCoresTemas = (temas) => { coresTemas = Object.fromEntries(temas.map((t) => [t.nome, t.cor])); };
export const corTema = (nome) => coresTemas[nome] || '#94A3B8';
export const PALETA = ['#334155', '#0EA5E9', '#F59E0B', '#10B981', '#EC4899', '#0891B2', '#EF4444', '#14B8A6', '#84CC16', '#F97316', '#64748B', '#B45309'];

function css(nome) { return getComputedStyle(document.documentElement).getPropertyValue(nome).trim(); }
function temaAtual() {
  const t = {
    text: css('--text'), muted: css('--text-muted'), grid: css('--chart-grid'), axis: css('--chart-axis'),
    surface: css('--surface'), border: css('--border'), accent: css('--accent'), soft: css('--accent-soft'),
    positive: css('--positive'), negative: css('--negative'), warning: css('--warning'), warningChart: css('--warning-chart') || css('--warning'),
  };
  return {
    t,
    echarts: {
      color: [t.accent, ...PALETA.slice(1)],
      backgroundColor: 'transparent',
      textStyle: { fontFamily: css('--font-sans'), color: t.text, textBorderWidth: 0 },
      title: { textStyle: { color: t.text } },
      legend: { textStyle: { color: t.muted }, icon: 'roundRect', itemWidth: 12, itemHeight: 8 },
      tooltip: {
        backgroundColor: t.surface, borderColor: t.border, textStyle: { color: t.text, fontSize: 12 },
        // texto longo (ex.: nome completo de uma subcomissão) quebra em linhas: largura máxima e balão
        // preso à área do gráfico (confine), para não sair da tela
        extraCssText: 'box-shadow: 0 4px 16px rgb(15 23 42 / .12); border-radius: 8px; max-width: 360px; white-space: normal; overflow-wrap: anywhere;',
        confine: true,
      },
      categoryAxis: { axisLine: { lineStyle: { color: t.grid } }, axisTick: { show: false }, axisLabel: { color: t.axis }, splitLine: { show: false } },
      valueAxis: { axisLine: { show: false }, axisLabel: { color: t.axis }, splitLine: { lineStyle: { color: t.grid, type: 'dashed' } } },
      timeAxis: { axisLine: { lineStyle: { color: t.grid } }, axisLabel: { color: t.axis }, splitLine: { show: false } },
    },
  };
}

function registrar() {
  const { echarts: tema } = temaAtual();
  echarts.registerTheme('radar', tema);
}

/** Monta um gráfico: `fazerOpcao(t)` recebe as cores do tema e devolve a opção ECharts. */
/** `depois(inst, t)`: chamado após cada desenho (inicial, troca de tema) e redimensionamento — para
 *  sobreposições que dependem da posição calculada pelo ECharts (ex.: totais no sankey). */
/** `rotulosDentro`: barras horizontais com rótulo — o rótulo que cabe na própria barra vai para dentro e a
 *  margem direita reservada para ele encolhe (ver `ajustarRotulos`). */
export function montar(el, fazerOpcao, { tabela, depois: depoisOriginal, rotulosDentro = false } = {}) {
  const depois = rotulosDentro ? (i, t) => { depoisOriginal?.(i, t); ajustarRotulos(i); } : depoisOriginal;
  if (!el) return null;
  for (const m of montados) {  // o mesmo elemento redesenhado: descarta a instância antiga
    if (m.el === el) { m.instancia.dispose(); m.ro?.disconnect(); montados.delete(m); }
  }
  registrar();
  el.setAttribute('role', 'img');
  let inst = echarts.init(el, 'radar', { renderer: 'canvas' });
  const posDesenho = () => { if (depois) inst.on('finished', function uma() { inst.off('finished', uma); depois(inst, temaAtual().t); }); };
  const desenhar = () => { posDesenho(); inst.setOption(fazerOpcao(temaAtual().t), true); };
  desenhar();
  const ro = new ResizeObserver(() => { posDesenho(); inst.resize(); });
  ro.observe(el);
  const registro = {
    el, ro,
    redesenhar() { inst.dispose(); registrar(); inst = echarts.init(el, 'radar', { renderer: 'canvas' }); desenhar(); },
    get instancia() { return inst; },
  };
  montados.add(registro);
  if (tabela) tabelaAlternativa(el, tabela);
  return registro;
}
// ------------------------------------------------------------------ rótulos dentro das barras
const MARGEM_MIN = 16;
const medidor = document.createElement('canvas').getContext('2d');
const larguraTexto = (txt, fonte) => { medidor.font = `${fonte} ${getComputedStyle(document.body).fontFamily}`; return medidor.measureText(txt).width; };
// "{v|5.638} {p|(90,01%)}" → partes com o estilo de cada uma (rich) ou o texto inteiro (sem rich)
const partesRotulo = (txt) => [...String(txt).matchAll(/\{(\w+)\|([^}]*)\}|([^{]+)/g)].map((m) => ({ estilo: m[1], texto: m[2] ?? m[3] }));

/** Depois do desenho (e a cada redimensionamento): o rótulo que cabe dentro da própria barra vai para
 *  dentro, em branco, e a margem direita encolhe ao que os rótulos de fora ainda pedem — as barras usam a
 *  largura do card em vez de deixar uma faixa vazia reservada para o rótulo da maior. Barra fina demais
 *  (menos de 14 px de altura) ou curta demais: o rótulo fica fora. O eixo ganha ~1 marca a cada 70 px. */
function ajustarRotulos(inst) {
  const op = inst.getOption();
  const s = op.series?.[0]; const fmtRot = s?.label?.formatter;
  if (!s || typeof fmtRot !== 'function') return;
  const dados = inst.getModel().getSeriesByIndex(0)?.getData();
  if (!dados) return;
  const atual = op.grid[0].right;
  const eixo = inst.getModel().getComponent('xAxis', 0).axis;
  const zero = inst.convertToPixel({ xAxisIndex: 0 }, 0);
  const fim = inst.convertToPixel({ xAxisIndex: 0 }, eixo.scale.getExtent()[1]);
  const novaLargura = fim - zero + (atual - MARGEM_MIN);  // área das barras com a margem mínima
  // fim do eixo: se o arredondamento deixou mais de 15% vazio além da maior barra (304 → 400), termina no
  // meio-passo seguinte (350). Máximo já definido (score 0–100, %, ou ajustado aqui num desenho anterior —
  // o redesenho por filtro recomeça sem ele) fica como está
  const [, maxEixo] = eixo.scale.getExtent();
  const marcas = eixo.scale.getTicks().map((x) => x.value);
  const passo = marcas.length > 1 ? marcas[1] - marcas[0] : maxEixo;
  const maiorValor = Math.max(...s.data.map(valorDe).filter((v) => typeof v === 'number'));
  const fixo = op.xAxis[0].max !== undefined && op.xAxis[0].max !== null;
  let novoMax = maxEixo;
  if (!fixo && maiorValor > 0 && maxEixo - maiorValor > 0.15 * maxEixo) novoMax = Math.ceil(maiorValor / (passo / 2)) * (passo / 2);
  const escala = (novaLargura / (fim - zero)) * (maxEixo / novoMax);
  const rich = s.label.rich || {};
  const itens = s.data.map((d, i) => {
    const layout = dados.getItemLayout(i) || { width: 0, height: 0 };
    const texto = fmtRot({ value: valorDe(d), dataIndex: i, name: dados.getName(i), data: d });
    const larg = partesRotulo(texto).reduce((a, p) => {
      const r = rich[p.estilo] || {};
      return a + larguraTexto(p.texto, `${r.fontWeight || s.label.fontWeight || 'normal'} ${r.fontSize || s.label.fontSize || 12}px`);
    }, 0) + 10;  // + padding
    const barra = Math.abs(layout.width) * escala;
    // só entra o rótulo que, do lado de fora, passaria da área do gráfico (em geral a maior barra ou as duas
    // maiores): as demais seguem com o rótulo fora, como antes
    const passaria = barra + 6 + larg > novaLargura;
    const cabe = Math.abs(layout.height) >= 14 && barra >= larg + 8;
    return { d, i, larg, barra, cabe, dentro: passaria && cabe };
  });
  // barras parecidas (score 0–100, top 15 de gastos): se mais da metade entra, entram todos os que cabem,
  // para o gráfico não ficar com metade dos números dentro e metade fora
  const nDentro = itens.filter((x) => x.dentro).length;
  if (nDentro > itens.length / 2) for (const x of itens) x.dentro = x.cabe;
  const sobra = Math.max(0, ...itens.map((x) => (x.dentro ? 0 : x.barra + 6 + x.larg - novaLargura)));
  // o último número do eixo ("R$ 40 mi") fica centrado no fim: a margem cobre ao menos metade dele
  const fmtEixo = op.xAxis[0].axisLabel?.formatter;
  const ultimo = novoMax !== maxEixo ? '' : typeof fmtEixo === 'function' ? fmtEixo(novoMax) : String(novoMax);
  const meiaEixo = Math.ceil(larguraTexto(ultimo, '12px') / 2) + 4;
  const largFinal = novaLargura - Math.ceil(sobra);
  // texto escuro só em barra clara de fato (âmbar, amarelo, verde-oliva: luminância > 0,3); vermelho,
  // laranja, verde e azul levam branco — perto do equilíbrio (~0,18) os dois contrastes ficam parecidos e o
  // branco mantém o padrão entre as barras do topo
  const estiloDentro = (i) => {
    const claro = luminancia(dados.getItemVisual(i, 'style')?.fill) > 0.3;
    const [forte, fraco] = claro ? ['#111827', 'rgba(17,24,39,0.8)'] : ['#fff', 'rgba(255,255,255,0.9)'];
    return Object.keys(rich).length
      ? { textBorderWidth: 0, rich: Object.fromEntries(Object.entries(rich).map(([k, r]) => [k, { ...r, textBorderWidth: 0, color: r.fontWeight === 700 ? forte : fraco }])) }
      : { color: forte, fontWeight: 600, textBorderWidth: 0 };
  };
  inst.setOption({
    grid: { right: Math.max(meiaEixo, MARGEM_MIN + Math.ceil(sobra)) },
    xAxis: { splitNumber: Math.max(2, Math.min(5, Math.floor(largFinal / 70))),
             // eixo encurtado: a última marca (350, 4.500) sai do ritmo das demais — fica a linha, sem número
             ...(novoMax !== maxEixo ? { max: novoMax, axisLabel: { showMaxLabel: false } } : {}) },
    // com número dentro das barras, a linha da média passa por trás delas (não risca o texto): barras e
    // rótulos na camada 1, a linha na 0
    series: [{ ...(itens.some((x) => x.dentro) && s.markLine ? { zlevel: 1, markLine: { zlevel: 0 } } : {}), data: itens.map(({ d, i, dentro }) => {
      const base = d !== null && typeof d === 'object' ? { ...d } : { value: d };
      delete base.label;  // redimensionamento: refaz a decisão do zero
      return dentro ? { ...base, label: { position: 'insideRight', backgroundColor: 'transparent', ...estiloDentro(i) } } : base;
    }) }],
  });
}

/** Luminância relativa (0 = preto, 1 = branco) de uma cor '#rrggbb' ou 'rgb(a)(…)'; sem cor: escura. */
function luminancia(cor) {
  if (typeof cor !== 'string') return 0;
  const hex = cor.match(/^#([0-9a-f]{6})$/i);
  const rgb = hex ? [0, 2, 4].map((k) => parseInt(hex[1].slice(k, k + 2), 16)) : (cor.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
  if (rgb.length < 3) return 0;
  const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function redesenharTodos() { for (const m of montados) m.redesenhar(); }

/** <details> com a tabela dos dados do gráfico (acessibilidade, SPEC 12.2). */
// rolagem: tabela mais longa que o gráfico (ex.: todos os partidos, não só o Top 15) fica numa caixa com
// altura limitada e cabeçalho fixo, para o card não crescer
/** Cards da mesma linha da grade (mesmo topo) que o card deste gráfico. */
function linhaDoCard(el) {
  const card = el.closest('.card'); const grade = card?.parentElement;
  if (!grade) return [];
  const topo = card.getBoundingClientRect().top;
  return [...grade.children].filter((c) => Math.abs(c.getBoundingClientRect().top - topo) < 2);
}
/** prender = true: fixa a altura atual dos gráficos elásticos da linha; false: solta se nenhuma tabela da
 *  linha estiver aberta. */
function travarLinha(el, prender) {
  const cards = linhaDoCard(el);
  const elasticos = cards.flatMap((c) => [...c.querySelectorAll('.chart--estica, .chart--preenche')]);
  if (prender) {
    for (const g of elasticos) {
      if (g.dataset.travado) continue;
      g.style.height = `${g.getBoundingClientRect().height}px`; g.style.flex = '0 0 auto'; g.dataset.travado = '1';
    }
  } else if (!cards.some((c) => c.querySelector('details.chart-alt[open]'))) {
    for (const g of elasticos) { g.style.height = ''; g.style.flex = ''; delete g.dataset.travado; }
  }
}

// ordenar: índices das colunas que mudam a ordem ao clicar no cabeçalho (crescente ▲ / decrescente ▼, como
// na tabela principal); números comparam como números, textos em ordem alfabética do português.
// Célula pode ser { texto, valor }: mostra o texto formatado ("97,2", "R$ 26,5 mi") e ordena pelo número.
// Com rolagem, a tabela traz todas as linhas (sem o corte de 200).
// ordemPadrao { col, dir }: ordem inicial; quando a página muda a ordem padrão (ex.: outra métrica no filtro),
// ela vale de novo; num redesenho sem mudança (tema, tamanho), fica a ordem que a pessoa clicou.
function tabelaAlternativa(el, { colunas, linhas, rolagem = false, ordenar = [], ordemPadrao = null }) {
  const det = document.createElement('details');
  det.className = 'chart-alt';
  const anterior = el.nextElementSibling;
  // redesenho (filtro, tema): mantém a tabela aberta e a ordem escolhida
  const padrao = ordemPadrao ? JSON.stringify(ordemPadrao) : null;
  const mesmoPadrao = anterior?.classList.contains('chart-alt') && anterior._padrao === padrao;
  let ordem = mesmoPadrao ? anterior._ordem ?? null : ordemPadrao;
  const valor = (v) => (v && typeof v === 'object' ? v.valor : typeof v === 'number' ? v : String(v ?? ''));
  const texto = (v) => (v && typeof v === 'object' ? v.texto : v);
  const comparar = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'pt-BR', { numeric: true }));
  const desenhar = () => {
    const ls = ordem ? [...linhas].sort((a, b) => ordem.dir * comparar(valor(a[ordem.col]), valor(b[ordem.col]))) : linhas;
    const cab = colunas.map((c, i) => {
      if (!ordenar.includes(i)) return `<th scope="col">${fmt.escapar(c)}</th>`;
      const ativa = ordem?.col === i;
      return `<th scope="col" aria-sort="${ativa ? (ordem.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-col="${i}" title="Ordenar por ${fmt.escapar(c)}">${fmt.escapar(c)}<span aria-hidden="true">${ativa ? (ordem.dir > 0 ? '▲' : '▼') : '<span class="ordem-setas"><span>↑</span><span>↓</span></span>'}</span></button></th>`;
    }).join('');
    const corpo = (rolagem ? ls : ls.slice(0, 200)).map((l) => `<tr>${l.map((v) => `<td>${fmt.escapar(texto(v))}</td>`).join('')}</tr>`).join('');
    const caixa = det.querySelector('.table-wrap');
    const html = `<table class="data"><thead><tr>${cab}</tr></thead><tbody>${corpo}</tbody></table>`;
    if (caixa) { caixa.innerHTML = html; return; }
    det.innerHTML = `<summary>Ver dados em tabela</summary><div class="table-wrap${rolagem ? ' table-wrap--rolagem' : ''}" ${rolagem ? 'tabindex="0"' : ''}>${html}</div>`;
  };
  desenhar();
  det._ordem = ordem;
  det._padrao = padrao;
  // 1º clique numa coluna: textos em ordem crescente (A→Z), números em decrescente (maior primeiro); o 2º inverte
  det.addEventListener('click', (e) => {
    const b = e.target.closest('th button[data-col]');
    if (!b) return;
    const col = Number(b.dataset.col);
    const numerica = typeof valor(linhas[0]?.[col]) === 'number';
    ordem = ordem?.col === col ? { col, dir: -ordem.dir } : { col, dir: numerica ? -1 : 1 };
    det._ordem = ordem;
    desenhar();
    det.querySelector(`th button[data-col="${col}"]`)?.focus();
  });
  // abrir a tabela faz o card (e o vizinho de linha) crescer; os gráficos que esticam até o fim do card
  // (.chart--estica/.chart--preenche) cresceriam junto e desalinhariam o "Ver dados em tabela" dos dois
  // lados. Antes de abrir, a altura deles fica presa; volta a esticar quando a linha não tem tabela aberta.
  det.querySelector('summary').addEventListener('click', () => travarLinha(el, true));
  det.addEventListener('toggle', () => travarLinha(el, false));
  if (anterior?.classList.contains('chart-alt')) {  // redesenho: substitui, nunca acumula
    det.open = anterior.open;
    anterior.replaceWith(det);
  } else {
    el.after(det);
  }
}

// ------------------------------------------------------------------ fábricas de opções
const grade = { left: 8, right: 16, top: 36, bottom: 8, containLabel: true };
const eixoNum = (formatter = fmt.num) => ({ type: 'value', splitNumber: 4, axisLabel: { formatter, hideOverlap: true } });

export function linhas({ x, series, area = false, formatter = fmt.num, xData = true }) {
  return () => ({
    grid: grade, tooltip: { trigger: 'axis', valueFormatter: formatter },
    legend: { top: 0, left: 0 },
    xAxis: { type: 'category', data: x, boundaryGap: false, axisLabel: xData ? { formatter: (v) => fmt.dataCurta(v) } : {} },
    yAxis: eixoNum(formatter),
    series: series.map((s) => ({ type: 'line', smooth: true, showSymbol: false, areaStyle: area ? { opacity: 0.18 } : undefined, ...s })),
  });
}

// Degradê das barras ordenadas por valor: menor = verde, intermediário = âmbar, maior = vermelho
// (com gradiente: 'invertido', o contrário)
// Modo daltônico (preferência salva; a página recarrega ao alternar): troca verde→âmbar→vermelho pela
// escala divergente azul→areia→laranja (extremos da paleta Okabe-Ito; o meio em areia evita os tons
// esverdeados que surgiriam entre azul e amarelo), distinguível em deuteranopia,
// protanopia e tritanopia (o eixo azul–amarelo é preservado e a luminosidade muda ao longo da escala)
export const DALTONICO = document.documentElement.dataset.cores === 'daltonico';
export const GRADIENTE = DALTONICO ? ['#0072B2', '#D9C27E', '#D55E00'] : ['#16A34A', '#F59E0B', '#DC2626'];
/** Cor do degradê para um valor (mesma escala do visualMap): útil onde não há visualMap, como no treemap. */
export function corGradiente(v, min, max, invertido = false) {
  const cores = (invertido ? [...GRADIENTE].reverse() : GRADIENTE).map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  // um só valor (ex.: filtro com um tema): usa a ponta "maior" da escala
  const f = max > min ? Math.min(1, Math.max(0, (v - min) / (max - min))) * (cores.length - 1) : cores.length - 1;
  const i = Math.min(cores.length - 2, Math.floor(f)); const r = f - i;
  return `rgb(${cores[i].map((c, k) => Math.round(c + (cores[i + 1][k] - c) * r)).join(',')})`;
}
const valorDe = (d) => (d !== null && typeof d === 'object' ? d.value : d);

/** Limites do visualMap. Com um só valor (ex.: filtro com um partido) min = max faria o ECharts pintar com a
 *  cor do meio (inclusive o que não tem valor): afasta o mínimo para o valor cair na ponta "maior". */
export function limitesCor(vs) {
  if (!vs.length) return { min: 0, max: 1 };
  const min = Math.min(...vs); const max = Math.max(...vs);
  return { min: max > min ? min : max - (Math.abs(max) || 1), max };
}

export function barras({ categorias, series, horizontal = false, empilhado = false, formatter = fmt.num, rotulo = false, gradiente = false }) {
  return (t = {}) => {
    const cat = { type: 'category', data: categorias, axisLabel: { interval: 0, hideOverlap: true } };
    const val = eixoNum(formatter);
    const comGradiente = Boolean(gradiente);  // o degradê vale para a 1ª série (as demais mantêm a cor própria)
    const vs = comGradiente ? series[0].data.map(valorDe).filter((v) => v !== null && v !== undefined) : [];
    return {
      grid: { ...grade, top: series.length > 1 || comGradiente ? 36 : 12, right: rotulo && horizontal ? 72 : grade.right },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: formatter },
      legend: series.length > 1 ? { top: 0, left: 0 } : undefined,
      visualMap: comGradiente && vs.length ? {
        type: 'continuous', show: true, ...limitesCor(vs), seriesIndex: 0,
        dimension: horizontal ? 0 : 1, calculable: false, orient: 'horizontal', right: 0, top: 0,
        itemWidth: 10, itemHeight: 90, text: ['maior', 'menor'], textGap: 6,
        // gradiente: 'invertido' = maior em verde (quando mais é melhor: atividade, participação, membros)
        textStyle: { color: t.muted, fontSize: 11 }, inRange: { color: gradiente === 'invertido' ? [...GRADIENTE].reverse() : GRADIENTE },
      } : undefined,
      xAxis: horizontal ? val : cat, yAxis: horizontal ? { ...cat, inverse: true } : val,
      series: series.map((s) => ({
        type: 'bar', stack: empilhado ? 'total' : undefined, barMaxWidth: 28, itemStyle: { borderRadius: horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0] },
        label: rotulo ? { show: true, position: horizontal ? 'right' : 'top', formatter: (p) => formatter(p.value), fontSize: 11, color: t.muted, textBorderWidth: 0 } : undefined,
        ...s,
      })),
    };
  };
}

/** Linha de média em destaque (padrão do "Gasto por deputado"): rótulo em negrito na cor do texto.
 *  eixo 'x' = linha vertical (barras horizontais), 'y' = linha horizontal (barras verticais e linhas).
 *  Acrescenta à markLine que a série já tiver; `serie` escolhe em qual série desenhar. */
// ícone tracejado para a média na legenda (três traços curtos)
const ICONE_TRACEJADO = 'path://M0,4h5v2h-5zM7,4h5v2h-5zM14,4h5v2h-5z';

/** Média como item da legenda (gráficos semanais com linha horizontal): a linha tracejada vira uma
 *  série própria, sem pontos, com o valor no nome ("média semanal 167,7"); o texto sai da lateral do
 *  gráfico e clicar na legenda mostra ou esconde a média, como as demais séries. */
function mediaNaLegenda(op, media, t, texto, cor, eixo = 'y') {
  // a série das categorias: eixo x nas barras verticais e linhas; eixo y nas barras horizontais
  const eixoCat = [op.xAxis, op.yAxis].map((e) => (Array.isArray(e) ? e[0] : e)).find((e) => e?.type === 'category');
  const n = (eixoCat?.data || []).length;
  const c = cor || t.text;
  // a markLine fica sempre na camada z 5: as barras sobem para a 6 e a média passa por trás delas
  op.series.forEach((x) => { if (x.type === 'bar') rotuloSobreLinha(x, t); });
  op.series.push({
    // z abaixo das barras: a linha passa por trás das barras e dos rótulos de valor
    name: texto, type: 'line', z: 1, data: Array(n).fill(null), symbol: 'none', silent: true, tooltip: { show: false },
    itemStyle: { color: c }, lineStyle: { color: c, type: 'dashed', width: 1.5 },
    markLine: { z: 0, silent: true, symbol: 'none', label: { show: false },
                lineStyle: { color: c, type: 'dashed', width: 1.5, opacity: 0.8 }, data: [eixo === 'x' ? { xAxis: media } : { yAxis: media }] },
  });
  // gráfico de uma série só (sem legenda): a legenda nasce só com a média, e o topo abre espaço para ela
  const soMedia = !op.legend || (Array.isArray(op.legend) && !op.legend.length);
  const legenda = Array.isArray(op.legend) ? op.legend[0] || { top: 0, left: 0 } : op.legend || { top: 0, left: 0 };
  const ehMedia = (x) => x.markLine && Array.isArray(x.data) && x.data.every((v) => v === null);
  op.legend = { ...legenda, data: op.series.filter((x) => !soMedia || ehMedia(x)).map((x) => (ehMedia(x)
    ? { name: x.name, icon: ICONE_TRACEJADO, itemStyle: { color: x.itemStyle.color }, textStyle: { fontWeight: 700, color: t.text } }
    : x.name)) };  // a média em negrito, como o rótulo "média" dos demais gráficos
  if ((op.grid?.top ?? 0) < 36) op.grid = { ...op.grid, top: 36 };
  return op;
}

/** Números à frente da linha da média: a markLine do ECharts fica sempre na camada z 5 (o `z` dela é
 *  ignorado), então a série sobe para a 6 e os números ganham um contorno na cor do card. A linha passa por
 *  trás das barras e dos números, sem esconder nenhum dígito; números dentro da barra ficam sem contorno
 *  (ver `barras`). */
export const Z_ACIMA_DA_MEDIA = 6;
export function rotuloSobreLinha(s, t) {
  if (!s) return s;
  s.z = Math.max(s.z ?? 2, Z_ACIMA_DA_MEDIA);
  // barra semitransparente deixaria a linha aparecer através dela: vira a cor sólida de mesmo tom sobre o card
  const op = s.itemStyle?.opacity;
  if (op !== undefined && op < 1 && /^#[0-9a-f]{6}$/i.test(s.itemStyle.color || '') && /^#[0-9a-f]{6}$/i.test(t.surface || '')) {
    const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
    const [c, f] = [rgb(s.itemStyle.color), rgb(t.surface)];
    const cor = `#${c.map((v, k) => Math.round(v * op + f[k] * (1 - op)).toString(16).padStart(2, '0')).join('')}`;
    s.itemStyle = { ...s.itemStyle, color: cor, opacity: 1 };
  }
  if (!s.label) return s;
  const halo = { textBorderColor: t.surface, textBorderWidth: 3 };
  s.label = { ...s.label, ...halo, ...(s.label.rich
    ? { rich: Object.fromEntries(Object.entries(s.label.rich).map(([k, r]) => [k, { ...r, ...halo }])) } : {}) };
  return s;
}
export function linhaMedia(op, media, t, { eixo = 'x', formatter = fmt.num, rotulo = 'média', serie = 0, cor, posicao, distancia = 6, legenda = false } = {}) {
  if (media === null || media === undefined || Number.isNaN(media) || !op.series?.[serie]) return op;
  if (legenda) return mediaNaLegenda(op, media, t, `${rotulo} ${formatter(Math.round(media * 10) / 10)}`, cor, eixo);
  const s = op.series[serie];
  const ponto = eixo === 'x' ? { xAxis: media } : { yAxis: media };
  const estilo = { color: cor || t.text, type: 'dashed', width: 1.5, opacity: 0.8 };
  // média com 1 casa no rótulo (formatadores de contagem mostravam 761,071)
  const texto = `${rotulo} ${formatter(Math.round(media * 10) / 10)}`;
  // linha horizontal: o rótulo fica à direita, fora da área das barras (dentro dela encavalava no
  // número de alguma barra); a margem direita cresce o bastante para o texto caber
  const fora = eixo === 'y' && !posicao;
  const label = { formatter: fora ? texto.replace(' ', '\n') : texto, color: cor || t.text, fontSize: 12, fontWeight: 700,
                  lineHeight: 15, position: posicao || (eixo === 'x' ? 'start' : 'end'), distance: distancia };
  if (fora) {
    const largura = Math.max(...texto.replace(' ', '\n').split('\n').map((l) => l.length)) * 7 + 14;
    if ((op.grid?.right ?? 0) < largura) op.grid = { ...op.grid, right: largura };
  }
  // rótulo no topo da linha vertical: garante espaço acima das barras (sem legenda o topo era 12 px e o
  // texto "média …" saía cortado)
  if (eixo === 'x' && (op.grid?.top ?? 0) < 28) op.grid = { ...op.grid, top: 28 };
  op.series.forEach((x) => { if (x.type === 'bar') rotuloSobreLinha(x, t); });
  const atual = s.markLine || { silent: true, symbol: 'none', data: [] };
  s.markLine = { ...atual, silent: true, symbol: 'none', lineStyle: atual.lineStyle || estilo,
                 label: atual.label || label, data: [...(atual.data || []), { ...ponto, lineStyle: estilo, label }] };
  return op;
}
const mediaDe = (vs) => { const n = vs.filter((v) => v !== null && v !== undefined); return n.length ? n.reduce((a, v) => a + v, 0) / n.length : null; };
export { mediaDe };

export function rosca({ itens, formatter = fmt.num }) {
  return (t) => ({
    tooltip: { trigger: 'item', valueFormatter: formatter },
    legend: { type: 'scroll', orient: 'horizontal', bottom: 0, left: 'center', textStyle: { color: t.muted, fontSize: 11 } },
    series: [{
      type: 'pie', radius: ['48%', '74%'], center: ['50%', '44%'], avoidLabelOverlap: true,
      itemStyle: { borderColor: t.surface, borderWidth: 2, borderRadius: 4 }, label: { show: false },
      data: itens,
    }],
  });
}

export function sparkline(valores, cor) {
  return (t) => ({
    grid: { left: 0, right: 0, top: 2, bottom: 2 }, xAxis: { type: 'category', show: false, data: valores.map((_, i) => i) },
    yAxis: { type: 'value', show: false, min: 'dataMin' }, tooltip: { show: false },
    series: [{ type: 'line', data: valores, smooth: true, showSymbol: false, lineStyle: { width: 2, color: cor || t.accent }, areaStyle: { opacity: 0.12, color: cor || t.accent } }],
  });
}

// gradiente: true pinta o arco pelo valor (0 = vermelho, metade = âmbar, máximo = verde)
export function gauge({ valor, max = 100, rotulo, formatter = fmt.pct, gradiente = false }) {
  return (t) => ({
    series: [{
      type: 'gauge', startAngle: 210, endAngle: -30, min: 0, max, radius: '95%', center: ['50%', '58%'],
      progress: { show: true, width: 14, roundCap: true, itemStyle: { color: gradiente ? corGradiente(valor, 0, max, true) : t.accent } },
      axisLine: { lineStyle: { width: 14, color: [[1, t.grid]] }, roundCap: true },
      pointer: { show: false }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false },
      title: { offsetCenter: [0, '38%'], color: t.muted, fontSize: 12 },
      detail: { valueAnimation: true, offsetCenter: [0, '0%'], fontSize: 28, fontWeight: 700, color: t.text, formatter },
      data: [{ value: valor, name: rotulo }],
    }],
  });
}

// eixo X que termina na marca "redonda" logo acima do maior valor (ex.: 536 → 600), com ~4 a 6 marcas:
// a barra maior não encosta na borda e o fim do eixo tem número, sem sensação de vazio
export function eixoAte(maior, marcas = 5) {
  const bruto = (maior || 1) / marcas; const ordem = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * ordem).find((v) => v >= bruto);
  // nível intermediário de escala: linha de grade a cada meio passo (sem número, para não amontoar
  // rótulos) — mais referência no mesmo espaço, sem encolher as barras
  return { min: 0, max: Math.ceil(maior / passo) * passo, interval: passo,
           minorTick: { show: true, splitNumber: 2 }, minorSplitLine: { show: true, lineStyle: { type: 'dashed', opacity: 0.5 } } };
}

// Tabelas de "Ver dados em tabela" (rolagem + ordenação): célula que mostra o texto formatado e ordena pelo
// número, e a posição no ranking do gráfico (1º, 2º…)
export const celula = (valor, f = fmt.num) => ({ texto: f(valor), valor: valor ?? 0 });
export const posicao = (i) => `${i + 1}º`;
