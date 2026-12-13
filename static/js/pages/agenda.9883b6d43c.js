// Agenda e Órgãos: calendário de eventos, órgãos, tipos/presença, pauta crítica e tabela.
import { iniciar, seguro } from '../app.374d04dd59.js';
import { dados } from '../data.4fb3031e8e.js';
import { barras, eixoAte, linhaMedia, mediaDe, montar, PALETA, celula, posicao, rotuloSobreLinha } from '../charts.d121b2632f.js';
import { chipTema, listaOrdenavel, Tabela, vazio } from '../ui.80653d3471.js';
import * as fmt from '../format.8856358c75.js';

const m = await iniciar();
const ag = await dados('agenda');
const limpa = (id) => { const el = document.getElementById(id); el.classList.remove('skeleton'); return el; };
const contar = (ls, f) => { const m = new Map(); for (const d of ls) m.set(f(d), (m.get(f(d)) || 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1]); };

await seguro(document.getElementById('graf-calendario'), async () => {
  const porDia = contar(ag, (d) => d.data);
  if (!porDia.length) { limpa('graf-calendario').innerHTML = vazio(); return; }
  // janela inteira (30 dias antes a 7 depois da data de referência), mesmo sem evento nas pontas: os dias
  // futuros aparecem vazios até a carga diária trazer a agenda; número de eventos dentro de cada dia
  const DIA = 86_400_000;
  const ref = Date.parse(`${(m.periodo?.fim || porDia.map((d) => d[0]).sort().at(-1)).slice(0, 10)}T00:00:00Z`);
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
  const max = Math.max(...porDia.map((d) => d[1]));
  // só dias úteis (13/12/2026): a Câmara quase não tem evento no fim de semana, e as duas linhas vazias empurravam
  // os gráficos de baixo para fora da primeira tela. Grade comum: uma coluna por semana (segunda), uma linha por dia
  const qtd = new Map(porDia);
  const segunda = (ms) => ms - ((new Date(ms).getUTCDay() + 6) % 7) * DIA;
  const semanas = [];
  for (let ms = segunda(ref - 30 * DIA); ms <= ref + 7 * DIA; ms += 7 * DIA) semanas.push(ms);
  const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex'];
  const celulas = [];
  semanas.forEach((s0, x) => DIAS.forEach((_, y) => {
    const ms = s0 + y * DIA;
    if (ms < ref - 30 * DIA || ms > ref + 7 * DIA) return;
    celulas.push({ value: [x, y, qtd.get(iso(ms)) || 0], data: iso(ms) });
  }));
  montar(limpa('graf-calendario'), (t) => ({
    tooltip: { formatter: (p) => `${fmt.data(p.data.data)}: <b>${fmt.num(p.data.value[2])}</b> ${p.data.value[2] === 1 ? 'evento' : 'eventos'}` },
    // a legenda (menos → mais) fica na altura do subtítulo, perto do "O que é?" (o gráfico sobe com margem negativa)
    // em tela larga, à esquerda do botão "O que é?" (o gráfico sobe com margem negativa); senão, no canto direito
    visualMap: { min: 0, max, show: true, calculable: false, orient: 'horizontal', right: innerWidth >= 1500 ? 104 : 16, top: innerWidth >= 1500 ? 6 : 0, itemWidth: 10, itemHeight: 90,
      text: ['mais', 'menos'], textGap: 6, textStyle: { color: t.muted, fontSize: 11 }, inRange: { color: [t.grid, t.accent] }, dimension: 2 },
    grid: { top: 52, left: 40, right: 16, bottom: 8, containLabel: false },
    xAxis: { type: 'category', position: 'top', data: semanas.map((ms) => `sem. ${fmt.dataCurta(iso(ms))}`),
      axisLine: { show: false }, axisTick: { show: false }, splitArea: { show: false }, axisLabel: { color: t.muted } },
    yAxis: { type: 'category', data: DIAS, inverse: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: t.muted } },
    series: [{ type: 'heatmap', itemStyle: { borderColor: t.surface, borderWidth: 3 },
      data: celulas.map((c) => ({ ...c, label: { color: c.value[2] > max * 0.55 ? t.surface : t.text } })),
      // número no dia (sem o zero): claro sobre as células escuras, escuro sobre as claras
      label: { show: true, fontSize: 12, fontWeight: 600, formatter: (p) => (p.data.value[2] ? fmt.num(p.data.value[2]) : '') } }],
}));  // sem "Ver dados em tabela" (pedido do autor em 13/12/2026): o card fica mais baixo e os gráficos de baixo sobem
});

