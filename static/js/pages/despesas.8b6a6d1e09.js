// Despesas da Cota: série mensal, tipos, fornecedores, partido, UF, outliers e quarentena.
import { iniciar, seguro } from '../app.374d04dd59.js';
import { dados } from '../data.4fb3031e8e.js';
import { barras, montar, linhaMedia, mediaDe, celula, posicao, rotuloSobreLinha } from '../charts.d121b2632f.js';
import { notaDivergencia, Tabela } from '../ui.80653d3471.js';
import * as fmt from '../format.8856358c75.js';

await iniciar();
const limpa = (id) => { const el = document.getElementById(id); el.classList.remove('skeleton'); return el; };
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

await seguro(document.getElementById('graf-mensal'), async () => {
  const brutos = await dados('despesas_mensal');
  const meses = brutos.map((d) => [`${d.ano}-${String(d.mes).padStart(2, '0')}`, d.valor_liquido]);
  notaDivergencia(document.getElementById('graf-mensal'), notaMensal(brutos));
  // média dos meses carregados na legenda (tracejada, em negrito): referência para ver quais meses
  // ficaram acima ou abaixo, sem rótulo sobre as barras
  const valores = meses.map(([, v]) => Math.round(v));
  montar(limpa('graf-mensal'), (t) => linhaMedia(barras({
    categorias: meses.map(([k]) => `${MESES[Number(k.slice(5)) - 1]}/${k.slice(2, 4)}`), formatter: fmt.brl, rotulo: true,
    gradiente: true,
    series: [{ name: 'Valor líquido', data: valores }],
  })(t), mediaDe(valores), t, { eixo: 'y', formatter: fmt.brl, legenda: true }), { tabela: { colunas: ['Mês', 'Valor líquido'], linhas: meses.map(([k, v]) => [k, fmt.brlCheio(v)]) } });
});

// Nota gerada dos dados: meses em que a divulgação da atividade parlamentar despenca (vedação eleitoral:
// a Câmara não reembolsa divulgação nos 120 dias antes da eleição) e meses recentes ainda incompletos
function notaMensal(ms) {
  const nome = (d) => `${MESES[d.mes - 1]}/${String(d.ano).slice(2)}`;
  const partes = [];
  // queda = menos de 20% do maior mês; o último mês (parcial) fica de fora da comparação
  const comparaveis = ms.slice(0, -1);
  const maior = Math.max(0, ...comparaveis.map((d) => d.divulgacao || 0));
  const baixos = comparaveis.filter((d) => maior && (d.divulgacao || 0) < 0.2 * maior);
  if (baixos.length) {
    const antes = ms[ms.indexOf(baixos[0]) - 1];
    partes.push(`de ${nome(baixos[0])} a ${nome(baixos.at(-1))} a divulgação da atividade parlamentar caiu para ${baixos.map((d) => fmt.brl(d.divulgacao || 0)).join(' / ')}`
      + (antes ? ` (era ${fmt.brl(antes.divulgacao || 0)} em ${nome(antes)})` : '')
      + ': em ano eleitoral a Câmara não reembolsa divulgação nos 120 dias antes da eleição; as passagens também caem durante a campanha');
  }
  const hoje = new Date();
  const recentes = ms.filter((d) => (hoje.getFullYear() - d.ano) * 12 + (hoje.getMonth() + 1 - d.mes) <= 2);
  if (recentes.length) partes.push(`${recentes.map(nome).join(', ')} ainda estão incompletos: as notas chegam com até 90 dias de atraso`);
  return partes.length ? `${partes.join('. ')}.` : '';
}

