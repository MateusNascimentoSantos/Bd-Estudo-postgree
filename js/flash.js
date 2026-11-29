import { h, shuffle } from './util.js';
import { store } from './store.js';
import { md, enhance } from './md.js';

let DATA = null;
async function load() { return DATA || (DATA = await (await fetch('data/flashcards.json')).json()); }
export async function flashStats() {
  const d = await load(); const st = store.get('cards', {});
  const total = d.cards.length; let mastered = 0, learning = 0;
  d.cards.forEach(c => { const s = st[c.id]; if (s) { if (s.box >= 4) mastered++; else learning++; } });
  return { total, mastered, learning, fresh: total - mastered - learning, decks: d.decks, cards: d.cards, st };
}

const HOURS = [0, 0, 12, 24, 48, 96]; // intervalo por caixa
export async function mountFlash(root) {
  const d = await load();
  const stats = () => store.get('cards', {});
  let deck = store.get('flashDeck', 'all');
  let queue = [], idx = 0, flipped = false, session = null;

  const wrap = h('div', { class: 'flash' });
  root.replaceChildren(wrap);

  function counts(list) {
    const st = stats(); const now = Date.now();
    let fresh = 0, due = 0, mastered = 0;
    list.forEach(c => { const s = st[c.id]; if (!s) fresh++; else { if (s.due <= now) due++; if (s.box >= 4) mastered++; } });
    return { fresh, due, mastered, total: list.length };
  }
  const cardsOf = dk => d.cards.filter(c => dk === 'all' || c.deck === dk);

  function home() {
    session = null;
    const list = cardsOf(deck); const c = counts(list);
    const sel = h('select', { id: 'fc-deck', 'aria-label': 'Baralho', onChange: e => { deck = e.target.value; store.set('flashDeck', deck); home(); } },
      h('option', { value: 'all' }, `Todos os baralhos (${d.cards.length})`), ...Object.entries(d.decks).map(([k, v]) => h('option', { value: k, selected: k === deck ? true : null }, `${v} (${cardsOf(k).length})`)));
    wrap.replaceChildren(
      h('div', { class: 'fc-home' },
        h('h2', {}, 'Flashcards'),
        h('p', { class: 'muted' }, 'Leia a pergunta, tente responder de cabeça e vire o cartão. Quem você erra volta logo; quem você acerta volta em intervalos cada vez maiores.'),
        h('div', { class: 'row' }, h('label', { for: 'fc-deck' }, 'Baralho'), sel),
        h('div', { class: 'stat-tiles' },
          tile(c.due, 'para revisar'), tile(c.fresh, 'novos'), tile(c.mastered, 'dominados'), tile(c.total, 'no baralho')),
        h('div', { class: 'row' },
          h('button', { class: 'btn primary big', onClick: () => start('due') }, `Estudar agora (${c.due + Math.min(c.fresh, 15)})`),
          h('button', { class: 'btn big', onClick: () => start('all') }, 'Revisar o baralho todo'),
          h('button', { class: 'btn big', onClick: () => start('weak') }, 'Só os difíceis')),
        h('p', { class: 'muted small' }, 'Atalhos: Espaço vira o cartão · 1 errei · 2 acertei.')));
  }
  const tile = (n, l) => h('div', { class: 'tile' }, h('b', {}, n), h('span', {}, l));

  function start(mode) {
    const list = cardsOf(deck); const st = stats(); const now = Date.now();
    if (mode === 'due') {
      const due = list.filter(c => st[c.id] && st[c.id].due <= now);
      const fresh = list.filter(c => !st[c.id]).slice(0, 15);
      queue = shuffle([...due, ...fresh]);
    } else if (mode === 'weak') queue = shuffle(list.filter(c => !st[c.id] || st[c.id].box <= 2));
    else queue = shuffle(list);
    if (!queue.length) { wrap.replaceChildren(h('div', { class: 'fc-home' }, h('h2', {}, 'Nada para revisar agora'), h('p', { class: 'muted' }, 'Todos os cartões deste baralho estão em dia. Volte mais tarde ou revise o baralho todo.'), h('button', { class: 'btn', onClick: home }, 'Voltar'))); return; }
    idx = 0; flipped = false; session = { total: queue.length, right: 0, wrong: 0 }; draw();
  }

  function rate(ok) {
    const c = queue[idx]; const st = store.get('cards', {}); const s = st[c.id] || { box: 0, due: 0, seen: 0, lapses: 0 };
    s.seen++;
    if (ok) { s.box = Math.min(5, s.box + 1); s.due = Date.now() + HOURS[s.box] * 3600e3; session.right++; }
    else { s.box = 1; s.due = Date.now(); s.lapses++; session.wrong++; queue.push(c); }
    st[c.id] = s; store.set('cards', st);
    idx++; flipped = false;
    if (idx >= queue.length) return finish();
    draw();
  }

  function finish() {
    const s = session; document.removeEventListener('keydown', onKey);
    wrap.replaceChildren(h('div', { class: 'fc-home' }, h('h2', {}, 'Sessão concluída'),
      h('div', { class: 'stat-tiles' }, tile(s.right, 'acertos'), tile(s.wrong, 'erros (voltaram à fila)'), tile(s.total, 'cartões')),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', onClick: () => { home(); } }, 'Voltar ao início'), h('button', { class: 'btn', onClick: () => start('due') }, 'Mais uma rodada'))));
  }

  function draw() {
    document.removeEventListener('keydown', onKey); document.addEventListener('keydown', onKey);
    const c = queue[idx];
    const front = h('div', { class: 'fc-face front' }, h('div', { class: 'fc-deck' }, d.decks[c.deck]), h('div', { class: 'fc-q', html: md(c.front) }), h('p', { class: 'muted small fc-hint' }, 'Toque para virar'));
    const back = h('div', { class: 'fc-face back' }, h('div', { class: 'fc-deck' }, 'Resposta'), h('div', { class: 'fc-qsmall muted', html: md(c.front) }), h('div', { class: 'fc-a prose', html: md(c.back) }));
    enhance(back, { run: false });
    const cardEl = h('div', { class: 'fc-card' + (flipped ? ' flipped' : ''), role: 'button', tabindex: '0', 'aria-label': 'Virar cartão', onClick: flip }, front, back);
    const pct = Math.round(idx / queue.length * 100);
    wrap.replaceChildren(h('div', { class: 'fc-study' },
      h('div', { class: 'fc-top' }, h('button', { class: 'btn small', onClick: () => { document.removeEventListener('keydown', onKey); home(); } }, '← Sair'),
        h('div', { class: 'bar' }, h('i', { style: { width: pct + '%' } })), h('span', { class: 'muted small' }, `${idx + 1} / ${queue.length}`)),
      cardEl,
      h('div', { class: 'fc-actions' }, flipped
        ? [h('button', { class: 'btn bad', onClick: () => rate(false) }, 'Errei (1)'), h('button', { class: 'btn good', onClick: () => rate(true) }, 'Acertei (2)')]
        : h('button', { class: 'btn primary', onClick: flip }, 'Virar cartão (Espaço)'))));
  }
  function flip() { flipped = !flipped; draw(); }
  function onKey(e) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
    else if (flipped && e.key === '1') rate(false);
    else if (flipped && e.key === '2') rate(true);
  }
  home();
  return () => document.removeEventListener('keydown', onKey);
}