await seguro(document.getElementById('graf-orgaos'), async () => {
  const comOrgao = ag.filter((d) => d.orgao);
  const todosOrgaos = contar(comOrgao, (d) => d.orgao);
  const o = todosOrgaos.slice(0, 15);
  // % do total de eventos com órgão no período (não só dos 15), com 2 casas
  const pct = (v) => fmt.pct2(comOrgao.length ? (100 * v) / comOrgao.length : 0);
  montar(limpa('graf-orgaos'), (t) => {
    const op = barras({ gradiente: 'invertido', categorias: o.map((d) => d[0]), horizontal: true, rotulo: true, series: [{ name: 'Eventos', data: o.map((d) => d[1]) }] })(t);
    op.series[0].label = { ...op.series[0].label, formatter: (x) => `${fmt.num(x.value)} (${pct(x.value)})` };
    op.grid = { ...op.grid, right: 104 };
    linhaMedia(op, mediaDe(todosOrgaos.map((d) => d[1])), t, { formatter: fmt.num1 });  // média de todos os órgãos
    op.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (ps) => `<b>${fmt.escapar(ps[0].name)}</b><br>Eventos: <b>${fmt.num(ps[0].value)}</b> (${pct(ps[0].value)} do total de ${fmt.num(comOrgao.length)})` };
    return op;
  }, { rotulosDentro: true, tabela: { colunas: ['Posição', 'Órgão', 'Eventos', '% do total'], rolagem: true, ordenar: [1, 2],  // todos os órgãos
                                      linhas: todosOrgaos.map(([n, v], i) => [posicao(i), n, v, pct(v)]) } });
});

