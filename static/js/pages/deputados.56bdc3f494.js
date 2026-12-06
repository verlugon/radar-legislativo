// Deputados: mapa por UF, ranking de atividade, tabela e perfil em drawer.
import { iniciar, seguro } from '../app.f9fe9e8dce.js';
import { dados } from '../data.4fb3031e8e.js';
import { GRADIENTE, barras, eixoAte, limitesCor, linhaMedia, mediaDe, montar } from '../charts.e3c628b272.js';
import { abrirDrawer, notaDivergencia, Tabela, textoLotes, vazio } from '../ui.5227528f54.js';
import * as estado from '../state.5a8b15fdf7.js';
import * as fmt from '../format.8856358c75.js';

/* global echarts */
await iniciar();
const deps = await dados('deputados');
const projetosPartido = await dados('projetos_partido');
const lotes = await dados('lotes_autoria');
let filtro = estado.ler();
const selPartido = document.getElementById('f-partido');
const selRegiao = document.getElementById('f-regiao');
const selUf = document.getElementById('f-uf');
const selMetrica = document.getElementById('f-metrica');
for (const p of [...new Set(deps.map((d) => d.sigla_partido))].sort()) selPartido.add(new Option(p, p));
for (const u of [...new Set(deps.map((d) => d.sigla_uf))].sort()) selUf.add(new Option(u, u));
selPartido.value = filtro.partidos[0] || ''; selUf.value = filtro.ufs[0] || '';
// partido, região e UF: a região filtra todos os gráficos abaixo do mapa, como a UF
const passa = (d) => (!selPartido.value || d.sigla_partido === selPartido.value)
  && (!selRegiao.value || regiaoDe[d.sigla_uf] === selRegiao.value) && (!selUf.value || d.sigla_uf === selUf.value);
const limpa = (id) => { const el = document.getElementById(id); el.classList.remove('skeleton'); return el; };

const METRICAS = {
  score_atividade_medio: ['Score de atividade médio', fmt.num1],
  gasto_por_deputado: ['Gasto por deputado', fmt.brl],
  presenca_votacoes_media: ['Presença média em votações', fmt.pct],
  deputados: ['Deputados', fmt.num],
};
let mapa; let ranking; let tabela;
// "Ver dados em tabela" do mapa traz todas as métricas de uma vez (por UF e por região), sem depender da
// métrica escolhida para colorir o mapa; cada coluna ordena pelo número
const COLUNAS_METRICAS = ['Deputados', 'Score de atividade médio', 'Gasto por deputado', 'Presença média em votações'];
// ordem da tabela = a métrica escolhida no filtro, do maior para o menor (coluna conforme a posição em COLUNAS_METRICAS)
const ordemDaMetrica = (metrica, desloc) => ({
  col: desloc + ['deputados', 'score_atividade_medio', 'gasto_por_deputado', 'presenca_votacoes_media'].indexOf(metrica), dir: -1 });
const celulasMetricas = (a) => [
  { texto: fmt.num(a.deputados), valor: a.deputados ?? 0 },
  ...['score_atividade_medio', 'gasto_por_deputado', 'presenca_votacoes_media'].map((k) => ({ texto: METRICAS[k][1](a[k]), valor: a[k] ?? -1 })),
];
const geo = await fetch('static/geo/brasil-ufs.json').then((r) => r.json());
echarts.registerMap('BR', geo);
// proporção correta do mapa: cosseno da latitude média do país (caixa -33,7° a +5,3° → média -14,2°)
const ASPECTO_BR = 0.969;
// caixa (lng/lat) de cada UF: centro para a etiqueta da UF selecionada e tamanho para saber se cabe dentro
const caixaUf = Object.fromEntries(geo.features.map((f) => {
  const pts = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).flat(2);
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  return [f.properties.sigla, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]];
}));

// UF → região (IBGE) e a UF que recebe o rótulo da região no mapa
const REGIOES = {
  Norte: ['AC', 'AM', 'AP', 'PA', 'RO', 'RR', 'TO'],
  Nordeste: ['AL', 'BA', 'CE', 'MA', 'PB', 'PE', 'PI', 'RN', 'SE'],
  'Centro-Oeste': ['DF', 'GO', 'MS', 'MT'],
  Sudeste: ['ES', 'MG', 'RJ', 'SP'],
  Sul: ['PR', 'RS', 'SC'],
};
// centro aproximado de cada região (longitude, latitude) para a etiqueta
const CENTRO_REGIAO = { Norte: [-60.5, -4.5], Nordeste: [-40.8, -8.0], 'Centro-Oeste': [-53.5, -15.0], Sudeste: [-45.5, -20.3], Sul: [-51.8, -27.3] };
const regiaoDe = Object.fromEntries(Object.entries(REGIOES).flatMap(([r, ufs]) => ufs.map((u) => [u, r])));
for (const r of Object.keys(REGIOES)) selRegiao.add(new Option(r, r));
selRegiao.value = REGIOES[filtro.regioes[0]] ? filtro.regioes[0] : '';
if (selUf.value && selRegiao.value && regiaoDe[selUf.value] !== selRegiao.value) selUf.value = '';

// Região e UF não podem se contradizer: escolher uma região fora da UF atual limpa a UF, e escolher uma
// UF limpa a região (e volta o mapa para "Por UF"). Clicar de novo no que já está escolhido desmarca.
function escolherRegiao(r) {
  selRegiao.value = selRegiao.value === r ? '' : r;
  if (selRegiao.value && selUf.value && regiaoDe[selUf.value] !== selRegiao.value) selUf.value = '';
  aplicar();
}
function escolherUf(uf) {
  selUf.value = selUf.value === uf ? '' : uf;
  if (selUf.value) desligarRegiao();
  aplicar();
}
// Escolher uma UF (no combo, no mapa ou nos destaques) desliga o que é de região: limpa o filtro de
// região e volta o mapa para "Por UF", onde o estado escolhido aparece destacado
function desligarRegiao() {
  selRegiao.value = '';
  if (modoMapa !== 'uf') definirModoMapa('uf');
}

