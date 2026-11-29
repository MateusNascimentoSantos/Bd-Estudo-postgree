import { h, shuffle } from './util.js';
import { store } from './store.js';
import { md, enhance } from './md.js';

let DATA = null;
async function load() { return DATA || (DATA = await (await fetch('data/quiz.json')).json()); }
export async function quizStats() {
  const q = await load(); const st = store.get('quiz', {});
  let seen = 0, right = 0, wrong = 0;
  q.forEach(x => { const s = st[x.id]; if (s) { seen++; right += s.r; wrong += s.w; } });
  return { total: q.length, seen, right, wrong, list: q, st };
}
const DECKS = { fund: 'Fundamentos', ddl: 'CREATE e ALTER', dml: 'INSERT, UPDATE, DELETE', sel: 'SELECT e JOIN', agg: 'Agregação e subconsultas', prog: 'Funções e triggers', conc: 'Views, transações, segurança, índices', oo: 'Objeto-relacional' };
export const QUIZ_DECKS = DECKS;

export async function mountQuiz(root) {
  const all = await load();
  const wrap = h('div', { class: 'quiz' }); root.replaceChildren(wrap);
  let deck = 'all', n = 10;
  let qs = [], i = 0, score = 0, wrongIds = [], answered = false;

  function home() {
    const st = store.get('quiz', {});
    const pool = deck === 'all' ? all : all.filter(x => x.deck === deck);
    const pend = pool.filter(x => st[x.id] && st[x.id].w > st[x.id].r).length;
    wrap.replaceChildren(h('div', { class: 'fc-home' },
      h('h2', {}, 'Quiz conceitual'),
      h('p', { class: 'muted' }, 'Questões de múltipla escolha sobre os conceitos da prova. Cada resposta vem com a explicação.'),
      h('div', { class: 'row' }, h('label', { for: 'qz-deck' }, 'Assunto'),
        h('select', { id: 'qz-deck', onChange: e => { deck = e.target.value; home(); } }, h('option', { value: 'all' }, `Tudo (${all.length})`), ...Object.entries(DECKS).map(([k, v]) => h('option', { value: k, selected: k === deck ? true : null }, `${v} (${all.filter(x => x.deck === k).length})`))),
        h('label', { for: 'qz-n' }, 'Questões'),
        h('select', { id: 'qz-n', onChange: e => { n = Number(e.target.value); } }, [5, 10, 20, 100].map(v => h('option', { value: v, selected: v === n ? true : null }, v === 100 ? 'Todas' : v)))),
      h('div', { class: 'row' }, h('button', { class: 'btn primary big', onClick: () => start(pool) }, 'Começar'),
        pend ? h('button', { class: 'btn big', onClick: () => start(pool.filter(x => st[x.id] && st[x.id].w > st[x.id].r)) }, `Refazer as que errei (${pend})`) : null)));
  }
  function start(pool) { qs = shuffle(pool).slice(0, n); i = 0; score = 0; wrongIds = []; draw(); }

  function draw() {
    answered = false;
    const q = qs[i];
    const order = shuffle(q.opts.map((t, k) => ({ t, k })));
    const fb = h('div', { class: 'qz-fb', hidden: true });
    const next = h('button', { class: 'btn primary', hidden: true, onClick: () => { i++; i < qs.length ? draw() : end(); } }, i < qs.length - 1 ? 'Próxima' : 'Ver resultado');
    const opts = order.map((o, idx) => h('button', { class: 'qz-opt', onClick: ev => pick(o.k, ev.currentTarget) }, h('span', { class: 'qz-l' }, 'ABCD'[idx]), h('span', { html: md(o.t).replace(/^<p>|<\/p>\s*$/g, '') })));
    function pick(k, btn) {
      if (answered) return; answered = true;
      const ok = k === q.ans;
      const st = store.get('quiz', {}); const s = st[q.id] || { r: 0, w: 0 }; ok ? s.r++ : s.w++; st[q.id] = s; store.set('quiz', st);
      if (ok) score++; else wrongIds.push(q.id);
      opts.forEach((b, idx) => { b.disabled = true; if (order[idx].k === q.ans) b.classList.add('right'); });
      if (!ok) btn.classList.add('wrong');
      fb.hidden = false; fb.className = 'qz-fb ' + (ok ? 'ok' : 'bad');
      fb.replaceChildren(h('b', {}, ok ? 'Correto. ' : 'Não foi essa. '), h('span', { html: md(q.why).replace(/^<p>|<\/p>\s*$/g, '') }));
      next.hidden = false; next.focus();
    }
    const qEl = h('div', { class: 'qz-q prose', html: md(q.q) });
    wrap.replaceChildren(h('div', { class: 'qz' },
      h('div', { class: 'fc-top' }, h('button', { class: 'btn small', onClick: home }, '← Sair'), h('div', { class: 'bar' }, h('i', { style: { width: Math.round(i / qs.length * 100) + '%' } })), h('span', { class: 'muted small' }, `${i + 1} / ${qs.length}`)),
      h('div', { class: 'fc-deck' }, DECKS[q.deck]), qEl, h('div', { class: 'qz-opts' }, opts), fb, h('div', { class: 'row' }, next)));
  }
  function end() {
    const pct = Math.round(score / qs.length * 100);
    wrap.replaceChildren(h('div', { class: 'fc-home' }, h('h2', {}, `${score} de ${qs.length} (${pct}%)`),
      h('p', { class: 'muted' }, pct >= 80 ? 'Muito bem. Passe para os desafios de SQL.' : pct >= 50 ? 'Bom caminho. Revise as que errou e tente de novo.' : 'Vale reler as seções relacionadas e refazer o quiz.'),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', onClick: home }, 'Voltar'),
        wrongIds.length ? h('button', { class: 'btn', onClick: () => start(all.filter(x => wrongIds.includes(x.id))) }, `Refazer as ${wrongIds.length} que errei`) : null)));
  }
  home();
}
