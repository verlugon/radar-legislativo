// Operação e Qualidade: execuções, banco, cobertura, funil, rejeições e custos de IA.
import { iniciar, seguro } from '../app.374d04dd59.js';
import { dados } from '../data.4fb3031e8e.js';
import { barras, corGradiente, GRADIENTE, montar, rosca, linhaMedia, mediaDe, celula, posicao } from '../charts.d121b2632f.js';
import { badgeStatus, Tabela } from '../ui.80653d3471.js';
import * as fmt from '../format.8856358c75.js';

const m = await iniciar();
const limpa = (id) => { const el = document.getElementById(id); el.classList.remove('skeleton'); return el; };
// gráfico e tabela mostram só as últimas 30 execuções (o conjunto vem em ordem crescente e traz até 60)
const ops = (await dados('operacao')).slice(-30);
// cores das camadas do medalhão, próximas dos metais (bronze, prata, ouro); ops em grafite neutro
const COR_CAMADA = { bronze: '#B87333', silver: '#A8A9AD', gold: '#F2C200', ops: '#475569' };

await seguro(document.getElementById('graf-execucoes'), async () => {
  // rótulo no topo de cada barra (duração em minutos); eixo em minutos "redondos" (antes: 83, 167, 250…)
  const min = (s) => `${fmt.num(Math.round(s / 60))} min`;
  const maiorMin = Math.max(...ops.map((e) => e.duracao_s / 60), 1);
  const passo = [10, 20, 30, 60, 120].find((p) => maiorMin / p <= 5) || 120;
  montar(limpa('graf-execucoes'), (t) => {
    const op = barras({
      categorias: ops.map((e) => `#${e.id_execucao}`), formatter: min, rotulo: true,
      series: [{ name: 'Duração', data: ops.map((e) => ({ value: e.duracao_s, itemStyle: { color: { success: t.positive, partial: t.warningChart, failed: t.negative }[e.status] || t.muted } })) }],
    })(t);
    op.yAxis = { ...op.yAxis, interval: passo * 60, max: Math.ceil(maiorMin / passo) * passo * 60 };
    // barras e rótulos numa camada acima da linha da média (ela cruzava o rótulo "68 min"); fundo da cor
    // do cartão no rótulo para a linha passar por trás do texto
    op.series[0].zlevel = 1;
    op.series[0].label = { ...op.series[0].label, backgroundColor: t.surface, padding: [1, 3], borderRadius: 3 };
    linhaMedia(op, mediaDe(ops.map((e) => e.duracao_s)), t, { eixo: 'y', formatter: min, legenda: true });  // duração média das execuções
    // legenda das cores de status (só os que aparecem), antes da média: séries vazias só para a legenda
    const STATUS = [['success', 'Sucesso', t.positive], ['partial', 'Parcial', t.warningChart], ['failed', 'Falha', t.negative]]
      .filter(([s]) => ops.some((e) => e.status === s));
    for (const [, nome, cor] of STATUS) {
      op.series.push({ name: nome, type: 'line', data: ops.map(() => null), symbol: 'none', silent: true, tooltip: { show: false }, itemStyle: { color: cor } });
    }
    // à direita, na linha do subtítulo, logo abaixo do "O que é?" (o gráfico sobe em tela larga; 13/12/2026)
    op.legend = { ...op.legend, left: 'auto', right: 0, selectedMode: false,
      data: [...STATUS.map(([, nome, cor]) => ({ name: nome, icon: 'roundRect', itemStyle: { color: cor } })), ...(op.legend?.data || [])] };
    return op;
  }, { tabela: { colunas: ['Execução', 'Modo', 'Status', 'Duração (min)'], linhas: ops.map((e) => [e.id_execucao, e.modo, e.status, Math.round(e.duracao_s / 60)]) } });
});

/**
 * Rosca com os rótulos por fora, um por canto (usada no Uso do banco e na Confiança semântica).
 * itens: [{ nome, valor, cor }] na ordem em que a rosca é desenhada (começa no alto, sentido horário);
 * rotuloValor(v) formata o valor; centro = [texto, subtexto]; legenda = ordem da lista no modo estreito.
 * Com até 2 rótulos de cada lado: um em cima e outro embaixo do anel. Com mais, `cantos` diz o canto de
 * cada item ('TL', 'TR', 'BL', 'BR'): os rótulos do mesmo canto ficam empilhados (o da fatia mais central
 * mais longe do anel) e a linha-guia sai do ponto da fatia mais perto daquele canto, sem cruzar o anel.
 */