const nomeUf = Object.fromEntries(geo.features.map((f) => [f.properties.sigla, f.properties.nome]));

/** Indicadores de um grupo de deputados (UF ou região), já respeitando o filtro de partido. */
function resumir(ls) {
  const n = ls.length;
  const comPresenca = ls.filter((d) => d.presenca_votacoes_pct !== null);
  return n ? {
    deputados: n,
    gasto_total: ls.reduce((a, d) => a + (d.gasto_total || 0), 0),
    gasto_por_deputado: ls.reduce((a, d) => a + (d.gasto_total || 0), 0) / n,
    score_atividade_medio: ls.reduce((a, d) => a + (d.score_atividade || 0), 0) / n,
    presenca_votacoes_media: comPresenca.length ? comPresenca.reduce((a, d) => a + d.presenca_votacoes_pct, 0) / comPresenca.length : null,
  } : { deputados: 0, gasto_total: 0, gasto_por_deputado: null, score_atividade_medio: null, presenca_votacoes_media: null };
}
const doPartido = () => deps.filter((d) => !selPartido.value || d.sigla_partido === selPartido.value);
const porUfFiltrado = () => Object.fromEntries(Object.keys(regiaoDe).map((uf) => [uf, resumir(doPartido().filter((d) => d.sigla_uf === uf))]));
// há o que colorir? Sem deputados (na seleção) ou sem o indicador, a área fica neutra e fora da escala
const temValor = (a, metrica) => a.deputados > 0 && a[metrica] !== null && a[metrica] !== undefined;
const porRegiao = () => Object.keys(REGIOES).map((regiao) => ({
  regiao, ...resumir(doPartido().filter((d) => regiaoDe[d.sigla_uf] === regiao)),
}));

/** Etiqueta do mapa: quantidade de deputados + todos os indicadores (o do mapa em destaque). */
function etiqueta(titulo, sub, a) {
  const partido = selPartido.value ? ` do ${fmt.escapar(selPartido.value)}` : '';
  if (!a.deputados) return `<b>${titulo}</b>${sub}<br>Nenhum deputado${partido} em exercício`;
  const linhas = Object.entries(METRICAS).filter(([k]) => k !== 'deputados').map(([k, [rot, f]]) => {
    const txt = `${rot}: ${f(a[k])}`;
    return k === selMetrica.value ? `<b>${txt}</b>` : txt;
  });
  return `<b>${titulo}</b>${sub}<br><b>${fmt.num(a.deputados)} deputado${a.deputados > 1 ? 's' : ''}${partido}</b> em exercício<br>${linhas.join('<br>')}`;
}