// Comissões mais ativas × demais órgãos: as comissões permanentes ("Comissão de/da/do …") num gráfico e,
// no outro, todo o resto (Plenário, comissões especiais, externas e mistas, subcomissões, Congresso…), para
// as duas listas não se repetirem. A comissão fictícia de teste da Câmara fica de fora.
const ehTeste = (d) => /FICT[IÍ]CIA/i.test(d.orgao_nome || '') || d.orgao === 'TESTECOM';
const ehPermanente = (d) => /^Comiss[aã]o (de|da|do|das|dos) /i.test(d.orgao_nome || '') && !/Mista/i.test(d.orgao_nome || '');
const LARGURA_SIGLA = 72;  // cabe a sigla mais longa (ex.: PEC03215, CEXMABRU)
function rankingOrgaos(id, ls, rotuloTotal) {
  const el = limpa(id);
  const todos = contar(ls, (d) => d.orgao);
  const top = todos.slice(0, 15);
  if (!top.length) { el.innerHTML = vazio(); return; }
  const info = Object.fromEntries(todos.map(([o]) => {  // todos: a tabela traz o grupo inteiro
    const evs = ls.filter((d) => d.orgao === o);
    const n = (tipo) => evs.filter((d) => (d.tipo || '').startsWith(tipo)).length;
    const comPresenca = evs.filter((d) => d.presentes > 0);
    return [o, { nome: evs[0].orgao_nome || o, deliberativas: n('Reunião Deliberativa') + n('Sessão Deliberativa'),
                 audiencias: n('Audiência Pública'), itens: evs.reduce((a, d) => a + (d.itens_pauta || 0), 0),
                 presenca: comPresenca.length ? comPresenca.reduce((a, d) => a + d.presentes, 0) / comPresenca.length : null }];
  }));
  // % do total de eventos do grupo no período (não só dos 15), com 2 casas
  const pct = (v) => fmt.pct2(ls.length ? (100 * v) / ls.length : 0);
  montar(el, (t) => {
    const op = barras({ gradiente: 'invertido', categorias: top.map((d) => d[0]), horizontal: true, rotulo: true, series: [{ name: 'Eventos', data: top.map((d) => d[1]) }] })(t);
    op.series[0].label = { ...op.series[0].label, formatter: (x) => `${fmt.num(x.value)} (${pct(x.value)})` };
    op.grid = { ...op.grid, left: 0, right: 96 };
    op.xAxis = { ...op.xAxis, ...eixoAte(top[0][1], 5), axisLabel: { ...op.xAxis.axisLabel, showMaxLabel: true } };
    // coluna de siglas com a mesma largura nos dois gráficos (lado a lado): as barras começam no mesmo ponto
    // (margem esquerda fixa em vez de medir o rótulo mais longo de cada gráfico; embaixo, espaço para o eixo)
    op.grid = { ...op.grid, left: LARGURA_SIGLA + 8, bottom: 26, containLabel: false };
    op.yAxis.axisLabel = { ...op.yAxis.axisLabel, width: LARGURA_SIGLA, overflow: 'truncate' };
    linhaMedia(op, mediaDe(todos.map((d) => d[1])), t, { formatter: fmt.num1 });  // média de todos os órgãos do grupo
    op.tooltip = { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps) => {
      const i = info[ps[0].name];
      return `<b>${fmt.escapar(ps[0].name)}</b> · ${fmt.escapar(i.nome)}<br>Eventos: <b>${fmt.num(ps[0].value)}</b> (${pct(ps[0].value)} do total de ${fmt.num(ls.length)} ${rotuloTotal})`
        + `<br>Reuniões deliberativas: ${fmt.num(i.deliberativas)} · Audiências públicas: ${fmt.num(i.audiencias)}`
        + `<br>Itens de pauta: ${fmt.num(i.itens)}${i.presenca === null ? '' : ` · Presença média: ${fmt.num1(i.presenca)}`}`;
    } };
    return op;
  }, { rotulosDentro: true, tabela: { colunas: ['Posição', 'Sigla', 'Órgão', 'Eventos', '% do total', 'Deliberativas', 'Audiências', 'Itens de pauta'],
                                      rolagem: true, ordenar: [1, 2, 3, 5, 6, 7],
                                      linhas: todos.map(([o, v], i) => [posicao(i), o, info[o].nome, v, pct(v), info[o].deliberativas, info[o].audiencias, celula(info[o].itens)]) } });
}
const orgaosValidos = ag.filter((d) => d.orgao && !ehTeste(d));
await seguro(document.getElementById('graf-comissoes'), async () => rankingOrgaos('graf-comissoes', orgaosValidos.filter(ehPermanente), 'eventos das comissões permanentes'));
await seguro(document.getElementById('graf-demais-orgaos'), async () => rankingOrgaos('graf-demais-orgaos', orgaosValidos.filter((d) => !ehPermanente(d)), 'eventos dos demais órgãos'));