/** Legenda do degradê ("menor ▬ maior") igual à dos rankings: o visualMap do ECharts, que também pinta as
 *  fatias pela quantidade e mostra o marcador (a "bolinha") que corre pela escala ao passar o mouse numa fatia.
 *  No modo largo fica embaixo, no meio, entre os rótulos dos cantos de baixo; no estreito (celular) fica
 *  escondido: a lista de faixas embaixo já traz a cor e o número de cada uma. */
function legendaEscala(t, largo, valores) {
  const min = Math.min(...valores); const max = Math.max(...valores);
  return { visualMap: [{ id: 'escala', type: 'continuous', show: largo, seriesIndex: 0, dimension: 'value',
    min: max > min ? min : max - 1, max, calculable: false, hoverLink: true, orient: 'horizontal', left: 'center', bottom: 4,
    itemWidth: 10, itemHeight: 90, text: ['maior', 'menor'], textGap: 6, textStyle: { color: t.muted, fontSize: 11 },
    inRange: { color: [...GRADIENTE].reverse() } }] };  // maior = verde, como nos rankings
}

function roscaRotulada(id, { itens, rotuloValor, centro, legenda = itens.map((x) => x.nome), larguraNome = 64, tooltip, tabela, cantos, escala = false }) {
  const total = itens.reduce((a, x) => a + x.valor, 0);
  const pcts = fmt.pctsExatos(itens.map((x) => x.valor));
  const porNome = Object.fromEntries(itens.map((x, i) => [x.nome, i]));
  const PASSO_LINHA = 20;  // distância entre rótulos empilhados
  // lado (direita/esquerda) e posição vertical de cada fatia, pelo ângulo do meio dela (início no alto,
  // sentido horário); em cada lado os rótulos ocupam as mesmas "linhas", de cima para baixo
  const lados = (() => {
    let acc = 0;
    const faixas = itens.map((x) => { const ini = acc; acc += x.valor / total; return [ini, acc]; });  // em voltas
    const meios = faixas.map(([a, b]) => ((a + b) / 2) * 2 * Math.PI);
    if (cantos) {
      // ângulo da âncora: o ponto da fatia mais perto do meio do quadrante do canto (início no alto, horário)
      const MEIO = { TR: 0.125, BR: 0.375, BL: 0.625, TL: 0.875 };
      const ancora = faixas.map(([a, b], i) => {
        const folga = Math.min(0.004, (b - a) / 2);
        return Math.min(b - folga, Math.max(a + folga, MEIO[cantos[i]])) * 2 * Math.PI;
      });
      const conta = (t) => Math.max(1, ...['L', 'R'].map((l) => cantos.filter((c) => c === t + l).length));
      // em cima, os dois cantos começam na mesma linha (a mais alta); embaixo, na linha junto ao anel
      const banda = {};
      for (const c of Object.keys(MEIO)) {
        const doCanto = itens.map((_, i) => i).filter((i) => cantos[i] === c)
          .sort((a, b) => Math.abs(Math.sin(ancora[a])) - Math.abs(Math.sin(ancora[b])));
        const emCima = c[0] === 'T';
        doCanto.forEach((i, k) => {
          banda[i] = { emCima, recuo: emCima ? conta('T') - 1 - k : doCanto.length - 1 - k };
        });
      }
      return { empilhado: true, banda, extraCima: conta('T') - 1, extraBaixo: conta('B') - 1, meios: ancora,
               direita: Object.fromEntries(cantos.map((c, i) => [i, c[1] === 'R'])) };
    }
    const pos = meios.map((m, i) => ({ i, direita: Math.sin(m) >= 0, altura: -Math.cos(m) }));
    const linha = {};
    for (const lado of [true, false]) {
      pos.filter((x) => x.direita === lado).sort((a, b) => a.altura - b.altura).forEach((x, k) => { linha[x.i] = k; });
    }
    const n = Math.max(...[true, false].map((lado) => pos.filter((x) => x.direita === lado).length));
    const direita = Object.fromEntries(pos.map((x) => [x.i, x.direita]));
    return { linha, n, empilhado: false, direita, meios };
  })();
  // largura do rótulo de uma linha ("silver  23,23%  0,49 GB"): nome em negrito 13 px, o resto em 12 px
  const medidor = document.createElement('canvas').getContext('2d');
  const larguraRotulo = (texto) => {
    const fam = getComputedStyle(document.body).fontFamily;
    const [nome, ...resto] = String(texto).replace(/\{\w+\|([^}]*)\}/g, '$1').split('  ');  // sem as marcas {n|…}
    medidor.font = `700 13px ${fam}`; const a = medidor.measureText(nome).width;
    medidor.font = `12px ${fam}`; return a + medidor.measureText(`  ${resto.join('  ')}`).width;
  };
  // Dois arranjos, escolhidos pela largura do card (e refeitos ao redimensionar):
  // - largo: rótulos acima e abaixo do anel, numa linha só (nome · % · valor): os da esquerda junto à
  //   borda esquerda, os da direita junto à direita; linhas-guia curtas, sem cruzar o anel;
  // - estreito (celular, < 320 px): rosca em cima e, embaixo, a lista nome · valor · %.
  const arranjo = (t, largo, w = 0, h = 0) => {
    if (!largo) {
      // anel no espaço que sobra acima da lista (22 px por item), para a lista nunca encostar no anel
      const livre = h - (itens.length * 22 + 16);
      const anel = { r: Math.max(40, Math.min(w * 0.36, livre / 2 - 6)), cy: Math.max(48, livre / 2) };
      return {
        legend: { show: true, orient: 'vertical', left: 'center', bottom: 4, itemGap: 10, itemWidth: 12, itemHeight: 12,
          icon: 'roundRect', selectedMode: false, data: legenda,
          formatter: (nome) => { const k = porNome[nome]; return `{n|${nome}}{v|${rotuloValor(itens[k].valor)} · ${pcts[k]}}`; },
          textStyle: { rich: { n: { width: larguraNome, fontWeight: 700, color: t.text, fontSize: 13 }, v: { color: t.muted, fontSize: 13 } } } },
        title: { top: h ? anel.cy - 22 : '29%' },
        series: [{ center: ['50%', h ? anel.cy : '36%'], radius: h ? [Math.round(anel.r * 0.66), anel.r] : ['42%', '64%'],
                   label: { show: false }, labelLine: { show: false }, labelLayout: null }],
      };
    }
    // anel o maior possível, deixando ~44 px acima e abaixo para as faixas de rótulos (mais, se empilhados)
    const extra = lados.empilhado ? PASSO_LINHA * (lados.extraCima + lados.extraBaixo) : 0;
    const r = Math.max(50, Math.min(w * 0.36, (h - 120 - extra) / 2));
    const cy = h / 2 + (lados.empilhado ? (PASSO_LINHA * (lados.extraCima - lados.extraBaixo)) / 2 : 0);
    const yTopo = cy - r - 30; const yBase = cy + r + 30;
    // linha 0 de cada lado = faixa de cima, a última = faixa de baixo (as do meio, se houver, entre as duas)
    const yDaLinha = (i) => {
      if (lados.empilhado) { const b = lados.banda[i]; return b.emCima ? yTopo - b.recuo * PASSO_LINHA : yBase + b.recuo * PASSO_LINHA; }
      const k = lados.linha[i];
      return lados.n === 1 ? yBase : yTopo + ((yBase - yTopo) * k) / (lados.n - 1);
    };
    return {
      legend: { show: false },
      title: { top: lados.empilhado ? cy - 22 : 'middle' },
      series: [{
        center: ['50%', lados.empilhado ? cy : '50%'], radius: [Math.round(r * 0.66), Math.round(r)],
        label: { show: true, position: 'outside', alignTo: 'none',
          formatter: (p) => `{n|${p.name}}  {p|${pcts[p.dataIndex]}}  {v|${rotuloValor(p.value)}}`,
          rich: { n: { fontWeight: 700, color: t.text, fontSize: 13 }, p: { color: t.text, fontSize: 12 }, v: { color: t.muted, fontSize: 12 } } },
        labelLine: { show: true, smooth: false, lineStyle: { color: t.muted } },
        labelLayout: (p) => {
          const i = p.dataIndex; const direita = lados.direita[i];
          const y = yDaLinha(i); const emCima = y < cy;
          // linha-guia: sai do meio da fatia, vai na vertical (por fora do anel) até a borda do rótulo e,
          // se a fatia estiver mais para o centro que o rótulo, segue na horizontal até a ponta dele
          const m = lados.meios[i]; const cx = w / 2;
          const x1 = cx + (r + 3) * Math.sin(m); const y1 = cy - (r + 3) * Math.cos(m);
          const yBorda = emCima ? y + 10 : y - 10;
          const larg = larguraRotulo(p.text);
          const ponta = direita ? w - 8 - larg : 8 + larg;  // ponta do rótulo voltada para o centro
          const x3 = direita ? Math.max(x1, ponta) : Math.min(x1, ponta);  // fatia sob o rótulo: só a vertical
          return { x: direita ? w - 8 : 8, y, align: direita ? 'right' : 'left', verticalAlign: 'middle',
                   labelLinePoints: [[x1, y1], [x1, yBorda], [x3, yBorda]] };
        },
      }],
    };
  };
  let largoAtual = null;
  montar(limpa(id), (t) => {
    largoAtual = null;
    const op = rosca({ itens: itens.map((x) => ({ name: x.nome, value: x.valor, itemStyle: x.cor ? { color: x.cor } : undefined })),
                       formatter: rotuloValor })(t);
    op.series[0].avoidLabelOverlap = false;  // a posição dos rótulos é a das linhas acima
    op.title = { text: centro[0], subtext: centro[1], left: 'center', top: '29%', itemGap: 4,
      textStyle: { fontSize: 18, fontWeight: 700, color: t.text }, subtextStyle: { color: t.muted, fontSize: 12 } };
    if (tooltip) op.tooltip = { trigger: 'item', formatter: (p) => tooltip(p, pcts[p.dataIndex]) };
    const a = arranjo(t, false);
    op.legend = a.legend; op.series[0] = { ...op.series[0], ...a.series[0] };
    if (escala) Object.assign(op, legendaEscala(t, false, itens.map((x) => x.valor)));  // o modo largo liga a legenda depois
    return op;
  }, {
    tabela,
    // depois do desenho e a cada redimensionamento: no modo largo o raio acompanha a largura
    depois: (inst, t) => {
      const largo = inst.getWidth() >= 320;
      // uma atualização só: dentro do evento 'finished' o ECharts ignora um segundo setOption seguido
      const op = {};
      if (largo || largo !== largoAtual) { largoAtual = largo; Object.assign(op, arranjo(t, largo, inst.getWidth(), inst.getHeight())); }
      if (escala) Object.assign(op, legendaEscala(t, largo, itens.map((x) => x.valor)));
      if (Object.keys(op).length) inst.setOption(op);
    },
  });
}