/** Interpola entre duas cores #RRGGBB (t de 0 a 1). */
function misturar(c1, c2, t) {
  const a = c1.match(/\w\w/g).map((h) => parseInt(h, 16)); const b = c2.match(/\w\w/g).map((h) => parseInt(h, 16));
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

// Mesma regra de cores do ranking: maior = verde, menor = vermelho (âmbar no meio).
// Exceção: gasto por deputado segue a regra da página de Despesas (maior = vermelho).
const coresDe = (metrica) => (metrica === 'gasto_por_deputado' ? GRADIENTE : [...GRADIENTE].reverse());
const cor3 = (cores, t) => (t < 0.5 ? misturar(cores[0], cores[1], t * 2) : misturar(cores[1], cores[2], (t - 0.5) * 2));

let modoMapa = 'uf';
function definirModoMapa(modo) {
  modoMapa = modo;
  document.querySelectorAll('#mapa-agrupamento button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.modo === modo)));
}
document.querySelectorAll('#mapa-agrupamento button').forEach((b) => b.addEventListener('click', () => {
  definirModoMapa(b.dataset.modo);
  desenharMapa();
}));

// UF selecionada: etiqueta com o nº de deputados no centro do estado; se o estado é pequeno na tela
// (DF, SE, AL…), a etiqueta vai para o lado (mar, a leste) com uma linha-guia até o estado
function etiquetaUfSelecionada(inst, t, ufs) {
  const uf = selUf.value;
  if (!uf || !caixaUf[uf] || !ufs[uf]) { inst.setOption({ graphic: [{ id: 'uf-sel', type: 'group', children: [] }] }, { replaceMerge: ['graphic'] }); return; }
  const [x0, y0, x1, y1] = caixaUf[uf];
  const [ax, ay] = inst.convertToPixel({ seriesIndex: 0 }, [x0, y1]);
  const [bx, by] = inst.convertToPixel({ seriesIndex: 0 }, [x1, y0]);
  const [cx, cy] = inst.convertToPixel({ seriesIndex: 0 }, [(x0 + x1) / 2, (y0 + y1) / 2]);
  const n = ufs[uf].deputados;
  const texto = `${uf} · ${fmt.num(n)} ${n === 1 ? 'deputado' : 'deputados'}`;
  const largura = texto.length * 6.6 + 16; const altura = 24;
  const cabe = Math.abs(bx - ax) > largura + 8 && Math.abs(by - ay) > altura + 8;
  const W = inst.getWidth();
  let lx = cx; let ly = cy;
  if (!cabe) {  // fora do estado: à direita (mar) se couber, senão à esquerda; um pouco acima para não cobrir vizinhos
    lx = Math.max(ax, bx) + 24 + largura / 2 <= W - 4 ? Math.max(ax, bx) + 24 + largura / 2 : Math.min(ax, bx) - 24 - largura / 2;
    ly = cy - 18;
  }
  const filhos = [];
  if (!cabe) filhos.push({ type: 'line', silent: true, z: 100, shape: { x1: cx, y1: cy, x2: lx - Math.sign(lx - cx) * largura / 2, y2: ly }, style: { stroke: t.text, lineWidth: 1 } });
  filhos.push({ type: 'rect', silent: true, z: 100, shape: { x: lx - largura / 2, y: ly - altura / 2, width: largura, height: altura, r: 6 },
                style: { fill: t.surface, stroke: t.border, shadowColor: 'rgba(15,23,42,.18)', shadowBlur: 6 } });
  filhos.push({ type: 'text', silent: true, z: 101, x: lx, y: ly, style: { text: texto, align: 'center', verticalAlign: 'middle', fontSize: 12, fontWeight: 700, fill: t.text } });
  inst.setOption({ graphic: [{ id: 'uf-sel', type: 'group', z: 100, children: filhos }] }, { replaceMerge: ['graphic'] });
}

// Destaques do painel ao lado do mapa: maiores e menores UFs (ou as regiões) na métrica escolhida, com a
// cor da mesma escala do mapa; no modo UF, clicar num item filtra a página por aquela UF.
// Quantidade: no mínimo 5 + 5 (7 + 7 com o painel acima do mapa); o mapa é quadrado e cresce com a largura da tela, então depois de desenhar
// o painel mede a sobra da altura do cartão e acrescenta tantos itens quantos couberem (até 13 + 13).
let ultimosDestaques = null;
function desenharDestaques(itens, formatter, rotulo, metrica, n = null) {
  ultimosDestaques = [itens, formatter, rotulo, metrica];
  const el = document.getElementById('destaques-mapa');
  const vs = itens.filter((i) => i.valor !== null && i.valor !== undefined).sort((a, b) => b.valor - a.valor);
  // no modo região as cinco aparecem sempre: sem valor (nenhum deputado do partido) vai para o fim de Menores
  const semValor = modoMapa === 'uf' ? [] : itens.filter((i) => !vs.includes(i));
  const [min, max] = vs.length ? [vs[vs.length - 1].valor, vs[0].valor] : [0, 0];
  const cor = (v) => cor3(coresDe(metrica), max > min ? (v - min) / (max - min) : 1);
  // cada item é um botão que filtra a página pela UF (modo UF) ou pela região (modo região)
  const attr = modoMapa === 'uf' ? 'data-uf' : 'data-regiao';
  const escolhido = modoMapa === 'uf' ? selUf.value : selRegiao.value;
  const item = (i) => `<li${i.chave === escolhido ? ' class="ativo"' : ''}><button type="button" ${attr}="${fmt.escapar(i.chave)}" aria-pressed="${i.chave === escolhido}">`
    + `<span class="barra" style="background:${i.valor === null || i.valor === undefined ? 'var(--border)' : cor(i.valor)}"></span>${fmt.escapar(i.nome)}</button>`
    + `<span class="valor">${i.valor === null || i.valor === undefined ? '—' : formatter(i.valor)}</span></li>`;
  // com poucas UFs (filtro de partido) as listas dividem o que há, sem repetir itens
  const metade = Math.ceil(vs.length / 2);
  // ao lado do mapa (tela larga) 5 + 5 no mínimo, para o card acompanhar o mapa; empilhado (≤ 1280 px) 7 + 7,
  // a altura reservada no CSS (.painel-mapa__destaques)
  const minimo = window.matchMedia('(max-width: 1280px)').matches ? 7 : 5;
  const qtd = modoMapa === 'uf' ? Math.min(n ?? minimo, metade) : metade;  // regiões: 3 maiores + 2 menores
  const lista = (titulo, ls) => (ls.length ? `<div><h3>${titulo}</h3><ol>${ls.map(item).join('')}</ol></div>` : '');
  // quantos deputados os filtros (partido, região, UF) selecionam, de todos os em exercício
  const selecionados = deps.filter(passa).length;
  el.innerHTML = `<p class="painel-mapa__nota">${fmt.escapar(rotulo)}</p>`
    + `<p class="painel-mapa__total"><b>${fmt.num(selecionados)}</b> deputados selecionados de <span class="painel-mapa__n">${fmt.num(deps.length)}</span> no total</p>`
    + lista('Maiores', vs.slice(0, qtd))
    + lista('Menores', [...vs.slice(Math.max(qtd, vs.length - qtd)).reverse(), ...semValor]);
  el.querySelectorAll('button[data-uf]').forEach((b) => b.addEventListener('click', () => escolherUf(b.dataset.uf)));
  el.querySelectorAll('button[data-regiao]').forEach((b) => b.addEventListener('click', () => escolherRegiao(b.dataset.regiao)));
  if (n === null && modoMapa === 'uf' && qtd < Math.min(13, metade)) {
    const extra = Math.min(Math.min(13, metade) - qtd, sobraEmPares(el));
    if (extra > 0) desenharDestaques(itens, formatter, rotulo, metrica, qtd + extra);
  }
}
// quantos pares de itens (um em cada lista) cabem na sobra do cartão; 0 quando o painel está embaixo do
// mapa (tela estreita), onde o cartão cresce com o conteúdo e não há sobra
function sobraEmPares(el) {
  const card = el.closest('.card'); const li = el.querySelector('li');
  if (!card || !li) return 0;
  const fim = card.getBoundingClientRect().bottom - parseFloat(getComputedStyle(card).paddingBottom);
  const altura = li.getBoundingClientRect().height + 2;  // + gap da lista
  return Math.max(0, Math.floor((fim - el.getBoundingClientRect().bottom) / (2 * altura)));
}
// a largura da tela muda o tamanho do mapa: recalcula a quantidade
let esperaResize;
window.addEventListener('resize', () => {
  clearTimeout(esperaResize);
  esperaResize = setTimeout(() => { if (ultimosDestaques) desenharDestaques(...ultimosDestaques); }, 200);
});


let ultimoCliqueMapa = 0;
function desenharMapa() {
  const [rotulo, formatter] = METRICAS[selMetrica.value];
  const metrica = selMetrica.value;
  // aspectScale = cos(latitude média do Brasil, -14,2°) ≈ 0,97: o padrão do ECharts (0,75) achatava o país
  // na horizontal (largura/altura 0,75 em vez de 0,97). A área do gráfico é quase quadrada (CSS .chart--mapa).
  // layoutCenter/layoutSize mantêm a proporção (top/left/right/bottom juntos esticariam o mapa até a caixa)
  const base = { type: 'map', map: 'BR', roam: false, nameProperty: 'sigla', aspectScale: ASPECTO_BR,
                 layoutCenter: ['50%', '50%'], layoutSize: '100%' };  // tela larga: o mapa vai até a borda de baixo
  // tela estreita: legenda na horizontal, abaixo do mapa (não cobre os estados)
  const estreito = document.getElementById('graf-mapa').clientWidth < 480;
  // tela larga: legenda deitada no canto de cima à direita, sobre o mar (acima do Nordeste e à direita do
  // Amapá), sem tirar altura do mapa
  const legenda = estreito ? { orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 12, itemHeight: 160 }
    : { orient: 'horizontal', right: 4, top: 4, itemWidth: 12, itemHeight: 130 };
  if (modoMapa === 'uf') {
    const serieBase = estreito ? { ...base, layoutCenter: ['50%', '45%'], layoutSize: '86%' } : base;
    const ufs = porUfFiltrado();
    const vs = Object.values(ufs).filter((a) => temValor(a, metrica)).map((a) => a[metrica]);
    // a UF filtrada fica destacada pela própria seleção do filtro (o 2º clique desmarca de verdade)
    mapa = montar(limpa('graf-mapa'), (t) => ({
      tooltip: { trigger: 'item', formatter: (p) => etiqueta(`${nomeUf[p.name]} (${p.name})`, '', ufs[p.name]) },
      visualMap: { ...limitesCor(vs), ...legenda, calculable: true,
        text: ['maior', 'menor'], inRange: { color: coresDe(metrica) }, textStyle: { color: t.muted }, formatter },
      series: [{ ...serieBase, selectedMode: false,
        data: Object.keys(ufs).map((uf) => {
          const tem = temValor(ufs[uf], metrica);
          const escolhida = uf === selUf.value;
          // com UF ou região filtrada, as de fora ficam esmaecidas
          const apagada = (selUf.value && !escolhida) || (selRegiao.value && regiaoDe[uf] !== selRegiao.value);
          return {
            name: uf, value: tem ? ufs[uf][metrica] : '-',  // UF sem deputado na seleção: cinza, fora da escala
            itemStyle: { ...(tem ? {} : { areaColor: t.grid }), ...(escolhida ? { borderColor: t.text, borderWidth: 2.5 } : {}),
                         ...(apagada ? { opacity: 0.3 } : {}) },
            label: { color: tem ? '#0F172A' : t.muted, fontWeight: escolhida ? 800 : tem ? 600 : 400, ...(apagada ? { opacity: 0.5 } : {}) },
          };
        }),
        itemStyle: { borderColor: t.surface, borderWidth: 1, areaColor: t.grid },
        emphasis: { label: { show: true, color: '#0F172A' }, itemStyle: { areaColor: t.warning } },
        // sigla da UF em preto nos dois temas: o fundo é sempre a cor viva da escala (verde/âmbar/vermelho),
        // onde o cinza do tema escuro sumia
        label: { show: true, fontSize: 10, fontWeight: 600, color: '#0F172A' } }],
    }), { tabela: { colunas: ['UF', ...COLUNAS_METRICAS], rolagem: true, ordenar: [0, 1, 2, 3, 4], ordemPadrao: ordemDaMetrica(metrica, 1),
                    linhas: Object.entries(ufs).map(([uf, a]) => [uf, ...celulasMetricas(a)]) },
          depois: (inst, t) => etiquetaUfSelecionada(inst, t, ufs) });
    // um toque no tablet (Chrome em modo computador) pode chegar como 2 cliques: o 1º filtra e redesenha
    // o mapa; o 2º caía no mapa novo e desmarcava a UF. Cliques a menos de 0,7 s do anterior são ignorados.
    mapa.instancia.on('click', (p) => {
      const agora = Date.now();
      if (agora - ultimoCliqueMapa < 700) return;
      ultimoCliqueMapa = agora;
      escolherUf(p.name);
    });
    desenharDestaques(Object.entries(ufs).map(([uf, a]) => ({ chave: uf, nome: `${nomeUf[uf]} (${uf}-${a.deputados})`, valor: temValor(a, metrica) ? a[metrica] : null, deputados: a.deputados })),
                      formatter, rotulo, metrica);
    return;
  }
  // modo região: cada UF recebe a cor da sua região (bordas internas na mesma cor "fundem" os estados);
  // os rótulos são etiquetas posicionadas no centro geográfico de cada região (scatter sobre o geo).
  const regs = porRegiao();
  const valorDe = Object.fromEntries(regs.map((r) => [r.regiao, temValor(r, metrica) ? r[metrica] : null]));
  const vs = Object.values(valorDe).filter((v) => v !== null);
  const [min, max] = vs.length ? [Math.min(...vs), Math.max(...vs)] : [0, 1];
  const resumoDe = Object.fromEntries(regs.map((r) => [r.regiao, r]));
  mapa = montar(limpa('graf-mapa'), (t) => {
    const hex = (c, alt) => (/^#[0-9a-f]{6}$/i.test(c) ? c : alt);
    const fundo = hex(t.grid, '#E2E8F0'); const texto = hex(t.text, '#0F172A');
    const cor = (v) => cor3(coresDe(metrica), max > min ? (v - min) / (max - min) : 1);
    const borda = (c) => misturar(c, texto, 0.18);
    const layout = { aspectScale: ASPECTO_BR, layoutCenter: ['50%', estreito ? '45%' : '50%'], layoutSize: estreito ? '86%' : '100%' };
    return {
      tooltip: { trigger: 'item' },
      // mesma legenda de cor do mapa por UF; age sobre a série do mapa (índice 0), então passar o mouse num
      // estado move a marca da legenda para o valor da região dele. Sem alças: os extremos vão no texto.
      visualMap: { ...limitesCor(vs), ...legenda, calculable: false, seriesIndex: 0,
        text: [`maior · ${formatter(max)}`, `menor · ${formatter(min)}`], inRange: { color: coresDe(metrica) }, textStyle: { color: t.muted }, formatter },
      // geo invisível e mudo, só como sistema de coordenadas das etiquetas (mesma posição e tamanho do mapa)
      geo: { map: 'BR', roam: false, nameProperty: 'sigla', ...layout, silent: true, z: 0,
        label: { show: false }, itemStyle: { areaColor: 'transparent', borderColor: 'transparent' } },
      series: [{
        type: 'map', map: 'BR', roam: false, nameProperty: 'sigla', ...layout, selectedMode: false, z: 2,
        label: { show: false }, emphasis: { disabled: true },
        tooltip: { formatter: (p) => { const r = regiaoDe[p.name]; return etiqueta(r, ` (${REGIOES[r].join(', ')})`, resumoDe[r]); } },
        // cada UF leva o valor da sua região (a cor vem da legenda); bordas na cor da região "fundem" os estados
        data: Object.keys(regiaoDe).map((uf) => {
          const v = valorDe[regiaoDe[uf]]; const c = v === null ? fundo : cor(v);
          // região filtrada: as demais ficam esmaecidas
          const apagada = selRegiao.value && regiaoDe[uf] !== selRegiao.value;
          // contorno dos estados (na cor do fundo do card, como no modo por UF), para ver quais UFs formam cada
          // região: em todas, sem filtro de região; com filtro, só na escolhida (as demais, esmaecidas, ficam
          // com as bordas "fundidas" na cor da região)
          const escolhida = !selRegiao.value || regiaoDe[uf] === selRegiao.value;
          return { name: uf, value: v === null ? '-' : v,
                   itemStyle: { ...(v === null ? { areaColor: fundo } : {}), opacity: apagada ? 0.3 : 1,
                                ...(escolhida ? { borderColor: t.surface, borderWidth: 1.2 } : { borderColor: borda(c), borderWidth: 0.5 }) } };
        }),
      }, {
        type: 'scatter', coordinateSystem: 'geo', symbolSize: 1, itemStyle: { color: 'transparent' }, z: 5,
        tooltip: { formatter: (p) => etiqueta(p.name, ` (${REGIOES[p.name].join(', ')})`, resumoDe[p.name]) },
        data: Object.entries(CENTRO_REGIAO).map(([r, coord]) => ({
          name: r, value: [...coord, valorDe[r]],
          ...(r === selRegiao.value ? { label: { borderColor: t.text, borderWidth: 2 } } : {}),
        })),
        label: {
          show: true, position: 'inside', formatter: (p) => `{r|${p.name}}\n{v|${formatter(p.value[2])}}\n{d|${fmt.num(resumoDe[p.name].deputados)} dep.}`,
          backgroundColor: t.surface, borderColor: t.border, borderWidth: 1, borderRadius: 8, padding: [6, 10],
          shadowColor: 'rgba(15,23,42,.18)', shadowBlur: 6, align: 'center', lineHeight: 18,
          rich: { r: { fontWeight: 700, fontSize: 13, color: t.text, align: 'center' },
                  v: { fontSize: 13, color: t.accent, fontWeight: 700, align: 'center' },
                  d: { fontSize: 11, color: t.muted, align: 'center' } },
        },
      }],
    };
  }, { tabela: { colunas: ['Região', 'UFs', ...COLUNAS_METRICAS], ordenar: [0, 2, 3, 4, 5], ordemPadrao: ordemDaMetrica(metrica, 2),
                 linhas: regs.map((r) => [r.regiao, REGIOES[r.regiao].join(', '), ...celulasMetricas(r)]) } });
  // clique num estado (geo) ou na etiqueta (scatter) filtra a página pela região; mesmo anti-duplo-toque do modo UF
  mapa.instancia.on('click', (p) => {
    const r = REGIOES[p.name] ? p.name : regiaoDe[p.name];  // etiqueta (região) ou estado (UF)
    if (!REGIOES[r]) return;
    const agora = Date.now();
    if (agora - ultimoCliqueMapa < 700) return;
    ultimoCliqueMapa = agora;
    escolherRegiao(r);
  });
  desenharDestaques(regs.map((r) => ({ chave: r.regiao, nome: `${r.regiao} (${r.deputados})`, valor: valorDe[r.regiao], deputados: r.deputados })), formatter, rotulo, metrica);
}

// célula da tabela que mostra o texto formatado e ordena pelo número; posição no ranking (1º, 2º…)
const cel = (valor, f) => ({ texto: f(valor), valor: valor ?? 0 });
const posicao = (i) => `${i + 1}º`;

// Top 15 (padrão de todos os rankings do painel)
const QTD_RANKING = 15;
function desenharRanking() {
  ranking?.instancia.dispose();
  const el = limpa('graf-ranking');
  const top = deps.filter(passa).slice(0, QTD_RANKING);
  ranking = montar(el, (t) => {
    const op = barras({
      gradiente: 'invertido', categorias: top.map((d) => `${d.nome} (${d.sigla_partido}-${d.sigla_uf})`), horizontal: true, rotulo: true, formatter: fmt.num1,
      series: [{ name: 'Score de atividade', data: top.map((d) => d.score_atividade) }],
    })(t);
    // enquadramento: eixo até 100 (o score vai de 0 a 100) e margens laterais justas ao rótulo "97,0"
    op.grid = { ...op.grid, left: 0, right: 44, bottom: 4 };
    op.xAxis = { ...op.xAxis, ...eixoAte(100, 5), axisLabel: { ...op.xAxis.axisLabel, showMaxLabel: true } };  // 0, 20 … 100
    // média de todos os deputados do filtro (não só dos 15 do topo)
    linhaMedia(op, mediaDe(deps.filter(passa).map((d) => d.score_atividade)), t, { formatter: fmt.num1 });
    return op;
  }, { rotulosDentro: true, tabela: { colunas: ['Posição', 'Deputado', 'Partido', 'UF', 'Score de atividade'], rolagem: true, ordenar: [1, 2, 3, 4],
                                      // todos os deputados do filtro (não só os 15 das barras)
                                      linhas: deps.filter(passa).map((d, i) => [posicao(i), d.nome, d.sigla_partido, d.sigla_uf, cel(d.score_atividade, fmt.num1)]) } });
}

// Gastos da cota (mesmo critério do mapa para gasto: maior = vermelho), respeitando partido e UF
let gastoPartido; let gastoDeputado;
function desenharGastos() {
  const ls = deps.filter(passa);
  const porPartido = new Map();
  for (const d of ls) porPartido.set(d.sigla_partido, (porPartido.get(d.sigla_partido) || 0) + (d.gasto_total || 0));
  const todosPartidos = [...porPartido].sort((a, b) => b[1] - a[1]);  // a tabela traz todos
  const partidos = todosPartidos.slice(0, 15);  // Top 15 partidos
  const qtd = (sigla) => ls.filter((d) => d.sigla_partido === sigla).length;
  // % do gasto total dos deputados filtrados, entre parênteses ao lado de cada barra (padrão dos projetos/setores)
  const total = ls.reduce((t, d) => t + (d.gasto_total || 0), 0);
  const pct = (v) => fmt.pct2(total ? (100 * v) / total : 0);  // 2 casas: no Top 15 por deputado, os valores ficam abaixo de 1%
  const comPct = (op, maior, marcas = 4) => {
    op.series[0].label = { ...op.series[0].label, formatter: (x) => `${fmt.brl(x.value)} (${pct(x.value)})` };
    // enquadramento: nomes encostados à esquerda, eixo até o maior valor e margem direita justa ao rótulo
    op.grid = { ...op.grid, left: 0, right: 124 };
    op.xAxis = { ...op.xAxis, ...eixoAte(maior, marcas), axisLabel: { ...op.xAxis.axisLabel, showMaxLabel: true } };
    return op;
  };
  gastoPartido = montar(limpa('graf-gasto-partido'), (t) => {
    const op = comPct(barras({ categorias: partidos.map(([p]) => p), horizontal: true, rotulo: true, formatter: fmt.brl, gradiente: true,
                               series: [{ name: 'Gasto da cota', data: partidos.map(([, v]) => Math.round(v)) }] })(t), partidos[0]?.[1]);
    // nome do partido com o nº de deputados (a categoria continua só a sigla, usada no tooltip)
    op.yAxis.axisLabel = { ...op.yAxis.axisLabel, formatter: (p) => `${p} (${fmt.num(qtd(p))})` };
    linhaMedia(op, mediaDe([...porPartido.values()]), t, { formatter: fmt.brl });  // média de todos os partidos
    op.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (ps) => `<b>${fmt.escapar(ps[0].name)}</b><br>Gasto: ${fmt.brlCheio(ps[0].value)} (${pct(ps[0].value)} do total)<br>${fmt.num(qtd(ps[0].name))} deputados · ${fmt.brl(ps[0].value / qtd(ps[0].name))} por deputado` };
    return op;
  }, { rotulosDentro: true, tabela: { colunas: ['Posição', 'Partido', 'Deputados', 'Gasto da cota', '% do total'], rolagem: true, ordenar: [1, 2, 3],
                                      linhas: todosPartidos.map(([p, v], i) => [posicao(i), p, qtd(p), cel(v, fmt.brlCheio), pct(v)]) } });
  const todosDeps = [...ls].sort((a, b) => (b.gasto_total || 0) - (a.gasto_total || 0));  // a tabela traz todos
  const top = todosDeps.slice(0, 15);
  gastoDeputado = montar(limpa('graf-gasto-deputado'), (t) => {
    const op = comPct(barras({
      categorias: top.map((d) => `${d.nome} (${d.sigla_partido}-${d.sigla_uf})`), horizontal: true, rotulo: true, formatter: fmt.brl,
      gradiente: true, series: [{ name: 'Gasto da cota', data: top.map((d) => Math.round(d.gasto_total || 0)) }],
    })(t), top[0]?.gasto_total, 3);
    linhaMedia(op, mediaDe(ls.map((d) => d.gasto_total || 0)), t, { formatter: fmt.brl });  // média de todos os deputados do filtro
    op.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (ps) => `<b>${fmt.escapar(ps[0].name)}</b><br>Gasto: ${fmt.brlCheio(ps[0].value)} (${pct(ps[0].value)} do total dos ${fmt.num(ls.length)} deputados)` };
    return op;
  }, { rotulosDentro: true, tabela: { colunas: ['Posição', 'Deputado', 'Partido', 'UF', 'Gasto da cota', '% do total'], rolagem: true, ordenar: [1, 2, 3, 4],
                                      linhas: todosDeps.map((d, i) => [posicao(i), d.nome, d.sigla_partido, d.sigla_uf, cel(d.gasto_total, fmt.brlCheio), pct(d.gasto_total || 0)]) } });
}

// Top 15 deputados por projetos apresentados (autor principal; mesmo critério do gráfico por partido na
// página de Proposições), respeitando os filtros de partido e UF; o tooltip mostra os temas principais
let projetosDeputado;
function desenharProjetosDeputado() {
  const porDep = {};
  for (const r of projetosPartido) {
    const a = (porDep[r.id_deputado] ??= { total: 0, temas: {} });
    a.total += r.qtd; a.temas[r.tema] = (a.temas[r.tema] || 0) + r.qtd;
  }
  const todosAutores = deps.filter((d) => passa(d) && porDep[d.id_deputado])
    .sort((a, b) => porDep[b.id_deputado].total - porDep[a.id_deputado].total || a.nome.localeCompare(b.nome));  // a tabela traz todos
  const top = todosAutores.slice(0, 15);
  // % do total de projetos de todos os deputados do filtro (não só dos 15), com 2 casas
  const totalProj = deps.filter((d) => passa(d) && porDep[d.id_deputado]).reduce((t, d) => t + porDep[d.id_deputado].total, 0);
  const pctProj = (v) => fmt.pct2(totalProj ? (100 * v) / totalProj : 0);
  const el = limpa('graf-projetos-deputado');
  // nota só quando os autores do lote aparecem no ranking filtrado
  const ids = new Set(top.map((d) => d.id_deputado));
  notaDivergencia(el, textoLotes(lotes.filter((l) => ids.has(l.id_deputado))));
  if (!top.length) { el.innerHTML = vazio(); return; }
  projetosDeputado = montar(el, (t) => {
    const op = barras({ categorias: top.map((d) => `${d.nome} (${d.sigla_partido}-${d.sigla_uf})`), horizontal: true, rotulo: true,
                        gradiente: 'invertido', series: [{ name: 'Projetos', data: top.map((d) => porDep[d.id_deputado].total) }] })(t);
    op.series[0].label = { ...op.series[0].label, formatter: (x) => `${fmt.num(x.value)} (${pctProj(x.value)})` };
    // enquadramento: eixo termina no maior valor (sem a sobra até a próxima marca) e margem direita justa ao
    // rótulo mais longo ("536 (19,51%)"); a esquerda encosta nos nomes
    op.grid = { ...op.grid, left: 0, right: 96 };
    op.xAxis = { ...op.xAxis, ...eixoAte(porDep[top[0].id_deputado].total, 6), axisLabel: { ...op.xAxis.axisLabel, showMaxLabel: true } };
    // média de projetos de todos os deputados do filtro (quem não apresentou conta como zero)
    linhaMedia(op, mediaDe(deps.filter(passa).map((d) => porDep[d.id_deputado]?.total || 0)), t, { formatter: fmt.num1 });
    op.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (xs) => {
      const d = top[xs[0].dataIndex]; const a = porDep[d.id_deputado];
      const temas = Object.entries(a.temas).sort((x, y) => y[1] - x[1]).slice(0, 3)
        .map(([tema, n]) => `${fmt.escapar(tema)}: ${fmt.num(n)}`).join('<br>');
      return `<b>${fmt.escapar(d.nome)}</b> (${fmt.escapar(d.sigla_partido)}-${fmt.escapar(d.sigla_uf)})<br>Projetos: <b>${fmt.num(a.total)}</b> (${pctProj(a.total)} do total)<br><i>Principais temas</i><br>${temas}`;
    } };
    return op;
  }, { rotulosDentro: true, tabela: { colunas: ['Posição', 'Deputado', 'Partido', 'UF', 'Projetos', '% do total'], rolagem: true, ordenar: [1, 2, 3, 4],
                                      linhas: todosAutores.map((d, i) => [posicao(i), d.nome, d.sigla_partido, d.sigla_uf, porDep[d.id_deputado].total, pctProj(porDep[d.id_deputado].total)]) } });
}