await seguro(document.getElementById('kv-quarentena'), async () => {
  const [q0, tipos] = await Promise.all([dados('qualidade'), dados('despesas_tipo')]);
  const q = q0.filter((d) => d.entidade === 'despesas');
  const qtd = q.reduce((a, d) => a + d.qtd, 0); const valor = q.reduce((a, d) => a + (d.valor || 0), 0);
  const validos = tipos.reduce((a, d) => a + (d.qtd || 0), 0);
  document.getElementById('kv-quarentena').innerHTML = `<dt>Lançamentos</dt><dd><strong>${fmt.num(qtd)}</strong></dd>
    <dt>Proporção</dt><dd>${fmt.pct2(qtd + validos ? (100 * qtd) / (qtd + validos) : 0)} dos lançamentos carregados</dd>
    <dt>Valor dos documentos</dt><dd><strong>${fmt.brlCheio(valor)}</strong></dd><dt>Regra</dt><dd>valor do documento ≥ 0</dd>`;
});

// Lançamentos em quarentena por carga (13/12/2026): ocupa o espaço do card e mostra que quase tudo veio da carga
// histórica (23–24/11) e que, nas cargas diárias, a regra segura poucos lançamentos
await seguro(document.getElementById('graf-quarentena'), async () => {
  const q = (await dados('qualidade')).filter((d) => d.entidade === 'despesas');
  const porDia = new Map();
  for (const d of q) porDia.set(d.data, (porDia.get(d.data) || 0) + d.qtd);
  const dias = [...porDia.keys()].sort();
  montar(limpa('graf-quarentena'), (t) => barras({
    categorias: dias.map((d) => fmt.dataCurta(d)), rotulo: true,
    series: [{ name: 'Lançamentos em quarentena', data: dias.map((d) => porDia.get(d)), itemStyle: { color: t.warningChart } }],
  })(t), { tabela: { colunas: ['Data da carga', 'Lançamentos em quarentena'], linhas: dias.map((d) => [fmt.data(d), porDia.get(d)]) } });
});

// % do total da cota no período (todos os tipos), com 2 casas, entre parênteses ao lado de cada barra
const todosTipos = await dados('despesas_tipo');
const totalCota = todosTipos.reduce((t, d) => t + (d.valor_liquido || 0), 0);
const pctCota = (v) => fmt.pct2(totalCota ? (100 * v) / totalCota : 0);
const comPct = (op) => {
  op.series[0].label = { ...op.series[0].label, formatter: (x) => `${fmt.brl(x.value)} (${pctCota(x.value)})` };
  op.grid = { ...op.grid, right: 132 };
  return op;
};

await seguro(document.getElementById('graf-tipos'), async () => {
  const tipos = todosTipos.slice(0, 15).map((d) => [d.tipo_despesa, d.valor_liquido]);
  montar(limpa('graf-tipos'), (t) => {
    const op = comPct(barras({
      gradiente: true, categorias: tipos.map(([tp]) => (tp.length > 38 ? `${tp.slice(0, 36)}…` : tp)), horizontal: true, formatter: fmt.brl, rotulo: true,
      series: [{ name: 'Valor líquido', data: tipos.map(([, v]) => Math.round(v)) }],
    })(t));
    linhaMedia(op, mediaDe(todosTipos.map((d) => d.valor_liquido || 0)), t, { formatter: fmt.brl });  // média de todos os tipos
    op.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (ps) => `<b>${fmt.escapar(tipos[ps[0].dataIndex][0])}</b><br>${fmt.brlCheio(ps[0].value)} (${pctCota(ps[0].value)} do total da cota)` };
    return op;
  }, { rotulosDentro: true, tabela: { colunas: ['Posição', 'Tipo', 'Valor líquido', '% do total'], rolagem: true, ordenar: [1, 2],  // todos os tipos, não só os 15
                                      linhas: todosTipos.map((d, i) => [posicao(i), d.tipo_despesa, celula(d.valor_liquido, fmt.brlCheio), pctCota(d.valor_liquido || 0)]) } });
});

