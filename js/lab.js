import { h, $, copyText, toast, confirmDialog } from './util.js';
import { store } from './store.js';
import { withDB, labSetup, onStatus } from './db.js';
import { DATASETS } from './datasets.js';
import { createEditor } from './editor.js';
import { splitStatements } from './sqlsplit.js';
import { resultCard, errorCard } from './results.js';
import { renderSchemaPanel } from './tabelas.js';
import { highlight } from './hl.js';

const CHIPS = [
  ['CREATE TABLE', 'CREATE TABLE nome (\n  id serial PRIMARY KEY,\n  nome varchar(50) NOT NULL\n);'], ['PRIMARY KEY', 'PRIMARY KEY'], ['REFERENCES', 'REFERENCES tabela(coluna)'],
  ['NOT NULL', 'NOT NULL'], ['UNIQUE', 'UNIQUE'], ['DEFAULT', "DEFAULT ''"], ['CHECK', 'CHECK ()'], ['ON DELETE CASCADE', 'ON DELETE CASCADE'],
  ['ALTER TABLE', 'ALTER TABLE tabela ADD COLUMN coluna tipo;'], ['INSERT', 'INSERT INTO tabela (col1, col2) VALUES (v1, v2);'], ['UPDATE', 'UPDATE tabela SET col = valor WHERE cond;'],
  ['DELETE', 'DELETE FROM tabela WHERE cond;'], ['SELECT', 'SELECT * FROM tabela;'], ['JOIN', 'INNER JOIN tabela2 b ON a.id = b.id_a'], ['LEFT JOIN', 'LEFT JOIN tabela2 b ON a.id = b.id_a'],
  ['GROUP BY', 'GROUP BY coluna'], ['HAVING', 'HAVING COUNT(*) > 1'], ['NOT EXISTS', 'NOT EXISTS (SELECT 1 FROM t2 WHERE t2.id = t1.id)'],
  ['FUNCTION', "CREATE OR REPLACE FUNCTION f(p integer) RETURNS integer AS $$\nBEGIN\n  RETURN p * 2;\nEND;\n$$ LANGUAGE plpgsql;"],
  ['TRIGGER', "CREATE OR REPLACE FUNCTION f_trg() RETURNS trigger AS $$\nBEGIN\n  RETURN NEW;\nEND;\n$$ LANGUAGE plpgsql;\n\nCREATE TRIGGER t_exemplo BEFORE INSERT ON tabela\n  FOR EACH ROW EXECUTE FUNCTION f_trg();"],
  ['BEGIN', 'BEGIN;'], ['COMMIT', 'COMMIT;'], ['ROLLBACK', 'ROLLBACK;'],
];
const EXAMPLES = {
  farmacia: [
    ['Produtos com fabricante (LEFT JOIN)', 'SELECT p.nome_comercial, f.nome AS fabricante\n  FROM produto p LEFT JOIN fabricante f ON f.cgc = p.cgc\n ORDER BY p.numero;'],
    ['Total em estoque por fabricante', 'SELECT f.nome, SUM(p.quantidade * p.preco_unitario) AS total_estoque\n  FROM fabricante f INNER JOIN produto p ON (p.cgc = f.cgc)\n GROUP BY f.cgc, f.nome\nHAVING SUM(p.quantidade * p.preco_unitario) > 1000;'],
    ['Produtos nunca vendidos', "SELECT p.numero, p.nome_comercial FROM produto p\n WHERE NOT EXISTS (SELECT 1 FROM perfumaria_venda pv WHERE pv.numero_perfume = p.numero)\n   AND NOT EXISTS (SELECT 1 FROM medicamento_receita_venda m WHERE m.numero_medicamento = p.numero);"],
    ['Testar chave estrangeira (deve falhar)', "INSERT INTO produto VALUES ('000099', 'Teste', 'X', 1, 1.00, 'ZZZZ');"],
  ],
  empresa: [
    ['Média de idade por departamento', 'SELECT codigo_departamento, AVG(idade) FROM empregado\n GROUP BY codigo_departamento HAVING AVG(idade) > 30;'],
    ['Empregados e departamento', 'SELECT e.nome, d.nome AS departamento\n  FROM empregado e INNER JOIN departamento d ON e.codigo_departamento = d.codigo;'],
  ],
  vazio: [
    ['Criar uma tabela', "CREATE TABLE cliente (\n  cpf char(11) PRIMARY KEY,\n  nome varchar(60) NOT NULL,\n  email varchar(80) UNIQUE,\n  cidade varchar(40) DEFAULT 'Juiz de Fora'\n);\n\nINSERT INTO cliente (cpf, nome, email) VALUES ('11111111111', 'Ana', 'ana@x.com');\nSELECT * FROM cliente;"],
  ],
};
const DEFAULT_SQL = '-- Escreva seu SQL e use Ctrl+Enter para executar.\n-- Se selecionar um trecho, só ele é executado.\nSELECT f.nome, SUM(p.quantidade * p.preco_unitario) AS total_estoque\n  FROM fabricante f\n INNER JOIN produto p ON (p.cgc = f.cgc)\n GROUP BY f.cgc, f.nome\nHAVING SUM(p.quantidade * p.preco_unitario) > 1000;';

