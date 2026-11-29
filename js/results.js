import { h, esc } from './util.js';
import { highlight } from './hl.js';
import { explainError } from './errors.js';

export function cell(v) {
  if (v === null || v === undefined) return h('td', { class: 'null' }, 'NULL');
  if (v instanceof Date) return h('td', {}, v.toISOString().slice(0, 10));
  if (typeof v === 'number' || typeof v === 'bigint') return h('td', { class: 'num' }, String(v));
  if (typeof v === 'boolean') return h('td', {}, v ? 't' : 'f');
  if (typeof v === 'object') return h('td', {}, JSON.stringify(v));
  const s = String(v);
  return h('td', { class: /^-?\d+(\.\d+)?$/.test(s) && !/^0\d/.test(s) ? 'num' : '' }, s);
}

export function table(fields, rows, { limit = 200 } = {}) {
  const shown = rows.slice(0, limit);
  const t = h('table', { class: 'rs' },
    h('thead', {}, h('tr', {}, fields.map(f => h('th', {}, f)))),
    h('tbody', {}, shown.map(r => h('tr', {}, r.map(cell)))));
  const box = h('div', { class: 'rs-wrap' }, t);
  if (rows.length > limit) box.append(h('p', { class: 'muted small' }, `Mostrando ${limit} de ${rows.length} linhas.`));
  return box;
}

// Cartão com o resultado de um comando executado.
const echo = sql => { const t = sql.replace(/^(\s*--[^\n]*\n)+/g, '').replace(/\s+/g, ' ').trim(); return t.length > 160 ? t.slice(0, 160) + ' …' : t; };

export function resultCard({ n, sql, res, ms, notices }) {
  const isRows = res && res.fields && res.fields.length > 0;
  const tag = isRows ? `${res.rows.length} linha${res.rows.length === 1 ? '' : 's'}` : (res.command ? `${res.command}${res.affectedRows ? ' ' + res.affectedRows : ''}` : 'OK');
  const card = h('div', { class: 'rcard ok' },
    h('div', { class: 'rhead' }, h('span', { class: 'ico ok' }, '✓'), h('code', { class: 'sqlline', html: highlight(echo(sql)) }),
      h('span', { class: 'meta' }, `${tag} · ${ms} ms`)));
  (notices || []).forEach(m => card.append(h('div', { class: 'notice' }, h('b', {}, 'NOTICE: '), m)));
  if (isRows) card.append(table(res.fields.map(f => f.name), res.rows));
  return card;
}

export function errorCard({ sql, error, offset, scriptText }) {
  const x = explainError(error);
  const card = h('div', { class: 'rcard err' },
    h('div', { class: 'rhead' }, h('span', { class: 'ico err' }, '✕'), h('code', { class: 'sqlline', html: highlight(echo(sql)) })),
    h('div', { class: 'errbody' },
      h('p', { class: 'errmsg' }, x.message),
      x.detail ? h('p', { class: 'muted' }, x.detail) : null,
      x.hint ? h('p', { class: 'muted' }, 'Dica do PostgreSQL: ' + x.hint) : null));
  if (error && error.position && sql) {
    const pos = Number(error.position) - 1;
    const before = sql.slice(0, pos); const line = before.split('\n').length;
    const lineText = sql.split('\n')[line - 1] || '';
    const col = pos - (before.lastIndexOf('\n') + 1);
    card.querySelector('.errbody').append(h('pre', { class: 'errpos' }, lineText + '\n' + ' '.repeat(Math.max(0, col)) + '^'));
  }
  if (x.dica) card.append(h('div', { class: 'explain' }, h('b', {}, x.titulo + '. '), x.dica));
  return card;
}
