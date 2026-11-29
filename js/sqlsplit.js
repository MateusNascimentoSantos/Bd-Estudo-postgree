// Divide um script em comandos, respeitando aspas, comentários e blocos $$ ... $$.
export function splitStatements(sql) {
  const out = []; let i = 0, start = 0; const n = sql.length;
  const push = end => {
    const raw = sql.slice(start, end); const text = raw.trim();
    const hasCode = text.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').trim().length > 0;
    if (hasCode) { const lead = raw.length - raw.trimStart().length; out.push({ text, offset: start + lead }); }
  };
  while (i < n) {
    const c = sql[i], d = sql[i + 1];
    if (c === '-' && d === '-') { while (i < n && sql[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { let depth = 1; i += 2; while (i < n && depth) { if (sql[i] === '/' && sql[i + 1] === '*') { depth++; i += 2; } else if (sql[i] === '*' && sql[i + 1] === '/') { depth--; i += 2; } else i++; } continue; }
    if (c === "'") { i++; while (i < n) { if (sql[i] === "'" && sql[i + 1] === "'") i += 2; else if (sql[i] === "'") { i++; break; } else i++; } continue; }
    if (c === '"') { i++; while (i < n && sql[i] !== '"') i++; i++; continue; }
    if (c === '$') {
      const m = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i));
      if (m) { const tag = m[0]; const end = sql.indexOf(tag, i + tag.length); i = end < 0 ? n : end + tag.length; continue; }
    }
    if (c === ';') { push(i + 1); start = i + 1; }
    i++;
  }
  push(n);
  return out;
}