await seguro(document.getElementById('graf-banco'), async () => {
  const lidos = await dados('tamanho_schemas');
  // ops (a camada pequena) primeiro: a rosca começa no alto e vai no sentido horário, então ops e bronze
  // ficam à direita e gold e silver à esquerda — dois rótulos de cada lado
  const tam = [...lidos.filter((s) => s.schema === 'ops'), ...lidos.filter((s) => s.schema !== 'ops')];
  const totalMb = tam.reduce((a, s) => a + s.tamanho_mb, 0);
  // acima de 400 MB, em GB com 2 casas (1 GB = 1.024 MB, como o PostgreSQL); abaixo, em MB
  const tamanho = (mb) => (mb > 400
    ? `${(mb / 1024).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} GB`
    : `${fmt.num1(mb)} MB`);
  roscaRotulada('graf-banco', {
    itens: tam.map((s) => ({ nome: s.schema, valor: s.tamanho_mb, cor: COR_CAMADA[s.schema] })),
    rotuloValor: tamanho, centro: [tamanho(totalMb), 'total'], legenda: lidos.map((s) => s.schema),
    tabela: { colunas: ['Schema', 'Tabelas', 'MB'], linhas: lidos.map((s) => [s.schema, s.tabelas, fmt.num1(s.tamanho_mb)]) },
  });
});

