// Correção automática: roda o script do aluno e a solução em bancos iguais e compara os resultados.
import { DATASETS } from './datasets.js';

export async function resetSchema(db, schema, dataset) {
  try { await db.exec('ROLLBACK'); } catch (e) { /* sem transação aberta */ }
  await db.exec(`DROP SCHEMA IF EXISTS ${schema} CASCADE; CREATE SCHEMA ${schema}; SET search_path = ${schema}, public;`);
  const ds = DATASETS[dataset];
  if (ds && ds.sql) await db.exec(ds.sql);
}

export function norm(v) {
  if (v === null || v === undefined) return 'NULL';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'bigint') return String(v);
  if (typeof v === 'number') return String(Math.round(v * 1e6) / 1e6);
  if (typeof v === 'boolean') return v ? 't' : 'f';
  if (typeof v === 'string') {
    const t = v.trim();
    if (/^-?\d+(\.\d+)?$/.test(t)) return String(Math.round(Number(t) * 1e6) / 1e6);
    return t;
  }
  return JSON.stringify(v);
}

async function runAndGet(db, script) {
  const res = await db.exec(script, { rowMode: 'array' });
  const last = res[res.length - 1];
  if (!last || !last.fields || last.fields.length === 0) return { fields: [], rows: [], noRows: true };
  return { fields: last.fields.map(f => f.name), rows: last.rows.map(r => r.map(norm)), noRows: false };
}

export async function judge(db, ch, userScript, schema = 'desafio') {
  // 1) aluno
  await resetSchema(db, schema, ch.dataset);
  let user;
  try {
    const res = await db.exec(userScript, { rowMode: 'array' });
    if (ch.verifica) user = await runAndGet(db, ch.verifica);
    else {
      const last = res[res.length - 1];
      if (!last || !last.fields || last.fields.length === 0) return { ok: false, reason: 'O seu script não termina em um SELECT, então não há resultado para comparar.' };
      user = { fields: last.fields.map(f => f.name), rows: last.rows.map(r => r.map(norm)) };
    }
  } catch (e) {
    return { ok: false, reason: 'Erro ao executar: ' + (e.message || e), error: true };
  }
  // 2) solução
  await resetSchema(db, schema, ch.dataset);
  let sol;
  try {
    if (ch.verifica) await db.exec(ch.solucao);
    sol = ch.verifica ? await runAndGet(db, ch.verifica) : await runAndGet(db, ch.solucao);
  } catch (e) {
    return { ok: false, reason: 'Falha interna na solução de referência: ' + e.message };
  }
  const cmp = compare(user, sol, !!ch.ordenado);
  return { ...cmp, user, sol };
}

function compare(u, s, ordenado) {
  if (u.fields.length !== s.fields.length)
    return { ok: false, reason: `O resultado deveria ter ${s.fields.length} coluna(s), mas o seu tem ${u.fields.length}.` };
  const key = r => r.join('\u0001');
  let ur = u.rows.map(key), sr = s.rows.map(key);
  if (!ordenado) { ur = [...ur].sort(); sr = [...sr].sort(); }
  if (ur.length !== sr.length)
    return { ok: false, reason: `O resultado deveria ter ${sr.length} linha(s), mas o seu tem ${ur.length}.` };
  for (let i = 0; i < ur.length; i++) if (ur[i] !== sr[i])
    return { ok: false, reason: ordenado && [...ur].sort().join() === [...sr].sort().join() ? 'As linhas estão certas, mas a ordem está diferente da pedida.' : 'Há linhas com valores diferentes do esperado.' };
  return { ok: true, reason: 'Resultado idêntico ao esperado.' };
}
