import { h } from './util.js';
import { schemaInfo, withDB } from './db.js';
import { erDiagram } from './er.js';
import { table as rsTable } from './results.js';

// Painel de estrutura (colunas, restrições, dados, objetos) de um schema.
export async function renderSchemaPanel(schema, { compact = false } = {}) {
  const root = h('div', { class: 'schema-panel' });
  const info = await withDB(db => schemaInfo(db, schema));
  if (!info.tables.length && !info.views.length) {
    root.append(h('p', { class: 'muted' }, 'Nenhuma tabela neste banco ainda. Crie tabelas com CREATE TABLE no editor.'));
    return root;
  }
  const er = erDiagram(info);
  if (er && !compact) root.append(h('details', { class: 'er-box-wrap', open: info.tables.length <= 9 ? true : null }, h('summary', {}, 'Diagrama das tabelas'), h('div', { class: 'er-scroll' }, er)));
  info.tables.forEach(t => {
    const body = h('div', { class: 'tbl-body' });
    const ct = h('table', { class: 'cols' }, h('thead', {}, h('tr', {}, ['coluna', 'tipo', 'nulo?', 'padrão'].map(x => h('th', {}, x)))),
      h('tbody', {}, t.cols.map(c => h('tr', {},
        h('td', {}, h('code', {}, c.nome), ' ', c.pk ? h('span', { class: 'badge pk' }, 'PK') : null, c.fk ? h('span', { class: 'badge fk' }, 'FK') : null, c.uq ? h('span', { class: 'badge uq' }, 'UQ') : null),
        h('td', {}, c.tipo), h('td', {}, c.notnull ? 'NOT NULL' : 'sim'), h('td', { class: 'muted' }, c.padrao || '')))));
    body.append(h('div', { class: 'rs-wrap' }, ct));
    if (t.cons.length) body.append(h('div', { class: 'cons' }, h('h4', {}, 'Restrições'), t.cons.map(c => h('div', { class: 'con' }, h('code', {}, c.nome), ': ', c.def))));
    const dataBox = h('div', { class: 'tbl-data' });
    const btn = h('button', { class: 'btn small', onClick: async () => {
      if (dataBox.childNodes.length) { dataBox.replaceChildren(); btn.textContent = 'Ver dados'; return; }
      btn.disabled = true;
      try {
        const r = await withDB(async db => { await db.exec(`SET search_path = ${schema}, public`); return db.query(`SELECT * FROM "${t.nome}" LIMIT 100`, [], { rowMode: 'array' }); });
        dataBox.append(r.rows.length ? rsTable(r.fields.map(f => f.name), r.rows) : h('p', { class: 'muted' }, 'Tabela vazia.'));
        btn.textContent = 'Ocultar dados';
      } catch (e) { dataBox.append(h('p', { class: 'muted' }, 'Erro: ' + e.message)); }
      btn.disabled = false;
    } }, 'Ver dados');
    body.append(btn, dataBox);
    root.append(h('details', { class: 'tbl', open: compact ? null : true }, h('summary', {}, h('b', {}, t.nome), h('span', { class: 'muted' }, `  ${t.cols.length} colunas`)), body));
  });
  const extra = [];
  if (info.views.length) extra.push(h('div', {}, h('h4', {}, 'Views'), info.views.map(v => h('div', {}, h('code', {}, v.nome)))));
  if (info.funcs.length) extra.push(h('div', {}, h('h4', {}, 'Funções'), info.funcs.map(f => h('div', {}, h('code', {}, `${f.nome}(${f.args}) → ${f.ret}`)))));
  if (info.trgs.length) extra.push(h('div', {}, h('h4', {}, 'Triggers'), info.trgs.map(t => h('div', {}, h('code', {}, t.nome), h('span', { class: 'muted' }, ` em ${t.tabela}`)))));
  if (extra.length) root.append(h('div', { class: 'objs' }, extra));
  return root;
}
