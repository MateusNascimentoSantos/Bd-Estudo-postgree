import { h, $, copyText } from './util.js';
import { store } from './store.js';
import { md, enhance, hideAnswers } from './md.js';

let SECTIONS = null;
async function load() {
  if (SECTIONS) return SECTIONS;
  const txt = await (await fetch('data/aula.md')).text();
  const parts = txt.split(/^## /m); parts.shift(); // descarta o título e a introdução do arquivo
  const secs = [];
  for (const p of parts) {
    const nl = p.indexOf('\n'); const title = p.slice(0, nl).trim(); const body = p.slice(nl + 1);
    if (/^Gabarito/i.test(title) && secs.length) { secs[secs.length - 1].md += '\n\n## ' + title + '\n' + body; continue; }
    const m = /^(\d+)\.\s*(.*)$/.exec(title);
    secs.push({ n: m ? Number(m[1]) : 0, titulo: m ? m[2] : title, md: body });
  }
  SECTIONS = secs; return secs;
}
export async function sectionCount() { return (await load()).length; }

const TAGS = { 1: 'Guia', 2: 'Base', 3: 'Alto', 4: 'Alto', 5: 'Alto', 6: 'Alto', 7: 'Alto', 8: 'Alto', 9: 'Alto', 10: 'Alto', 11: 'Médio', 12: 'Médio', 13: 'Conceito', 14: 'Prova', 15: 'Revisão', 16: 'Conceito' };

export async function mountEstudo(root, param) {
  root.replaceChildren(h('p', { class: 'muted pad' }, 'Carregando aula…'));
  const secs = await load();
  const studied = () => new Set(store.get('studied', []));
  let cur = Number(param) || store.get('estudoCur', 1);
  if (!secs.find(s => s.n === cur)) cur = secs[0].n;

  const side = h('nav', { class: 'toc', 'aria-label': 'Seções da aula' });
  const article = h('article', { class: 'prose' });
  const foot = h('div', { class: 'estudo-foot' });
  const search = h('input', { type: 'search', id: 'estudo-q', placeholder: 'Buscar na aula…', 'aria-label': 'Buscar na aula', class: 'search' });
  const found = h('div', { class: 'found', hidden: true });
  const sel = h('select', { class: 'sec-select', 'aria-label': 'Seção', onChange: e => go(Number(e.target.value)) });

  function drawToc() {
    const st = studied();
    side.replaceChildren(search, found, ...secs.map(s => h('button', { class: 'toc-item' + (s.n === cur ? ' on' : ''), onClick: () => go(s.n) },
      h('span', { class: 'toc-n' }, s.n), h('span', { class: 'toc-t' }, s.titulo), h('span', { class: 'toc-tag t-' + (TAGS[s.n] || '') }, TAGS[s.n] || ''), st.has(s.n) ? h('span', { class: 'check', title: 'Estudada' }, '✓') : null)));
    sel.replaceChildren(...secs.map(s => h('option', { value: s.n, selected: s.n === cur ? true : null }, `${s.n}. ${s.titulo}${st.has(s.n) ? '  ✓' : ''}`)));
  }
  function go(n) { cur = n; store.set('estudoCur', n); history.replaceState(null, '', '#estudo-' + n); draw(); window.scrollTo({ top: 0 }); }

  function draw() {
    const s = secs.find(x => x.n === cur);
    article.innerHTML = '<h2>' + s.n + '. ' + s.titulo.replace(/</g, '&lt;') + '</h2>' + md(s.md);
    enhance(article); hideAnswers(article);
    drawToc();
    const st = studied(); const idx = secs.indexOf(s);
    const done = st.has(cur);
    foot.replaceChildren(
      h('button', { class: 'btn ' + (done ? '' : 'primary'), onClick: () => { const set = studied(); done ? set.delete(cur) : set.add(cur); store.set('studied', [...set]); draw(); } }, done ? '✓ Estudada (desmarcar)' : 'Marcar como estudada'),
      h('span', { class: 'spacer' }),
      idx > 0 ? h('button', { class: 'btn', onClick: () => go(secs[idx - 1].n) }, '← ' + secs[idx - 1].titulo) : null,
      idx < secs.length - 1 ? h('button', { class: 'btn', onClick: () => go(secs[idx + 1].n) }, secs[idx + 1].titulo + ' →') : null);
  }

  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    if (q.length < 2) { found.hidden = true; return; }
    const hits = [];
    secs.forEach(s => { const t = (s.titulo + '\n' + s.md); const low = t.toLowerCase(); let i = low.indexOf(q), c = 0; if (i >= 0) { while (i >= 0 && c < 99) { c++; i = low.indexOf(q, i + 1); } const j = low.indexOf(q); hits.push({ s, c, snip: t.slice(Math.max(0, j - 30), j + 70).replace(/\s+/g, ' ') }); } });
    found.hidden = false;
    found.replaceChildren(...(hits.length ? hits.slice(0, 8).map(x => h('button', { class: 'found-item', onClick: () => { go(x.s.n); } }, h('b', {}, `${x.s.n}. ${x.s.titulo}`), h('span', { class: 'muted small' }, ` ${x.c}×  …${x.snip}…`))) : [h('p', { class: 'muted small' }, 'Nada encontrado.')]));
  });

  const layout = h('div', { class: 'estudo' }, side, h('div', { class: 'estudo-main' }, h('div', { class: 'sel-wrap' }, sel), article, foot));
  root.replaceChildren(layout);
  draw();
}
