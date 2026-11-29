// Operação e Qualidade: execuções, banco, cobertura, funil, rejeições e custos de IA.
import { iniciar, seguro } from '../app.3b9094f3e7.js';
import { dados } from '../data.4fb3031e8e.js';
import { barras, montar, rosca, linhaMedia, mediaDe } from '../charts.7af8099ed3.js';
import { badgeStatus, Tabela } from '../ui.6a7de658b0.js';
import * as fmt from '../format.20a0ca273f.js';

const m = await iniciar();
const limpa = (id) => { const el = document.getElementById(id); el.classList.remove('skeleton'); return el; };
const ops = await dados('operacao');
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
    op.legend = { ...op.legend, selectedMode: false,
      data: [...STATUS.map(([, nome, cor]) => ({ name: nome, icon: 'roundRect', itemStyle: { color: cor } })), ...(op.legend?.data || [])] };
    return op;
  }, { tabela: { colunas: ['Execução', 'Modo', 'Status', 'Duração (min)'], linhas: ops.map((e) => [e.id_execucao, e.modo, e.status, Math.round(e.duracao_s / 60)]) } });
});

await seguro(document.getElementById('graf-banco'), async () => {
  const tam = await dados('tamanho_schemas');
  // rótulos ao lado da rosca: camada, tamanho e % do banco, com linha-guia
  const totalMb = tam.reduce((a, s) => a + s.tamanho_mb, 0);
  const pcts = fmt.pctsExatos(tam.map((s) => s.tamanho_mb));
  montar(limpa('graf-banco'), (t) => {
    const op = rosca({ itens: tam.map((s) => ({ name: s.schema, value: s.tamanho_mb, itemStyle: COR_CAMADA[s.schema] ? { color: COR_CAMADA[s.schema] } : undefined })),
                       formatter: (v) => `${fmt.num1(v)} MB` })(t);
    // card estreito e alto (ao lado do Funil): rosca em cima e, embaixo, a lista camada · tamanho · % —
    // os rótulos ao redor do anel ficavam por cima dele nessa largura
    op.series[0].label = { show: false };
    op.series[0].labelLine = { show: false };
    op.series[0].center = ['50%', '36%'];
    op.series[0].radius = ['42%', '64%'];
    op.title = { text: `${fmt.num1(totalMb)} MB`, subtext: 'total', left: 'center', top: '29%', itemGap: 4,
      textStyle: { fontSize: 18, fontWeight: 700, color: t.text }, subtextStyle: { color: t.muted, fontSize: 12 } };
    const porNome = Object.fromEntries(tam.map((s, i) => [s.schema, i]));
    op.legend = { show: true, orient: 'vertical', left: 'center', bottom: 4, itemGap: 10, itemWidth: 12, itemHeight: 12,
      icon: 'roundRect', selectedMode: false,
      formatter: (nome) => { const k = porNome[nome]; return `{n|${nome}}{v|${fmt.num1(tam[k].tamanho_mb)} MB · ${pcts[k]}}`; },
      textStyle: { rich: { n: { width: 64, fontWeight: 700, color: t.text, fontSize: 13 }, v: { color: t.muted, fontSize: 13 } } } };
    return op;
  },
    { tabela: { colunas: ['Schema', 'Tabelas', 'MB'], linhas: tam.map((s) => [s.schema, s.tabelas, fmt.num1(s.tamanho_mb)]) } });
});

await seguro(document.getElementById('grade-cobertura'), async () => {
  const cob = await dados('cobertura');
  const grupos = [...new Set(cob.map((c) => c.grupo))];
  const classe = (s) => (s === 'ok' ? '' : s === 'erro' || s === 'falha' ? 'is-err' : 'is-warn');
  // grupos em 2 colunas (o grupo grande, "referencias", ocupa a linha toda), com "ok/total" ao lado do nome
  const grupo = (g) => {
    const cs = cob.filter((c) => c.grupo === g); const ok = cs.filter((c) => c.status === 'ok').length;
    return `<div class="cobertura__grupo${cs.length > 12 ? ' cobertura__grupo--largo' : ''}">
      <div class="cobertura__nome"><span>${fmt.escapar(g)}</span><span class="muted">${ok}/${cs.length}</span></div>
      <div class="coverage" role="list">${cs.map((c) => `<span role="listitem" class="${classe(c.status)}" title="${fmt.escapar(c.endpoint)}: ${fmt.escapar(c.status)} · ${fmt.num(c.linhas_bronze)} linhas na Bronze" aria-label="${fmt.escapar(c.endpoint)}: ${fmt.escapar(c.status)}"></span>`).join('')}</div></div>`;
  };
  document.getElementById('grade-cobertura').innerHTML = `<p class="cobertura__total"><strong>${m.cobertura}</strong> endpoints com status ok</p>
    <div class="cobertura__grupos">${grupos.map(grupo).join('')}</div>`;
});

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
function comPercentual(id, ls, formatter, nome, sufixo) {
  const pcts = fmt.pctsExatos(ls.map((d) => d[1]));  // conjunto completo: fecha 100,00%
  montar(limpa(id), (t) => {
    const op = barras({ gradiente: true, categorias: ls.map((d) => d[0]), horizontal: true, rotulo: true, formatter, series: [{ name: nome, data: ls.map((d) => d[1]) }] })(t);
    // barras muito pequenas: valor em destaque (cor do texto, negrito) e % em cinza, sobre um fundo da cor do
    // cartão para a linha da média passar por trás do texto; largura mínima para a barra não sumir
    op.series[0].label = { ...op.series[0].label, formatter: (x) => `{v|${formatter(x.value)}} {p|(${pcts[x.dataIndex]})}`,
      backgroundColor: t.surface, padding: [2, 4], borderRadius: 3,
      rich: { v: { color: t.text, fontWeight: 700, fontSize: 12 }, p: { color: t.muted, fontSize: 11 } } };
    op.series[0].barMinHeight = 3;
    op.series[0].zlevel = 1;  // barras e rótulos numa camada acima: a linha da média passa por trás do texto
    op.grid = { ...op.grid, right: 120 };
    linhaMedia(op, mediaDe(ls.map((d) => d[1])), t, { formatter, legenda: true });
    op.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps) => `<b>${fmt.escapar(ps[0].name)}</b><br>${nome}: <b>${formatter(ps[0].value)}</b> (${pcts[ps[0].dataIndex]} ${sufixo})` };
    return op;
  }, { tabela: { colunas: ['Item', nome, '% do total'], linhas: ls.map(([n, v], i) => [n, formatter(v), pcts[i]]) } });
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
  // no gráfico sem "US$" (o subtítulo já diz a moeda): valores e eixo ficam mais curtos; zero vira "0"
  const valor = (v) => (v ? v.toFixed(v < 0.01 ? 4 : 2).replace('.', ',') : '0');
  comPercentual('graf-custos', ls, valor, 'Custo (US$)', 'do custo total');
  const itens = c.filter((d) => d.operacao === 'resumo').reduce((a, d) => a + d.itens, 0);
  document.getElementById('kv-custos').innerHTML = `<dt>Total</dt><dd><strong>${usd(m.ia?.custo_total_usd || 0)}</strong></dd>
    <dt>Resumos gerados</dt><dd>${fmt.num(itens)}</dd><dt>Modelos</dt><dd>${fmt.escapar([...new Set(c.map((d) => d.modelo))].join(', '))}</dd>`;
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