await seguro(document.getElementById('graf-tipos'), async () => {
  const todosTipos = contar(ag, (d) => d.tipo || 'Outro');
  const tipos = todosTipos.slice(0, 15);
  const presencaDe = ([t]) => { const ls = ag.filter((d) => (d.tipo || 'Outro') === t); return Math.round(ls.reduce((a, d) => a + d.presentes, 0) / ls.length); };
  const presenca = tipos.map(presencaDe);
  // duas médias, uma por série, na cor da série: eventos por tipo (todos os tipos) e presença média de
  // todos os eventos. Rótulos deitados: o dos eventos no topo (abaixo da legenda) e o da presença
  // embaixo, depois dos números do eixo, para um não encavalar no outro
  montar(limpa('graf-tipos'), (t) => {
    const op = barras({
      categorias: tipos.map((d) => d[0]), horizontal: true,
      series: [{ name: 'Eventos', data: tipos.map((d) => d[1]) }, { name: 'Presença média', data: presenca }],
    })(t);
    const cores = [t.accent, PALETA[1]];  // as cores do tema para as duas séries
    linhaMedia(op, mediaDe(todosTipos.map((d) => d[1])), t, { formatter: fmt.num1, rotulo: 'média eventos', cor: cores[0] });
    linhaMedia(op, mediaDe(ag.map((d) => d.presentes)), t,
      { formatter: fmt.num1, rotulo: 'presença média', serie: 1, cor: cores[1], posicao: 'end', distancia: 24 });
    // as duas médias vão para a legenda (13/12/2026): os rótulos em cima e embaixo do gráfico ocupavam duas linhas
    // inteiras; sem eles, o gráfico ganha essa altura. As linhas tracejadas continuam, na cor de cada série
    const mEv = mediaDe(todosTipos.map((d) => d[1])); const mPr = mediaDe(ag.map((d) => d.presentes));
    for (const s of op.series) {
      if (!s.markLine) continue;
      s.markLine = { ...s.markLine, label: { show: false }, data: s.markLine.data.map((d) => ({ ...d, label: { show: false } })) };
      rotuloSobreLinha(s, t);  // a linha continua atrás das barras
    }
    op.grid = { ...op.grid, top: 28, bottom: 8 };
    op.legend = { ...op.legend, left: 'auto', right: 0,  // à direita, na linha do subtítulo
      formatter: (n) => (n === 'Eventos' ? `Eventos · média ${fmt.num1(Math.round(mEv * 10) / 10)}`
        : `Presença · média ${fmt.num1(Math.round(mPr * 10) / 10)}`) };
    return op;
  }, { tabela: { colunas: ['Posição', 'Tipo', 'Eventos', 'Presença média'], rolagem: true, ordenar: [1, 2, 3],  // todos os tipos
                 linhas: todosTipos.map((d, i) => [posicao(i), d[0], d[1], presencaDe(d)]) } });
});

await seguro(document.getElementById('lista-pauta'), async () => {
  const p = await dados('pauta_critica');
  // lista de cards com "Ordenar por" (data, proposição, tema, órgão), como as tabelas
  listaOrdenavel(document.getElementById('lista-pauta'), p, {
    vazioTexto: 'Nenhum item de tema crítico na pauta dos próximos 7 dias.',
    campos: [{ titulo: 'Data', valor: (i) => i.data }, { titulo: 'Proposição', valor: (i) => i.proposicao },
             { titulo: 'Tema', valor: (i) => i.tema }, { titulo: 'Órgão', valor: (i) => i.orgao }],
    desenhar: (ls) => ls.map((i) => `<article class="item"><div class="item__head">
    <span class="item__title">${fmt.escapar(i.proposicao)}</span>${chipTema(i.tema)}<span class="muted">${fmt.data(i.data)} · ${fmt.escapar(i.orgao || '')}</span></div>
    <p class="item__text">${fmt.escapar(i.resumo || '')}</p></article>`).join(''),
  });
});

await seguro(document.getElementById('tabela-agenda'), async () => {
  new Tabela(document.getElementById('tabela-agenda'), {
    linhas: [...ag].sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora)), nomeCsv: 'agenda',
    colunas: [
      { chave: 'data', titulo: 'Data', ordenar: (d) => `${d.data} ${d.hora || ''}`, render: (d) => `${fmt.data(d.data)} <span class="muted">${fmt.escapar(d.hora || '')}</span>` },
      { chave: 'orgao', titulo: 'Órgão', render: (d) => `<span title="${fmt.escapar(d.orgao_nome || '')}">${fmt.escapar(d.orgao || '—')}</span>` },
      { chave: 'tipo', titulo: 'Tipo' },
      { chave: 'descricao', titulo: 'Descrição', clip: true },
      { chave: 'situacao', titulo: 'Situação' },
      { chave: 'itens_pauta', titulo: 'Itens', num: true },
      { chave: 'itens_criticos', titulo: 'Críticos', num: true, render: (d) => (d.itens_criticos ? `<span class="badge badge--alto">${d.itens_criticos}</span>` : '0') },
      { chave: 'presentes', titulo: 'Presentes', num: true },
    ],
  });
});
