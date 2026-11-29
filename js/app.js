import { $, h } from './util.js';
import { store } from './store.js';
import { onStatus, getDB } from './db.js';
import { mountEstudo } from './estudo.js';
import { mountFlash } from './flash.js';
import { mountQuiz } from './quiz.js';
import { mountLab } from './lab.js';
import { mountDesafios } from './desafios.js';
import { mountProgresso, daysToExam } from './progresso.js';

const TABS = [['estudo', 'Estudo'], ['flashcards', 'Flashcards'], ['quiz', 'Quiz'], ['lab', 'Laboratório'], ['desafios', 'Desafios'], ['progresso', 'Progresso']];
const MOUNT = { estudo: mountEstudo, flashcards: mountFlash, quiz: mountQuiz, lab: mountLab, desafios: mountDesafios, progresso: mountProgresso };
const view = $('#view'); const tabs = $('#tabs');
let cleanup = null;

tabs.replaceChildren(...TABS.map(([k, l]) => h('a', { href: '#' + k, class: 'tab', 'data-k': k }, l)));

function parse() {
  const m = /^#([a-z]+)(?:-(\w+))?$/.exec(location.hash);
  if (m && MOUNT[m[1]]) return { tab: m[1], param: m[2] };
  return { tab: store.get('lastTab', 'estudo'), param: null };
}
async function route() {
  const { tab, param } = parse();
  if (cleanup) { try { cleanup(); } catch (e) { /* ignorado */ } cleanup = null; }
  store.set('lastTab', tab);
  tabs.querySelectorAll('.tab').forEach(a => { const on = a.dataset.k === tab; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  document.body.dataset.tab = tab;
  try { const c = await MOUNT[tab](view, param); if (typeof c === 'function') cleanup = c; }
  catch (e) { view.replaceChildren(h('div', { class: 'pad' }, h('h2', {}, 'Algo deu errado'), h('p', { class: 'muted' }, String(e && e.message || e)))); console.error(e); }
  if (!param || tab === 'lab') window.scrollTo({ top: 0 });
}
window.addEventListener('hashchange', route);

// contagem regressiva
const cd = $('#countdown'); const d = daysToExam();
cd.textContent = d > 0 ? `Prova em ${d} ${d === 1 ? 'dia' : 'dias'} · 03/12` : d === 0 ? 'Prova hoje · 03/12' : 'Prova realizada';

// motor
const eng = $('#engine');
onStatus(s => { eng.dataset.state = s.state; eng.querySelector('span').textContent = s.state === 'ready' ? 'PostgreSQL pronto' : s.state === 'loading' ? 'Iniciando PostgreSQL…' : s.state === 'error' ? 'PostgreSQL indisponível' : 'PostgreSQL'; eng.title = s.error ? String(s.error.message || s.error) : 'Motor PostgreSQL rodando no seu navegador (WebAssembly)'; });

// tema
const root = document.documentElement;
const saved = store.get('theme', null); if (saved) root.setAttribute('data-theme', saved);
$('#themeBtn').addEventListener('click', () => {
  const cur = root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = cur === 'dark' ? 'light' : 'dark'; root.setAttribute('data-theme', next); store.set('theme', next);
});

route();
// começa a baixar o motor SQL logo, para o laboratório abrir pronto
setTimeout(() => { getDB().catch(() => {}); }, 600);
