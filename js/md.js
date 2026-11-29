import { h, copyText } from './util.js';
import { highlight } from './hl.js';

export function md(text) { return window.marked.parse(text, { gfm: true, breaks: false }); }

// Aplica coloração, botões e blocos de resposta a um trecho já renderizado.
export function enhance(root, { run = true } = {}) {
  root.querySelectorAll('pre > code').forEach(code => {
    const pre = code.parentElement; const src = code.textContent.replace(/\n$/, '');
    const lang = (code.className.match(/language-(\w+)/) || [])[1] || 'sql';
    code.innerHTML = highlight(src);
    const bar = h('div', { class: 'cb-bar' }, h('span', { class: 'cb-lang' }, lang.toUpperCase()),
      h('span', { class: 'cb-actions' },
        h('button', { class: 'cb-btn', onClick: () => copyText(src) }, 'Copiar'),
        run && lang === 'sql' ? h('button', { class: 'cb-btn run', title: 'Abrir no Laboratório', onClick: () => { import('./store.js').then(m => { m.store.set('labIncoming', src); location.hash = '#lab'; }); } }, '▶ Testar no Lab') : null));
    const box = h('div', { class: 'codebox' }, bar); pre.replaceWith(box); box.append(pre);
  });
  root.querySelectorAll('table').forEach(t => { const w = h('div', { class: 'tbl-scroll' }); t.replaceWith(w); w.append(t); });
}

// Esconde as respostas atrás de um <details> para o aluno tentar antes.
export function hideAnswers(article) {
  const kids = [...article.children];
  let i = 0;
  while (i < kids.length) {
    const el = kids[i];
    const isAns = el.tagName === 'P' && /^Resposta/.test((el.firstElementChild && el.firstElementChild.tagName === 'STRONG' ? el.firstElementChild.textContent : '').trim());
    const isGab = el.tagName === 'H2' && /^Gabarito/.test(el.textContent.trim());
    if (isAns || isGab) {
      const det = h('details', { class: 'resposta' }, h('summary', {}, isGab ? 'Mostrar o gabarito completo' : 'Ver resposta'));
      el.before(det);
      let j = i;
      if (isGab) { j = i + 1; } else { det.append(el); j = i + 1; }
      while (j < kids.length && !(isAns ? /^H[23]$/.test(kids[j].tagName) : false)) { det.append(kids[j]); j++; }
      if (isGab) det.prepend(el);
      i = j;
    } else i++;
  }
}