let ready = null; // promessa de preparo do banco do laboratório
export function ensureLab() {
  if (!ready) ready = withDB(async db => { await labSetup(db, store.get('labDataset', 'farmacia')); });
  return ready;
}

export async function runScript(sql, { stopOnError = true, schema = 'stroele' } = {}) {
  const stmts = splitStatements(sql);
  const out = []; let okCount = 0;
  for (const s of stmts) {
    const notices = [];
    const t0 = performance.now();
    try {
      const res = await withDB(async db => {
        await db.exec(`SET search_path = ${schema}, public`);
        const r = await db.exec(s.text, { rowMode: 'array', onNotice: n => notices.push(n.message) });
        return r[r.length - 1];
      });
      out.push({ ok: true, sql: s.text, res, ms: Math.round(performance.now() - t0), notices });
      okCount++;
    } catch (e) {
      out.push({ ok: false, sql: s.text, error: e });
      if (stopOnError) break;
    }
  }
  return { out, okCount, total: stmts.length };
}

export function mountLab(root) {
  root.replaceChildren();
  const ds = store.get('labDataset', 'farmacia');
  const view = h('div', { class: 'lab' });
  root.append(view);

  const subtabs = ['Editor', 'Tabelas', 'Histórico'];
  let cur = 'Editor';
  const nav = h('div', { class: 'subtabs', role: 'tablist' }, subtabs.map(t => h('button', { role: 'tab', class: 'subtab', 'data-t': t, onClick: () => show(t) }, t)));
  const panels = { Editor: h('div', { class: 'panel' }), Tabelas: h('div', { class: 'panel' }), Histórico: h('div', { class: 'panel' }) };

  // ---- editor
  const results = h('div', { class: 'results', 'aria-live': 'polite' });
  const status = h('span', { class: 'pill' }, h('i', { class: 'dot' }), h('span', {}, 'stroele'));
  const dsSel = h('select', { id: 'lab-ds', 'aria-label': 'Banco de exemplo', onChange: async e => {
    const ok = await confirmDialog('Trocar o banco?', 'O banco atual será apagado e substituído pelo banco escolhido. O texto do editor continua.', 'Trocar');
    if (!ok) { e.target.value = store.get('labDataset', 'farmacia'); return; }
    store.set('labDataset', e.target.value); await reload(); buildExamples();
  } }, Object.entries(DATASETS).map(([k, v]) => h('option', { value: k, selected: k === ds ? true : null }, v.nome)));
  const dsDesc = h('span', { class: 'muted small' }, DATASETS[ds].desc);
  const examples = h('select', { id: 'lab-ex', 'aria-label': 'Exemplos', onChange: e => { const i = e.target.value; if (i === '') return; const ex = EXAMPLES[store.get('labDataset', 'farmacia')][Number(i)]; editor.setValue(ex[1]); e.target.value = ''; } });
  function buildExamples() {
    examples.replaceChildren(h('option', { value: '' }, 'Exemplos…'), ...(EXAMPLES[store.get('labDataset', 'farmacia')] || []).map((x, i) => h('option', { value: String(i) }, x[0])));
    dsDesc.textContent = DATASETS[store.get('labDataset', 'farmacia')].desc;
  }
  const draft = store.get('labDraft', null);
  const incoming = store.get('labIncoming', null);
  const editor = createEditor({ value: incoming || draft || DEFAULT_SQL, onRun: () => run(), minRows: 10 });
  if (incoming) store.set('labIncoming', null);
  editor.ta.addEventListener('input', () => store.set('labDraft', editor.getValue()));

  const runBtn = h('button', { class: 'btn primary run', onClick: () => run() }, '▶ Executar');
  const clearBtn = h('button', { class: 'btn', onClick: () => { editor.setValue(''); store.set('labDraft', ''); editor.focus(); } }, 'Limpar');
  const chips = h('div', { class: 'chips', role: 'toolbar', 'aria-label': 'Atalhos de sintaxe' }, CHIPS.map(([l, v]) => h('button', { class: 'chip-btn', title: 'Inserir no cursor', onClick: () => editor.insert(v) }, l)));
  const resetBtn = h('button', { class: 'btn', onClick: async () => { if (await confirmDialog('Recarregar o banco?', 'Todas as suas alterações no banco (tabelas, dados, funções) serão perdidas e o banco volta ao estado inicial.', 'Recarregar')) { await reload(); toast('Banco recarregado'); } } }, 'Recarregar banco');

  panels.Editor.append(
    h('div', { class: 'lab-bar' }, h('label', { for: 'lab-ds' }, 'Banco'), dsSel, resetBtn, examples, status),
    dsDesc,
    incoming ? h('p', { class: 'hint-line' }, 'Trecho trazido da aula. Se aparecer "já existe" (a tabela já está no banco), troque o banco para Vazio e execute de novo.') : null,
    editor.el, chips,
    h('div', { class: 'run-row' }, runBtn, clearBtn, h('span', { class: 'muted small' }, 'Ctrl+Enter executa. Com um trecho selecionado, só ele roda. Os comandos rodam em ordem e param no primeiro erro.')),
    results);

  async function reload() {
    results.replaceChildren(h('p', { class: 'muted' }, 'Recarregando…'));
    ready = null; await ensureLab(); results.replaceChildren(); await refreshTables();
  }

  async function run() {
    const code = editor.getRunnable();
    if (!code.trim()) return;
    runBtn.disabled = true; runBtn.textContent = 'Executando…';
    results.replaceChildren(h('p', { class: 'muted' }, 'Executando…'));
    try {
      await ensureLab();
      const { out, okCount, total } = await runScript(code);
      results.replaceChildren();
      const hist = store.get('labHist', []);
      out.forEach((o, i) => {
        if (o.ok) { results.append(resultCard({ n: i + 1, ...o })); hist.unshift({ sql: o.sql, t: Date.now() }); }
        else results.append(errorCard({ sql: o.sql, error: o.error }));
      });
      store.set('labHist', hist.slice(0, 60));
      if (out.length > 1 || !out.at(-1).ok) results.prepend(h('p', { class: 'summary-line ' + (okCount === total ? 'okc' : 'errc') }, okCount === total ? `${okCount} comando${okCount > 1 ? 's' : ''} executado${okCount > 1 ? 's' : ''} com sucesso.` : `${okCount} de ${total} comandos executados. A execução parou no erro.`));
      refreshTables(); renderHist();
    } catch (e) {
      results.replaceChildren(h('div', { class: 'rcard err' }, h('div', { class: 'errbody' }, h('p', { class: 'errmsg' }, 'O motor PostgreSQL não iniciou: ' + (e.message || e)))));
    }
    runBtn.disabled = false; runBtn.textContent = '▶ Executar';
  }

  // ---- tabelas
  let tablesStale = true;
  async function refreshTables() { tablesStale = true; if (cur === 'Tabelas') await drawTables(); }
  async function drawTables() {
    panels.Tabelas.replaceChildren(h('p', { class: 'muted' }, 'Carregando estrutura…'));
    try {
      await ensureLab();
      const p = await renderSchemaPanel('stroele');
      panels.Tabelas.replaceChildren(h('div', { class: 'lab-bar' }, h('p', { class: 'muted' }, 'Estrutura atual do schema stroele.'), h('button', { class: 'btn small', onClick: drawTables }, 'Atualizar')), p);
      tablesStale = false;
    } catch (e) { panels.Tabelas.replaceChildren(h('p', { class: 'muted' }, 'Não foi possível ler o banco: ' + e.message)); }
  }

  // ---- histórico
  function renderHist() {
    const hist = store.get('labHist', []);
    const p = panels.Histórico; p.replaceChildren();
    p.append(h('div', { class: 'lab-bar' }, h('p', { class: 'muted' }, 'Comandos que funcionaram, do mais recente ao mais antigo. Toque em um para levá-lo ao editor.'),
      h('button', { class: 'btn small', onClick: () => { copyText(hist.slice().reverse().map(x => x.sql.replace(/;?\s*$/, ';')).join('\n\n')); } }, 'Copiar tudo'),
      h('button', { class: 'btn small', onClick: () => { store.set('labHist', []); renderHist(); } }, 'Limpar')));
    if (!hist.length) p.append(h('p', { class: 'muted' }, 'Nada executado ainda.'));
    hist.forEach(x => p.append(h('button', { class: 'hist-item', onClick: () => { editor.setValue(x.sql); show('Editor'); editor.focus(); } },
      h('code', { html: highlight(x.sql) }), h('span', { class: 'muted small' }, new Date(x.t).toLocaleTimeString('pt-BR')))));
  }

  function show(t) {
    cur = t;
    nav.querySelectorAll('.subtab').forEach(b => { const on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    Object.entries(panels).forEach(([k, el]) => el.hidden = k !== t);
    if (t === 'Tabelas' && tablesStale) drawTables();
    if (t === 'Histórico') renderHist();
  }
  view.append(nav, ...Object.values(panels));
  buildExamples(); show('Editor');
  const off = onStatus(s => { status.querySelector('.dot').className = 'dot ' + s.state; });
  ensureLab().catch(e => results.replaceChildren(h('div', { class: 'rcard err' }, h('div', { class: 'errbody' }, h('p', { class: 'errmsg' }, 'O motor PostgreSQL não iniciou: ' + (e.message || e))))));
  return () => off();
}
