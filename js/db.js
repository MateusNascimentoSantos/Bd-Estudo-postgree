// Motor PostgreSQL (PGlite = PostgreSQL compilado para WebAssembly) rodando no navegador.
import { resetSchema } from './judge.js';

let dbp = null;
let status = { state: 'idle', error: null };
const subs = new Set();
function setStatus(state, error = null) { status = { state, error }; subs.forEach(f => f(status)); }
export function onStatus(fn) { subs.add(fn); fn(status); return () => subs.delete(fn); }

let chain = Promise.resolve();
// Fila: só um uso do banco por vez (laboratório e desafios compartilham a mesma conexão).
export function withDB(fn) {
  const run = chain.then(async () => fn(await getDB()));
  chain = run.catch(() => {});
  return run;
}

export function getDB() {
  if (!dbp) {
    setStatus('loading');
    dbp = (async () => {
      const { PGlite } = await import('../vendor/pglite/index.js');
      // O pacote do sistema de arquivos do Postgres é servido como .txt (o host só aceita certas extensões).
      let opts = {};
      try {
        const r = await fetch(new URL('../vendor/pglite/pglite.data.txt', import.meta.url));
        if (r.ok) opts = { fsBundle: new Blob([await r.arrayBuffer()]) };
      } catch (e) {}
      const db = new PGlite(opts);
      await db.waitReady;
      await db.exec('CREATE SCHEMA IF NOT EXISTS stroele; SET search_path = stroele, public;');
      setStatus('ready');
      return db;
    })().catch(e => { setStatus('error', e); dbp = null; throw e; });
  }
  return dbp;
}

export async function labSetup(db, dataset) {
  await resetSchema(db, 'stroele', dataset);
}

export async function schemaInfo(db, schema) {
  const q = async sql => (await db.query(sql, [schema])).rows;
  const cols = await q(`
    SELECT c.relname AS tabela, a.attname AS coluna, format_type(a.atttypid, a.atttypmod) AS tipo,
           a.attnotnull AS notnull, pg_get_expr(d.adbin, d.adrelid) AS padrao, c.reltuples
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
      LEFT JOIN pg_attrdef d ON d.adrelid = c.oid AND d.adnum = a.attnum
     WHERE n.nspname = $1 AND c.relkind IN ('r','p') ORDER BY c.relname, a.attnum`);
  const cons = await q(`
    SELECT (SELECT relname FROM pg_class WHERE oid = con.conrelid) AS tabela, con.conname AS nome, con.contype::text AS tipo,
           pg_get_constraintdef(con.oid) AS def,
           (SELECT array_agg(a.attname ORDER BY k.ord) FROM unnest(con.conkey) WITH ORDINALITY k(attnum, ord)
              JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = k.attnum) AS cols,
           (SELECT relname FROM pg_class WHERE oid = con.confrelid) AS ref
      FROM pg_constraint con JOIN pg_namespace n ON n.oid = con.connamespace WHERE n.nspname = $1 ORDER BY 1, 3, 2`);
  const views = await q(`SELECT viewname AS nome FROM pg_views WHERE schemaname = $1 ORDER BY 1`);
  const funcs = await q(`SELECT p.proname AS nome, pg_get_function_identity_arguments(p.oid) AS args, format_type(p.prorettype, NULL) AS ret
                           FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = $1 ORDER BY 1`);
  const trgs = await q(`SELECT t.tgname AS nome, c.relname AS tabela, pg_get_triggerdef(t.oid) AS def
                          FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace
                         WHERE n.nspname = $1 AND NOT t.tgisinternal ORDER BY 1`);
  const tables = [];
  const by = {};
  for (const r of cols) {
    if (!by[r.tabela]) { by[r.tabela] = { nome: r.tabela, cols: [], cons: [] }; tables.push(by[r.tabela]); }
    by[r.tabela].cols.push({ nome: r.coluna, tipo: r.tipo, notnull: r.notnull, padrao: r.padrao, pk: false, fk: false, uq: false });
  }
  for (const c of cons) {
    const t = by[c.tabela]; if (!t) continue;
    t.cons.push(c);
    for (const nm of (c.cols || [])) {
      const col = t.cols.find(x => x.nome === nm); if (!col) continue;
      if (c.tipo === 'p') col.pk = true; else if (c.tipo === 'f') col.fk = true; else if (c.tipo === 'u') col.uq = true;
    }
  }
  return { tables, views, funcs, trgs };
}