// Bancadas: quantos deputados em exercício cada partido e cada estado têm (Top 15), respeitando os filtros
// do painel; mesmo padrão dos rankings (maior = verde, rótulo com a % do total, média de todos e tabela)
let bancadaPartido; let bancadaUf;
function desenharBancadas() {
  const ls = deps.filter(passa);
  const pct = (v) => fmt.pct2(ls.length ? (100 * v) / ls.length : 0);
  const contar = (chave) => {
    const m = new Map();
    for (const d of ls) m.set(d[chave], (m.get(d[chave]) || 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
  };
  const grafico = (id, todos, nome, rotuloCat) => {
    const top = todos.slice(0, 15);
    const el = limpa(id);
    if (!top.length) { el.innerHTML = vazio(); return null; }
    return montar(el, (t) => {
      const op = barras({ gradiente: 'invertido', categorias: top.map(([k]) => rotuloCat(k)), horizontal: true, rotulo: true,
                          series: [{ name: 'Deputados', data: top.map(([, v]) => v) }] })(t);
      op.series[0].label = { ...op.series[0].label, formatter: (x) => `${fmt.num(x.value)} (${pct(x.value)})` };
      op.grid = { ...op.grid, left: 0, right: 96 };
      op.xAxis = { ...op.xAxis, ...eixoAte(top[0][1], 5), axisLabel: { ...op.xAxis.axisLabel, showMaxLabel: true } };
      linhaMedia(op, mediaDe(todos.map(([, v]) => v)), t, { formatter: fmt.num1 });  // média de todos (não só dos 15)
      op.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: (ps) => `<b>${fmt.escapar(ps[0].name)}</b><br>Deputados: <b>${fmt.num(ps[0].value)}</b> (${pct(ps[0].value)} dos ${fmt.num(ls.length)} da seleção)` };
      return op;
      // a tabela traz todos (não só os 15 das barras), numa caixa com rolagem
    }, { rotulosDentro: true, tabela: { colunas: ['Posição', nome, 'Deputados', '% do total'], rolagem: true, ordenar: [1, 2],
                                        linhas: todos.map(([k, v], i) => [`${i + 1}º`, rotuloCat(k), v, pct(v)]) } });
  };
  bancadaPartido = grafico('graf-bancada-partido', contar('sigla_partido'), 'Partido', (p) => p);
  bancadaUf = grafico('graf-bancada-uf', contar('sigla_uf'), 'Estado', (uf) => `${nomeUf[uf]} (${uf})`);
}

function perfil(d) {
  abrirDrawer(`<div class="person"><img class="avatar" style="width:72px;height:72px" src="${fmt.escapar(d.url_foto)}" alt="" loading="lazy">
    <div><h2>${fmt.escapar(d.nome)}</h2><p class="muted">${fmt.escapar(d.sigla_partido)} · ${fmt.escapar(d.sigla_uf)}</p></div></div>
    <h3>Atividade</h3><dl class="kv">
      <dt>Score de atividade</dt><dd>${fmt.num1(d.score_atividade)} / 100</dd>
      <dt>Autorias</dt><dd>${fmt.num(d.autorias)} proposições</dd>
      <dt>Presença em votações</dt><dd>${fmt.pct(d.presenca_votacoes_pct)} das nominais do Plenário</dd>
      <dt>Presenças em eventos</dt><dd>${fmt.num(d.presencas_eventos)}</dd>
      <dt>Discursos</dt><dd>${fmt.num(d.discursos)}</dd></dl>
    <h3>Comportamento nas votações</h3><dl class="kv">
      <dt>Votos registrados</dt><dd>${fmt.num(d.votos)}</dd>
      <dt>Fidelidade ao partido</dt><dd>${fmt.pct(d.fidelidade_pct)}</dd>
      <dt>Governismo</dt><dd>${fmt.pct(d.governismo_pct)}</dd></dl>
    <h3>Articulação e gastos</h3><dl class="kv">
      <dt>Frentes parlamentares</dt><dd>${fmt.num(d.qtd_frentes)}</dd>
      <dt>Órgãos (atuais)</dt><dd>${fmt.num(d.qtd_orgaos)}</dd>
      <dt>Cota parlamentar</dt><dd>${fmt.brlCheio(d.gasto_total)} no período carregado</dd></dl>
    <p><a href="https://www.camara.leg.br/deputados/${d.id_deputado}" target="_blank" rel="noopener">Perfil na Câmara<span class="sr-only"> (abre em nova aba)</span></a></p>`, d.nome);
}

// grade ordenada pela métrica do mapa (maior primeiro); "Deputados" (contagem por UF) não existe por deputado:
// vira a coluna "Deputados na UF" = quantos deputados da seleção (filtro de partido) a UF dele tem, como no mapa
const COLUNA_DA_METRICA = { score_atividade_medio: 'score_atividade', gasto_por_deputado: 'gasto_total',
  presenca_votacoes_media: 'presenca_votacoes_pct', deputados: 'deputados_uf' };
let bancadaCache = { chave: null, porUf: {} };
const deputadosNaUf = (uf) => {
  if (bancadaCache.chave !== selPartido.value) {
    const porUf = {};
    for (const d of doPartido()) porUf[d.sigla_uf] = (porUf[d.sigla_uf] || 0) + 1;
    bancadaCache = { chave: selPartido.value, porUf };
  }
  return bancadaCache.porUf[uf] || 0;
};
const ordenarPelaMetrica = () => tabela?.ordenarPor(COLUNA_DA_METRICA[selMetrica.value]);

function desenharTabela() {
  if (tabela) { tabela.atualizar(); return; }
  tabela = new Tabela(document.getElementById('tabela-deputados'), {
    linhas: deps, nomeCsv: 'deputados', filtroExtra: passa, aoClicar: perfil,
    colunas: [
      { chave: 'nome', titulo: 'Deputado', render: (d) => `<span class="person"><img class="avatar" src="${fmt.escapar(d.url_foto)}" alt="" loading="lazy" width="36" height="36">${fmt.escapar(d.nome)}</span>` },
      { chave: 'sigla_partido', titulo: 'Partido' },
      { chave: 'sigla_uf', titulo: 'UF' },
      { chave: 'deputados_uf', titulo: 'Deputados na UF', num: true, valor: (d) => deputadosNaUf(d.sigla_uf) },
      { chave: 'score_atividade', titulo: 'Score', num: true, render: (d) => fmt.num1(d.score_atividade) },
      { chave: 'autorias', titulo: 'Autorias', num: true },
      { chave: 'presenca_votacoes_pct', titulo: 'Presença', num: true, render: (d) => fmt.pct(d.presenca_votacoes_pct) },
      { chave: 'fidelidade_pct', titulo: 'Fidelidade', num: true, render: (d) => fmt.pct(d.fidelidade_pct) },
      { chave: 'gasto_total', titulo: 'Cota (R$)', num: true, render: (d) => fmt.brl(d.gasto_total) },
    ],
  });
  ordenarPelaMetrica();
}

function aplicar() {
  estado.gravar({ partidos: selPartido.value ? [selPartido.value] : [], regioes: selRegiao.value ? [selRegiao.value] : [],
                  ufs: selUf.value ? [selUf.value] : [] });
  desenharMapa(); desenharBancadas(); desenharRanking(); desenharProjetosDeputado(); desenharGastos(); desenharTabela();
}
selPartido.addEventListener('change', aplicar);
selUf.addEventListener('change', () => {
  if (selUf.value) desligarRegiao();
  aplicar();
});
selRegiao.addEventListener('change', () => {
  if (selRegiao.value && selUf.value && regiaoDe[selUf.value] !== selRegiao.value) selUf.value = '';
  aplicar();
});
selMetrica.addEventListener('change', () => { desenharMapa(); ordenarPelaMetrica(); });

await seguro(document.getElementById('graf-mapa'), desenharMapa);
await seguro(document.getElementById('graf-bancada-partido'), desenharBancadas);
await seguro(document.getElementById('graf-ranking'), desenharRanking);
await seguro(document.getElementById('graf-projetos-deputado'), desenharProjetosDeputado);
await seguro(document.getElementById('graf-gasto-partido'), desenharGastos);
await seguro(document.getElementById('tabela-deputados'), desenharTabela);