await seguro(document.getElementById('graf-fornecedores'), async () => {
  const todosForn = await dados('fornecedores');
  const f = todosForn.slice(0, 15);
  montar(limpa('graf-fornecedores'), (t) => {
    const op = comPct(barras({
      gradiente: true, categorias: f.map((d) => (d.nome.length > 32 ? `${d.nome.slice(0, 30)}…` : d.nome)), horizontal: true, formatter: fmt.brl, rotulo: true,
      series: [{ name: 'Valor líquido', data: f.map((d) => d.valor) }],
    })(t));
    linhaMedia(op, mediaDe(todosForn.map((d) => d.valor || 0)), t, { formatter: fmt.brl, rotulo: `média dos ${todosForn.length} maiores` });
    op.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (ps) => `<b>${fmt.escapar(f[ps[0].dataIndex].nome)}</b><br>${fmt.brlCheio(ps[0].value)} (${pctCota(ps[0].value)} do total da cota)` };
    return op;
  }, { rotulosDentro: true, tabela: { colunas: ['Posição', 'Fornecedor', 'Valor', '% do total', 'Notas', 'Deputados'], rolagem: true, ordenar: [1, 2, 4, 5],  // os 100 maiores
                                      linhas: todosForn.map((d, i) => [posicao(i), d.nome, celula(d.valor, fmt.brlCheio), pctCota(d.valor), celula(d.qtd), celula(d.deputados)]) } });
});

// diferença para a média nacional de gasto por deputado (gasto total ÷ deputados), com sinal e 2 casas:
// acompanha o tamanho da barra (acima da média = positivo); a média vira uma linha tracejada no gráfico
const desvio = (v, media) => { const d = media ? (100 * (v - media)) / media : 0; return `${d > 0 ? '+' : d < 0 ? '−' : ''}${fmt.pct2(Math.abs(d))}`; };
const comMedia = (op, media, t) => {
  op.series[0].label = { ...op.series[0].label, formatter: (x) => `${fmt.brl(x.value)} (${desvio(x.value, media)})` };
  // média em destaque: rótulo em negrito na cor do texto e linha um pouco mais forte; o rótulo fica no topo
  // da linha (embaixo encavalava nos valores do eixo)
  op.series[0].markLine = { silent: true, symbol: 'none', lineStyle: { color: t.text, type: 'dashed', width: 1.5, opacity: 0.8 },
    label: { formatter: `média ${fmt.brl(media)}`, color: t.text, fontSize: 12, fontWeight: 700, position: 'start', distance: 6 }, data: [{ xAxis: media }] };
  rotuloSobreLinha(op.series[0], t);  // a linha passa por trás dos números
  op.grid = { ...op.grid, right: 132 };
  return op;
};

await seguro(document.getElementById('graf-partido'), async () => {
  const todos = await dados('partidos');
  const ps = todos.filter((p) => p.deputados >= 3).sort((a, b) => b.gasto_por_deputado - a.gasto_por_deputado);
  const dep = Object.fromEntries(ps.map((p) => [p.sigla_partido, p.deputados]));
  // % = fatia do partido no gasto total da cota (todos os partidos), como no gráfico por UF
  const total = todos.reduce((s, p) => s + (p.gasto_total || 0), 0);
  const pct = (p) => fmt.pct2(total ? (100 * (p.gasto_total || 0)) / total : 0);
  const media = total / todos.reduce((s, p) => s + p.deputados, 0);
  montar(limpa('graf-partido'), (t) => {
    const op = barras({
      gradiente: true, categorias: ps.map((p) => p.sigla_partido), horizontal: true, formatter: fmt.brl, rotulo: true,
      series: [{ name: 'Gasto por deputado', data: ps.map((p) => p.gasto_por_deputado) }],
    })(t);
    op.yAxis.axisLabel = { ...op.yAxis.axisLabel, formatter: (s) => `${s} (${fmt.num(dep[s])})` };  // nº de deputados
    // o % do rótulo é a diferença para a média nacional (a fatia do gasto total, que depende do tamanho
    // da bancada, confundia ao lado da barra: fica só no tooltip e na tabela)
    comMedia(op, media, t);
    op.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (xs) => {
      const p = ps[xs[0].dataIndex];
      return `<b>${fmt.escapar(p.sigla_partido)}</b> · ${fmt.num(p.deputados)} deputados<br>Por deputado: <b>${fmt.brl(p.gasto_por_deputado)}</b>`
        + ` (${desvio(p.gasto_por_deputado, media)} vs. média ${fmt.brl(media)})<br>Gasto total: ${fmt.brlCheio(p.gasto_total)} (${pct(p)} do total da cota)`;
    } };
    return op;
  }, { rotulosDentro: true, tabela: { colunas: ['Posição', 'Partido', 'Deputados', 'Gasto por deputado', 'vs. média nacional', 'Gasto total', '% do total'], rolagem: true, ordenar: [1, 2, 3, 5],
                 linhas: ps.map((p, i) => [posicao(i), p.sigla_partido, p.deputados, celula(p.gasto_por_deputado, fmt.brl), desvio(p.gasto_por_deputado, media), celula(p.gasto_total, fmt.brlCheio), pct(p)]) } });
});

