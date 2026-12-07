// Inicialização comum a todas as páginas: shell, tema, metadados e cores dos temas.
import { meta } from './data.4fb3031e8e.js';
import { definirCoresTemas } from './charts.e3c628b272.js';
import { badgeAtualizacao, iniciarShell, toast } from './ui.5227528f54.js';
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

/* Cards desenhados sob demanda (06/12/2026). Cada página chama seguro() card a card, de cima para baixo; o card
   só é desenhado quando ele, ou um card abaixo dele, chega perto da tela. Assim o celular desenha na carga só o
   que aparece (no Lighthouse, Deputados gastava ~1,3 s de JavaScript desenhando 6 gráficos, a maioria fora da
   tela). A ordem de chamada é sempre respeitada (um card pode usar o que o anterior calculou), e um card visível
   desenha também os de cima (link com #âncora no meio da página). As capturas e a impressão desenham tudo. */
const fila = [];        // { el, fn, feito } na ordem de chamada
let alvo = -1;          // índice do card mais abaixo que já pediu desenho
let rodando = null;
const MARGEM = '0px 0px 400px 0px';  // começa a desenhar um pouco antes de o card entrar na tela
const observador = 'IntersectionObserver' in window ? new IntersectionObserver((itens) => {
  for (const it of itens) {
    if (!it.isIntersecting) continue;
    observador.unobserve(it.target);
    pedir(fila.findLastIndex((c) => c.el === it.target));
  }
}, { rootMargin: MARGEM }) : null;

function pedir(i) {
  if (i > alvo) alvo = i;
  if (!rodando) rodando = desenharPendentes();
}

/* Desenha, em ordem, os cards até `alvo` ainda não desenhados. A primeira linha cede a vez ANTES de qualquer
   coisa: sem ela, quando não havia nada pendente a função terminava na hora, zerava `rodando` antes de o
   `pedir` gravar a promessa nele, e a fila travava para sempre (07/12/2026: no tablet, a Operação tem um card
   já desenhado — Banco — abaixo de outros na tela; ao rolar até ele, Rejeições e Custo de IA nunca apareciam). */
async function desenharPendentes() {
  await new Promise((pronto) => setTimeout(pronto, 0));
  try {
    for (let k = 0; k < fila.length && k <= alvo; k++) {
      const c = fila[k];
      if (c.feito) continue;
      c.feito = true;
      if (c.el && observador) observador.unobserve(c.el);  // desenhado por estar acima de outro: não observa mais
      try { await c.fn(); } catch (e) {
        console.error(e);
        if (c.el) c.el.innerHTML = `<div class="empty">Não foi possível montar este painel (${fmt.escapar(e.message)}).</div>`;
      }
      c.resolver();
      // cede a vez ao navegador entre um card e outro: os gráficos saem em tarefas curtas, não numa longa
      await new Promise((pronto) => setTimeout(pronto, 0));
    }
  } finally {
    rodando = null;
  }
  if (fila.some((c, k) => k <= alvo && !c.feito)) pedir(alvo);  // chegou pedido novo durante o laço
}

/** Desenha já todos os cards pendentes (capturas de tela, impressão). Devolve quando terminar. */
export function desenharTudo() {
  pedir(fila.length - 1);
  return Promise.all(fila.map((c) => c.pronto));
}
window.radarDesenharTudo = desenharTudo;
addEventListener('beforeprint', desenharTudo);

/** Registra o card `fn` (desenhado quando `el` chegar perto da tela) e mostra estado de erro no elemento se
 *  falhar: um card nunca derruba a página. Devolve logo, sem esperar o desenho. */
export function seguro(el, fn) {
  const c = { el, fn, feito: false };
  c.pronto = new Promise((r) => { c.resolver = r; });
  fila.push(c);
  if (!el || !observador) pedir(fila.length - 1);
  else observador.observe(el);
  return Promise.resolve();
}
