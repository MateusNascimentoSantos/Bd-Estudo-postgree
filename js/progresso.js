import { h } from './util.js';
import { store } from './store.js';
import { sectionCount } from './estudo.js';
import { flashStats } from './flash.js';
import { quizStats, QUIZ_DECKS } from './quiz.js';
import { desafioStats } from './desafios.js';
import { confirmDialog } from './util.js';

export const EXAM = new Date(2026, 11, 3); // 03/12/2026
export function daysToExam() { const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((EXAM - t) / 864e5); }

const TOPICS = {
  fund: 'Fundamentos', ddl: 'CREATE e ALTER', dml: 'INSERT, UPDATE, DELETE', sel: 'SELECT e JOIN', agg: 'Agregação e subconsultas', prog: 'Funções e triggers', conc: 'Views, transações, segurança', oo: 'Objeto-relacional' };
const CH2TOPIC = { ddl: 'ddl', dml: 'dml', sel: 'sel', join: 'sel', agg: 'agg', sub: 'agg', prog: 'prog', conc: 'conc' };
const PLAN = [
  { days: [[2026, 10, 29], [2026, 10, 30]], t: 'Domingo e segunda', txt: 'Seções 3, 4, 5 e 6: criar, alterar e inserir. Refaça o laboratório da farmácia sem olhar e faça os desafios de CREATE, ALTER e INSERT.', secs: [3, 4, 5, 6], link: '#estudo-3' },
  { days: [[2026, 11, 1]], t: 'Terça', txt: 'Seções 7, 8, 9 e 10: SELECT, JOIN, agregação e subconsultas. É o bloco com mais exercícios.', secs: [7, 8, 9, 10], link: '#estudo-7' },
  { days: [[2026, 11, 2]], t: 'Quarta', txt: 'Seções 11, 12, 13 e 16 (leitura), flashcards e o simulado cronometrado.', secs: [11, 12, 13, 16], link: '#desafios-simulado' },
  { days: [[2026, 11, 3]], t: 'Quinta, dia da prova', txt: 'Só a cola da seção 15 e uma rodada de flashcards pela manhã.', secs: [15], link: '#estudo-15' },
];