await seguro(document.getElementById('graf-uf'), async () => {
  // barras horizontais (como o gráfico por partido), com o nº de deputados ao lado da UF; o % é a fatia
  // da UF no gasto total da cota (a média por deputado não soma 100%, o gasto total soma)
  const us = (await dados('deputados_uf')).sort((a, b) => b.gasto_por_deputado - a.gasto_por_deputado);
  const pctsUf = fmt.pctsExatos(us.map((u) => u.gasto_total || 0));  // as 27 UFs: fecha 100,00%
  const pct = (u) => pctsUf[us.indexOf(u)];
  const media = us.reduce((s, u) => s + (u.gasto_total || 0), 0) / us.reduce((s, u) => s + u.deputados, 0);
  const porUf = Object.fromEntries(us.map((u) => [u.sigla_uf, u]));
  montar(limpa('graf-uf'), (t) => {
    const op = barras({
      gradiente: true, categorias: us.map((u) => u.sigla_uf), horizontal: true, rotulo: true, formatter: fmt.brl,
      series: [{ name: 'Gasto por deputado', data: us.map((u) => u.gasto_por_deputado) }],
    })(t);
    op.yAxis.axisLabel = { ...op.yAxis.axisLabel, formatter: (s) => `${s} (${fmt.num(porUf[s].deputados)})` };
    // % do rótulo = diferença para a média nacional (mesmo critério do gráfico por partido)
    comMedia(op, media, t);
    op.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps) => {
      const u = us[ps[0].dataIndex];
      return `<b>${fmt.escapar(u.sigla_uf)}</b> · ${fmt.num(u.deputados)} deputados<br>Por deputado: <b>${fmt.brl(u.gasto_por_deputado)}</b>`
        + ` (${desvio(u.gasto_por_deputado, media)} vs. média ${fmt.brl(media)})<br>Gasto total: ${fmt.brlCheio(u.gasto_total)} (${pct(u)} do total da cota)`;
    } };
    return op;
  }, { rotulosDentro: true, tabela: { colunas: ['Posição', 'UF', 'Deputados', 'Gasto por deputado', 'vs. média nacional', 'Gasto total', '% do total'], rolagem: true, ordenar: [1, 2, 3, 5],
                 linhas: us.map((u, i) => [posicao(i), u.sigla_uf, u.deputados, celula(u.gasto_por_deputado, fmt.brl), desvio(u.gasto_por_deputado, media), celula(u.gasto_total, fmt.brlCheio), pct(u)]) } });
});

await seguro(document.getElementById('tabela-outliers'), async () => {
  new Tabela(document.getElementById('tabela-outliers'), {
    linhas: await dados('despesas_outliers'), nomeCsv: 'despesas_outliers',
    colunas: [
      { chave: 'nome', titulo: 'Deputado', render: (d) => `<strong>${fmt.escapar(d.nome)}</strong> <span class="muted">${fmt.escapar(d.sigla_partido)}-${fmt.escapar(d.sigla_uf)}</span>` },
      { chave: 'tipo_despesa', titulo: 'Tipo de despesa', clip: true },
      { chave: 'total', titulo: 'Total', num: true, render: (d) => fmt.brlCheio(d.total) },
      { chave: 'z_score', titulo: 'z-score', num: true, render: (d) => fmt.num1(d.z_score) },
    ],
  });
});
