// Diagrama ER simples, gerado a partir do catálogo: tabelas em colunas por "profundidade" de dependência.
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}, txt) => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (txt !== undefined) e.textContent = txt; return e; };

export function erDiagram(info) {
  const tables = info.tables;
  if (!tables.length) return null;
  const fks = [];
  tables.forEach(t => t.cons.filter(c => c.tipo === 'f').forEach(c => fks.push({ from: t.nome, to: c.ref, cols: c.cols || [] })));
  const depth = {}; const get = (n, seen = new Set()) => {
    if (depth[n] !== undefined) return depth[n]; if (seen.has(n)) return 0; seen.add(n);
    const parents = fks.filter(f => f.from === n && f.to !== n).map(f => f.to);
    return depth[n] = parents.length ? 1 + Math.max(...parents.map(p => get(p, seen))) : 0;
  };
  tables.forEach(t => get(t.nome));
  const W = 214, RH = 18, HH = 26, GX = 70, GY = 22, PAD = 16;
  const colsN = Math.max(...Object.values(depth)) + 1;
  const layers = Array.from({ length: colsN }, () => []);
  tables.forEach(t => layers[depth[t.nome]].push(t));
  const pos = {}; let height = 0;
  layers.forEach((layer, ci) => {
    let y = PAD;
    layer.forEach(t => { const hgt = HH + t.cols.length * RH + 6; pos[t.nome] = { x: PAD + ci * (W + GX), y, h: hgt, t }; y += hgt + GY; });
    height = Math.max(height, y);
  });
  const width = PAD * 2 + colsN * W + (colsN - 1) * GX;
  const svg = el('svg', { viewBox: `0 0 ${width} ${height}`, width, height, class: 'er-svg', role: 'img', 'aria-label': 'Diagrama das tabelas e chaves estrangeiras' });
  const gl = el('g'); svg.append(gl);
  fks.forEach(f => {
    const a = pos[f.from], b = pos[f.to]; if (!a || !b || a === b) return;
    const ci = a.t.cols.findIndex(c => f.cols.includes(c.nome));
    const y1 = a.y + HH + (ci < 0 ? 0 : ci) * RH + RH / 2, y2 = b.y + HH / 2;
    const left = b.x + W <= a.x;
    const x1 = left ? a.x : a.x + W, x2 = left ? b.x + W : b.x;
    const dx = Math.max(30, Math.abs(x1 - x2) / 2) * (left ? -1 : 1);
    gl.append(el('path', { d: `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`, class: 'er-line', 'marker-end': 'url(#arr)' }));
  });
  const defs = el('defs'); const mk = el('marker', { id: 'arr', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' });
  mk.append(el('path', { d: 'M0,0 L10,5 L0,10 z', class: 'er-arrow' })); defs.append(mk); svg.prepend(defs);
  Object.values(pos).forEach(p => {
    const g = el('g'); g.append(el('rect', { x: p.x, y: p.y, width: W, height: p.h, rx: 6, class: 'er-box' }));
    g.append(el('rect', { x: p.x, y: p.y, width: W, height: HH, rx: 6, class: 'er-head' }));
    g.append(el('text', { x: p.x + 10, y: p.y + 17, class: 'er-title' }, p.t.nome));
    p.t.cols.forEach((c, i) => {
      const y = p.y + HH + i * RH + 13;
      g.append(el('text', { x: p.x + 10, y, class: 'er-col' + (c.pk ? ' pk' : '') }, c.nome));
      const tag = [c.pk ? 'PK' : '', c.fk ? 'FK' : ''].filter(Boolean).join(' ');
      if (tag) g.append(el('text', { x: p.x + W - 8, y, class: 'er-tag', 'text-anchor': 'end' }, tag));
    });
    svg.append(g);
  });
  return svg;
}
