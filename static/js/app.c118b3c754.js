// Inicialização comum a todas as páginas: shell, tema, metadados e cores dos temas.
import { meta } from './data.4fb3031e8e.js';
import { definirCoresTemas } from './charts.13461b0566.js';
import { badgeAtualizacao, iniciarShell, toast } from './ui.26d9e7f076.js';
import * as fmt from './format.8856358c75.js';

/** Espera o navegador registrar a primeira pintura de conteúdo (FCP) antes de baixar e processar os dados.
 *  Sem isso, em Proposições (~500 KB) e às vezes na Agenda a primeira pintura esperava os JSON e o Lighthouse
 *  no celular caía para ~80 (FCP 2,9–3,0 s, contra 0,9 s). Limite de 300 ms: aba em segundo plano não pinta. */
function primeiraPintura() {
  return new Promise((pronto) => {
    const fcp = () => performance.getEntriesByName('first-contentful-paint').length > 0;
    if (fcp()) { pronto(); return; }
    try {
      new PerformanceObserver((lista, obs) => {
        if (lista.getEntries().some((e) => e.name === 'first-contentful-paint')) { obs.disconnect(); pronto(); }
      }).observe({ type: 'paint', buffered: true });
    } catch { /* navegador sem PerformanceObserver de pintura: fica o limite */ }
    setTimeout(pronto, 300);
  });
}

/** Carrega o ECharts do CDN (com verificação de integridade) quando a página tem gráficos. */
function carregarEcharts() {
  const cfg = document.querySelector('meta[name="radar-echarts"]');
  if (!cfg || window.echarts) return Promise.resolve();
  return new Promise((pronto, falha) => {
    const s = document.createElement('script');
    s.src = cfg.content; s.integrity = cfg.dataset.integrity; s.crossOrigin = 'anonymous';
    s.onload = pronto; s.onerror = () => falha(new Error('não foi possível carregar a biblioteca de gráficos'));
    document.head.appendChild(s);
  });
}

export async function iniciar() {
  iniciarShell();
  await primeiraPintura();
  const graficos = carregarEcharts();  // em paralelo com os metadados; a página só segue com os dois prontos
  try {
    const m = await meta();
    definirCoresTemas(m.temas);
    badgeAtualizacao(m);
    document.querySelectorAll('[data-meta="cobertura"]').forEach((el) => { el.textContent = m.cobertura; });
    document.querySelectorAll('[data-meta="periodo"]').forEach((el) => { el.textContent = `${fmt.data(m.periodo.inicio)} a ${fmt.data(m.periodo.fim)}`; });
    document.querySelectorAll('[data-meta="atualizado"]').forEach((el) => { el.textContent = fmt.dataHora(m.atualizado_em); });
    if (m.atualizado_em && Date.now() - new Date(m.atualizado_em).getTime() > 3 * 86400e3) {
      toast(`Dados de ${fmt.dataHora(m.atualizado_em)}`);
    }
    await graficos.catch((e) => { console.error(e); toast(e.message); });
    return m;
  } catch (e) {
    console.error(e);
    toast('Não foi possível carregar os metadados do painel.');
    await graficos.catch(() => {});
    return { temas: [], periodo: {} };
  }
}

/** Executa `fn` e mostra estado de erro no elemento se falhar (um card nunca derruba a página). */
export async function seguro(el, fn) {
  // cede a vez ao navegador antes de cada card: os gráficos da página saem em tarefas curtas, não numa longa
  // (Deputados no celular chegou a 1,5 s de bloqueio — TBT — com tudo desenhado de uma vez)
  await new Promise((pronto) => setTimeout(pronto, 0));
  try { await fn(); } catch (e) {
    console.error(e);
    if (el) el.innerHTML = `<div class="empty">Não foi possível montar este painel (${fmt.escapar(e.message)}).</div>`;
  }
}