export async function mountProgresso(root) {
  root.replaceChildren(h('p', { class: 'muted pad' }, 'Calculando…'));
  const [nsec, fs, qs, ds] = await Promise.all([sectionCount(), flashStats(), quizStats(), desafioStats()]);
  const studied = new Set(store.get('studied', []));
  const days = daysToExam();
  const tile = (n, l, sub) => h('div', { class: 'tile big' }, h('b', {}, n), h('span', {}, l), sub ? h('small', { class: 'muted' }, sub) : null);

  // domínio por tópico = média do que existe (flashcards dominados, acertos no quiz, desafios resolvidos)
  const topic = {};
  Object.keys(TOPICS).forEach(k => topic[k] = { f: [0, 0], q: [0, 0], c: [0, 0] });
  fs.cards.forEach(c => { const t = topic[c.deck]; if (!t) return; t.f[1]++; if ((fs.st[c.id] || {}).box >= 4) t.f[0]++; });
  qs.list.forEach(x => { const t = topic[x.deck]; if (!t) return; const s = qs.st[x.id]; if (s) { t.q[1] += s.r + s.w; t.q[0] += s.r; } });
  ds.items.forEach(c => { const t = topic[CH2TOPIC[c.deck]]; if (!t) return; t.c[1]++; if (ds.done[c.id]) t.c[0]++; });
  const sc = {}; Object.keys(topic).forEach(k => { const t = topic[k]; const parts = []; if (t.f[1]) parts.push(t.f[0] / t.f[1]); if (t.q[1]) parts.push(t.q[0] / t.q[1]); if (t.c[1]) parts.push(t.c[0] / t.c[1]); sc[k] = parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : 0; });
  const weak = Object.entries(sc).sort((a, b) => a[1] - b[1]).slice(0, 3);
  const LINK = { fund: '#estudo-7', ddl: '#estudo-3', dml: '#estudo-6', sel: '#estudo-8', agg: '#estudo-9', prog: '#estudo-12', conc: '#estudo-13', oo: '#estudo-16' };

  const todayKey = (() => { const t = new Date(); return [t.getFullYear(), t.getMonth(), t.getDate()].join('-'); })();
  const plan = h('div', { class: 'plan' }, PLAN.map(p => {
    const isToday = p.days.some(x => x.join('-') === todayKey); const all = p.secs.every(s => studied.has(s));
    return h('a', { class: 'plan-row' + (isToday ? ' today' : '') + (all ? ' done' : ''), href: p.link }, h('span', { class: 'plan-day' }, p.t, isToday ? h('em', {}, ' hoje') : null), h('span', {}, p.txt), h('span', { class: 'check' }, all ? '✓' : ''));
  }));

  const bar = (label, v, hint, href) => h('a', { class: 'tbar', href: href || '#progresso' }, h('span', { class: 'tb-l' }, label), h('span', { class: 'bar' }, h('i', { style: { width: Math.round(v * 100) + '%' } })), h('span', { class: 'tb-v' }, Math.round(v * 100) + '%'));
  const wrong = qs.list.filter(x => qs.st[x.id] && qs.st[x.id].w > 0).sort((a, b) => qs.st[b.id].w - qs.st[a.id].w).slice(0, 5);

  root.replaceChildren(h('div', { class: 'prog' },
    h('div', { class: 'prog-head' }, h('h2', {}, days > 0 ? `Faltam ${days} ${days === 1 ? 'dia' : 'dias'} para a prova` : days === 0 ? 'A prova é hoje' : 'A prova já passou'), h('p', { class: 'muted' }, 'Terceira avaliação de Banco de Dados (DCC060), 03/12/2026, escrita e sem consulta.')),
    h('div', { class: 'stat-tiles' },
      tile(`${studied.size}/${nsec}`, 'seções estudadas'), tile(`${fs.mastered}/${fs.total}`, 'flashcards dominados', `${fs.learning} em andamento`),
      tile(qs.right + qs.wrong ? Math.round(qs.right / (qs.right + qs.wrong) * 100) + '%' : '–', 'acertos no quiz', `${qs.right + qs.wrong} respostas`), tile(`${ds.solved}/${ds.total}`, 'desafios resolvidos')),
    h('div', { class: 'two' },
      h('section', { class: 'card' }, h('h3', {}, 'Domínio por assunto'), h('p', { class: 'muted small' }, 'Média entre flashcards dominados, acertos no quiz e desafios resolvidos.'), Object.entries(TOPICS).map(([k, l]) => bar(l, sc[k], '', LINK[k]))),
      h('section', { class: 'card' }, h('h3', {}, 'Onde focar agora'),
        weak.map(([k, v]) => h('a', { class: 'focus', href: LINK[k] }, h('b', {}, TOPICS[k]), h('span', { class: 'muted' }, v === 0 ? ' ainda não começou' : ` ${Math.round(v * 100)}% de domínio`))),
        wrong.length ? [h('h4', {}, 'Questões do quiz que mais errou'), ...wrong.map(x => h('div', { class: 'muted small wq' }, x.q.replace(/`/g, '')))] : null,
        h('div', { class: 'row' }, h('a', { class: 'btn', href: '#flashcards' }, 'Flashcards'), h('a', { class: 'btn', href: '#quiz' }, 'Quiz'), h('a', { class: 'btn', href: '#desafios' }, 'Desafios')))),
    h('section', { class: 'card' }, h('h3', {}, 'Plano até quinta (03/12)'), plan),
    h('div', { class: 'row end' }, h('button', { class: 'btn small bad', onClick: async () => { if (await confirmDialog('Zerar o progresso?', 'Apaga seções estudadas, flashcards, quiz, desafios e simulados deste navegador.', 'Zerar')) { store.reset(); mountProgresso(root); } } }, 'Zerar progresso'))));
}