// Confiança semântica: faixas da similaridade de cosseno entre a proposição e o tema que a IA escolheu;
// abaixo de 30% (limiar) a proposição vai para "Outros"
await seguro(document.getElementById('graf-confianca'), async () => {
  const fx = (await dados('confianca_ia')).sort((a, b) => a.ordem - b.ordem);
  const total = fx.reduce((a, d) => a + d.qtd, 0);
  const nota = { '< 30%': 'abaixo do limiar: vai para "Outros"', '≥ 60%': 'muito parecida com o tema' };
  const [menor, maior] = [Math.min(...fx.map((d) => d.qtd)), Math.max(...fx.map((d) => d.qtd))];
  roscaRotulada('graf-confianca', {
    // cor pela quantidade, com o mesmo degradê dos rankings (maior = verde, menor = vermelho; azul→laranja no
    // modo daltônico) e a legenda "menor ▬ maior"
    itens: fx.map((d) => ({ nome: d.faixa, valor: d.qtd, cor: corGradiente(d.qtd, menor, maior, true) })), escala: true,
    // os 4 cantos do card ocupados, como no Uso do banco: < 30% e 30–40% em cima à direita, 40–50% embaixo à
    // direita, 50–60% embaixo à esquerda (alinhada com a 40–50%) e ≥ 60% em cima à esquerda
    cantos: fx.map((d) => ({ 1: 'TR', 2: 'TR', 3: 'BR', 4: 'BL', 5: 'TL' })[d.ordem]),
    rotuloValor: fmt.num, centro: [fmt.num(total), 'proposições'], larguraNome: 64,
    tooltip: (p, pct) => `<b>Similaridade ${fmt.escapar(p.name)}</b><br>${fmt.num(p.value)} proposições (${pct})`
      + (nota[p.name] ? `<br><span style="opacity:.75">${nota[p.name]}</span>` : ''),
    tabela: { colunas: ['Faixa de similaridade', 'Proposições', '% do total'],
              linhas: fx.map((d, i) => [d.faixa, celula(d.qtd), fmt.pctsExatos(fx.map((x) => x.qtd))[i]]), ordenar: [1] },
  });
});

