import { h } from './util.js';
import { highlight } from './hl.js';

// Editor de SQL: textarea transparente sobre um <pre> com a coloração.
export function createEditor({ value = '', onRun, placeholder = '', minRows = 8 } = {}) {
  const pre = h('pre', { class: 'ed-hl', 'aria-hidden': 'true' });
  const ta = h('textarea', { class: 'ed-ta', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', placeholder, rows: minRows, 'aria-label': 'Editor SQL' });
  const wrap = h('div', { class: 'editor' }, pre, ta);
  const paint = () => { pre.innerHTML = highlight(ta.value) + '\n'; };
  const sync = () => { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; };
  ta.addEventListener('input', paint);
  ta.addEventListener('scroll', sync);
  ta.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = ta.selectionStart, en = ta.selectionEnd;
      ta.setRangeText('  ', s, en, 'end'); paint();
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onRun && onRun(); }
  });
  ta.value = value; paint();
  return {
    el: wrap,
    getValue: () => ta.value,
    setValue: v => { ta.value = v; paint(); },
    getRunnable: () => { const s = ta.selectionStart, e = ta.selectionEnd; return e > s ? ta.value.slice(s, e) : ta.value; },
    hasSelection: () => ta.selectionEnd > ta.selectionStart,
    insert: txt => { const s = ta.selectionStart, e = ta.selectionEnd; ta.focus(); ta.setRangeText(txt, s, e, 'end'); paint(); },
    focus: () => ta.focus(),
    ta,
  };
}