// Cobertura dos endpoints: a grade nasce no HTML (build.py, grade_cobertura), sem deslocamento de layout.

await seguro(document.getElementById('graf-funil'), async () => {
  const f = await dados('funil_camadas');
  // média de registros por entidade na Gold (camada final); as médias de Bronze e Silver ficavam quase
  // iguais e os três rótulos se sobrepunham
  montar(limpa('graf-funil'), (t) => {
    const op = barras({
      categorias: f.map((d) => d.entidade),
      series: [{ name: 'Bronze', data: f.map((d) => d.bronze), itemStyle: { color: COR_CAMADA.bronze } },
               { name: 'Silver', data: f.map((d) => d.silver), itemStyle: { color: COR_CAMADA.silver } },
               { name: 'Gold', data: f.map((d) => d.gold), itemStyle: { color: COR_CAMADA.gold } }],
    })(t);
    linhaMedia(op, mediaDe(f.map((d) => d.gold)), t, { eixo: 'y', serie: 2, rotulo: 'média Gold', legenda: true });
    return op;
  }, { tabela: { colunas: ['Entidade', 'Bronze', 'Silver', 'Gold', 'Rejeitados'], linhas: f.map((d) => [d.entidade, d.bronze, d.silver, d.gold, d.rejeitados]) } });
});

// barras horizontais com o % do total entre parênteses (2 casas), no padrão dos demais painéis
function comPercentual(id, ls, formatter, nome, sufixo, eixo = formatter, casasPct = 2) {
  // conjunto completo: fecha 100,00% (ou 100,0000% com 4 casas); a parte que arredonda para zero vira "< 0,0001%"
  const minimo = `< ${(10 ** -casasPct).toFixed(casasPct).replace('.', ',')}%`;
  const pcts = fmt.pctsExatos(ls.map((d) => d[1]), casasPct).map((p, i) => (casasPct > 2 && /^0,0+%$/.test(p) && ls[i][1] !== null ? minimo : p));
  montar(limpa(id), (t) => {
    const op = barras({ gradiente: true, categorias: ls.map((d) => d[0]), horizontal: true, rotulo: true, formatter, series: [{ name: nome, data: ls.map((d) => d[1]) }] })(t);
    // barras muito pequenas: valor em destaque (cor do texto, negrito) e % em cinza, sobre um fundo da cor do
    // cartão para a linha da média passar por trás do texto; largura mínima para a barra não sumir
    op.series[0].label = { ...op.series[0].label, formatter: (x) => `{v|${formatter(x.value)}} {p|(${pcts[x.dataIndex]})}`,
      backgroundColor: t.surface, padding: [2, 4], borderRadius: 3,
      rich: { v: { color: t.text, fontWeight: 700, fontSize: 12 }, p: { color: t.muted, fontSize: 11 } } };
    op.series[0].barMinHeight = 3;
    op.xAxis = { ...op.xAxis, axisLabel: { ...op.xAxis.axisLabel, formatter: eixo } };  // eixo pode ser mais curto que o rótulo
    op.series[0].zlevel = 1;  // barras e rótulos numa camada acima: a linha da média passa por trás do texto
    op.grid = { ...op.grid, right: 120 };  // reserva para o rótulo de fora; ajustada depois do desenho (rotulosDentro)
    linhaMedia(op, mediaDe(ls.map((d) => d[1])), t, { formatter, legenda: true });
    op.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps) => `<b>${fmt.escapar(ps[0].name)}</b><br>${nome}: <b>${formatter(ps[0].value)}</b> (${pcts[ps[0].dataIndex]} ${sufixo})` };
    return op;
  }, {
    tabela: { colunas: ['Posição', 'Item', nome, '% do total'], rolagem: true, ordenar: [1, 2],
              linhas: ls.map(([n, v], i) => [posicao(i), n, celula(v, formatter), pcts[i]]) },
    rotulosDentro: true,
  });
}

await seguro(document.getElementById('graf-qualidade'), async () => {
  const q = await dados('qualidade');
  const regras = new Map();
  for (const d of q) { const k = `${d.entidade} · ${d.regra}`; regras.set(k, (regras.get(k) || 0) + d.qtd); }
  const ls = [...regras.entries()].sort((a, b) => b[1] - a[1]);
  comPercentual('graf-qualidade', ls, fmt.num, 'Registros', 'das rejeições');
});

await seguro(document.getElementById('graf-custos'), async () => {
  const c = await dados('custos_ia');
  const porOp = new Map();
  for (const d of c) porOp.set(d.operacao, (porOp.get(d.operacao) || 0) + d.custo_usd);
  const ls = [...porOp.entries()].sort((a, b) => b[1] - a[1]);
  const usd = (v) => `US$ ${v.toFixed(v < 0.01 ? 4 : 2).replace('.', ',')}`;
  // no gráfico sem "US$" (o subtítulo já diz a moeda). Todos os rótulos com 4 casas, para comparar na mesma
  // grandeza (os percentuais também); o que arredonda para zero (embedding dos temas: ~US$ 0,000013, gravado como 0) vira "< 0,0001",
  // sem parecer gratuito. O eixo mantém o formato curto ("0", "0,50").
  const valor = (v) => (v < 0.0001 ? '< 0,0001' : v.toFixed(4).replace('.', ','));
  const eixo = (v) => (v ? v.toFixed(2).replace('.', ',') : '0');
  // percentuais também com 4 casas, na mesma precisão dos valores
  comPercentual('graf-custos', ls, valor, 'Custo (US$)', 'do custo total', eixo, 4);
  const itens = c.filter((d) => d.operacao === 'resumo').reduce((a, d) => a + d.itens, 0);
  document.getElementById('kv-custos').innerHTML = `<div><dt>Total</dt><dd><strong>${usd(m.ia?.custo_total_usd || 0)}</strong></dd></div>
    <div><dt>Resumos</dt><dd>${fmt.num(itens)}</dd></div><div><dt>Modelos</dt><dd>${fmt.escapar([...new Set(c.map((d) => d.modelo))].join(', '))}</dd></div>`;
});

await seguro(document.getElementById('tabela-execucoes'), async () => {
  new Tabela(document.getElementById('tabela-execucoes'), {
    linhas: [...ops].reverse(), nomeCsv: 'execucoes',
    colunas: [
      { chave: 'id_execucao', titulo: 'Execução', num: true },
      { chave: 'modo', titulo: 'Modo' },
      { chave: 'status', titulo: 'Status', render: (e) => badgeStatus(e.status) },
      { chave: 'iniciado_em', titulo: 'Início', render: (e) => fmt.dataHora(e.iniciado_em) },
      { chave: 'duracao_s', titulo: 'Duração', num: true, render: (e) => `${fmt.num(Math.round(e.duracao_s / 60))} min` },
      { chave: 'endpoints', titulo: 'Endpoints', num: true },
      { chave: 'custo_ia_usd', titulo: 'Custo IA', num: true, render: (e) => (e.custo_ia_usd ? `US$ ${e.custo_ia_usd.toFixed(4).replace('.', ',')}` : '—') },
      { chave: 'erro', titulo: 'Observação', clip: true, render: (e) => fmt.escapar(e.erro || '') },
    ],
  });
});
