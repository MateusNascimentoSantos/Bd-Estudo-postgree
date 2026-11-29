import { h, shuffle, confirmDialog, fmtDuration, toast } from './util.js';
import { store } from './store.js';
import { withDB, getDB } from './db.js';
import { judge, resetSchema } from './judge.js';
import { createEditor } from './editor.js';
import { runScript } from './lab.js';
import { resultCard, errorCard, table } from './results.js';
import { renderSchemaPanel } from './tabelas.js';
import { DATASETS } from './datasets.js';
import { highlight } from './hl.js';

let DATA = null;
export async function loadDesafios() { return DATA || (DATA = await (await fetch('data/desafios.json')).json()); }
export async function desafioStats() {
  const d = await loadDesafios(); const done = store.get('chDone', {});
  return { total: d.items.length, solved: d.items.filter(c => done[c.id]).length, decks: d.decks, items: d.items, done };
}
const stars = n => '●'.repeat(n) + '○'.repeat(3 - n);

export async function mountDesafios(root, param) {
  const d = await loadDesafios();
  root.replaceChildren(h('p', { class: 'muted pad' }, 'Carregando…'));
  let cur = (param && /^\d+$/.test(param)) ? Number(param) : store.get('chCur', 1);
  if (!d.items.find(c => c.id === cur)) cur = d.items[0].id;
  let sim = store.get('sim', null);
  let timer = null;
  const stop = () => { if (timer) clearInterval(timer); };

  if (param === 'simulado') { sim && !sim.ended ? drawExam() : drawSimIntro(); return stop; }
  drawPractice();
  return stop;

  // ---------- prática livre
  function drawPractice() {
    const done = store.get('chDone', {});
    const list = h('nav', { class: 'toc ch-list', 'aria-label': 'Lista de desafios' });
    const sel = h('select', { class: 'sec-select', 'aria-label': 'Desafio', onChange: e => { cur = Number(e.target.value); store.set('chCur', cur); detail(); markList(); } },
      ...d.items.map(c => h('option', { value: c.id, selected: c.id === cur ? true : null }, `${done[c.id] ? '✓ ' : ''}${c.id}. ${c.titulo}`)));
    list.append(h('div', { class: 'ch-sim' }, h('button', { class: 'btn primary', onClick: () => { location.hash = '#desafios-simulado'; } }, 'Simulado cronometrado'), h('span', { class: 'muted small' }, '8 questões, 90 minutos, sem dicas')));
    Object.entries(d.decks).forEach(([k, label]) => {
      const items = d.items.filter(c => c.deck === k);
      list.append(h('div', { class: 'ch-group' }, h('span', {}, label), h('span', { class: 'muted small' }, `${items.filter(c => done[c.id]).length}/${items.length}`)));
      items.forEach(c => list.append(h('button', { class: 'toc-item', 'data-id': c.id, onClick: () => { cur = c.id; store.set('chCur', cur); history.replaceState(null, '', '#desafios-' + cur); detail(); markList(); } },
        h('span', { class: 'toc-n' }, c.id), h('span', { class: 'toc-t' }, c.titulo), h('span', { class: 'lvl', title: 'Nível' }, stars(c.nivel)), done[c.id] ? h('span', { class: 'check' }, '✓') : null)));
    });
    const main = h('div', { class: 'estudo-main' });
    root.replaceChildren(h('div', { class: 'estudo' }, list, h('div', { class: 'estudo-main-wrap' }, h('div', { class: 'sel-wrap' }, sel), main)));
    function markList() {
      const dn = store.get('chDone', {});
      list.querySelectorAll('.toc-item').forEach(b => { const id = Number(b.dataset.id); b.classList.toggle('on', id === cur); const has = b.querySelector('.check'); if (dn[id] && !has) b.append(h('span', { class: 'check' }, '✓')); });
      sel.replaceChildren(...d.items.map(c => h('option', { value: c.id, selected: c.id === cur ? true : null }, `${dn[c.id] ? '✓ ' : ''}${c.id}. ${c.titulo}`)));
    }
    function detail() { main.replaceChildren(challengeView(d.items.find(c => c.id === cur), { onDone: markList, onNav: dir => { const i = d.items.findIndex(c => c.id === cur) + dir; if (d.items[i]) { cur = d.items[i].id; store.set('chCur', cur); detail(); markList(); window.scrollTo({ top: 0 }); } } })); }
    detail(); markList();
  }

  // ---------- simulado
  function drawSimIntro() {
    const hist = store.get('simHist', []);
    root.replaceChildren(h('div', { class: 'fc-home' }, h('h2', {}, 'Simulado cronometrado'),
      h('p', { class: 'muted' }, 'Oito questões sorteadas (criar/alterar tabela, inserir/atualizar/apagar, SELECT e JOIN, agregação e subconsultas, função ou trigger, view). Você tem 90 minutos. Não há dicas nem solução até o fim. Cada questão pode ser corrigida quantas vezes quiser.'),
      h('div', { class: 'row' }, h('button', { class: 'btn primary big', onClick: startSim }, 'Começar agora'), h('button', { class: 'btn big', onClick: () => { location.hash = '#desafios'; } }, 'Voltar aos desafios')),
      hist.length ? h('div', { class: 'sim-hist' }, h('h3', {}, 'Simulados anteriores'), hist.slice(0, 6).map(x => h('div', { class: 'sim-row' }, new Date(x.t).toLocaleString('pt-BR'), h('b', {}, `${x.score}/${x.total}`), h('span', { class: 'muted' }, fmtDuration(x.ms))))) : null));
  }
  function startSim() {
    const by = k => shuffle(d.items.filter(c => k.includes(c.deck)));
    const pick = (k, n) => by(k).slice(0, n);
    const ids = [...pick(['ddl'], 1), ...pick(['dml'], 1), ...pick(['sel', 'join'], 2), ...pick(['agg', 'sub'], 2), ...pick(['prog'], 1), ...pick(['conc'], 1)].map(c => c.id);
    sim = { ids, start: Date.now(), dur: 90 * 60e3, ok: {}, ended: false };
    store.set('sim', sim); drawExam();
  }
  function endSim() {
    if (timer) clearInterval(timer);
    sim.ended = true; sim.end = Date.now(); store.set('sim', sim);
    const score = Object.values(sim.ok).filter(Boolean).length;
    const hist = store.get('simHist', []); hist.unshift({ t: sim.start, score, total: sim.ids.length, ms: Math.min(sim.end - sim.start, sim.dur) }); store.set('simHist', hist.slice(0, 20));
    drawSimResult();
  }
  function drawSimResult() {
    const score = Object.values(sim.ok).filter(Boolean).length;
    root.replaceChildren(h('div', { class: 'fc-home' }, h('h2', {}, `Resultado: ${score} de ${sim.ids.length}`),
      h('p', { class: 'muted' }, `Tempo usado: ${fmtDuration(Math.min(sim.end - sim.start, sim.dur))}`),
      h('div', { class: 'sim-res' }, sim.ids.map((id, i) => { const c = d.items.find(x => x.id === id);
        return h('details', { class: 'sim-q ' + (sim.ok[id] ? 'okq' : 'badq') }, h('summary', {}, h('span', { class: 'ico ' + (sim.ok[id] ? 'ok' : 'err') }, sim.ok[id] ? '✓' : '✕'), `${i + 1}. ${c.titulo}`),
          h('div', { class: 'prose', html: c.enunciado }), h('p', { class: 'muted small' }, 'Solução de referência:'), h('pre', { class: 'sol', html: highlight(c.solucao) }), c.explicacao ? h('p', { class: 'muted' }, c.explicacao) : null); })),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', onClick: () => { store.set('sim', null); sim = null; drawSimIntro(); } }, 'Novo simulado'), h('button', { class: 'btn', onClick: () => { location.hash = '#desafios'; } }, 'Voltar aos desafios'))));
  }
  function drawExam() {
    let q = sim.cur || 0;
    const clock = h('span', { class: 'clock' }); const dots = h('div', { class: 'dots' }); const body = h('div', { class: 'estudo-main' });
    const tick = () => { const left = sim.start + sim.dur - Date.now(); clock.textContent = fmtDuration(left); clock.classList.toggle('low', left < 10 * 60e3); if (left <= 0) { endSim(); } };
    tick(); timer = setInterval(tick, 1000);
    function paintDots() { dots.replaceChildren(...sim.ids.map((id, i) => h('button', { class: 'dotq' + (i === q ? ' on' : '') + (sim.ok[id] ? ' okq' : ''), onClick: () => { q = i; sim.cur = i; store.set('sim', sim); show(); }, 'aria-label': 'Questão ' + (i + 1) }, i + 1))); }
    function show() {
      paintDots();
      body.replaceChildren(challengeView(d.items.find(c => c.id === sim.ids[q]), { exam: true, onDone: ok => { sim.ok[sim.ids[q]] = ok; store.set('sim', sim); paintDots(); }, initialOk: sim.ok[sim.ids[q]] }));
    }
    root.replaceChildren(h('div', { class: 'exam' },
      h('div', { class: 'exam-bar' }, h('b', {}, 'Simulado'), clock, dots, h('button', { class: 'btn small bad', onClick: async () => { if (await confirmDialog('Encerrar o simulado?', 'Você verá o resultado e as soluções de referência.', 'Encerrar')) endSim(); } }, 'Encerrar')), body));
    show();
  }
}

// ---------- uma questão (editor + correção)
function challengeView(ch, { exam = false, onDone, onNav, initialOk } = {}) {
  const drafts = store.get('chDraft', {});
  const wrap = h('div', { class: 'chv' });
  const out = h('div', { class: 'results', 'aria-live': 'polite' });
  const editor = createEditor({ value: drafts[ch.id] || '', placeholder: '-- escreva sua resposta aqui', onRun: () => correct(), minRows: 12 });
  editor.ta.addEventListener('input', () => { const dr = store.get('chDraft', {}); dr[ch.id] = editor.getValue(); store.set('chDraft', dr); });
  const hint = h('div', { class: 'hint', hidden: true }, h('b', {}, 'Dica: '), h('span', { html: ch.dica || 'Releia o enunciado e a seção da aula.' }));
  const sol = h('div', { class: 'solbox', hidden: true });
  const solved = !!store.get('chDone', {})[ch.id];

  const btnRun = h('button', { class: 'btn', onClick: sandbox }, 'Rodar (ver resultado)');
  const btnOk = h('button', { class: 'btn primary', onClick: correct }, 'Corrigir');
  const btnHint = exam ? null : h('button', { class: 'btn', onClick: () => { hint.hidden = !hint.hidden; } }, 'Dica');
  const btnSol = exam ? null : h('button', { class: 'btn', onClick: async () => {
    if (sol.hidden) { if (!solved && !(await confirmDialog('Ver a solução?', 'Tente mais um pouco antes: escrever de cabeça é o que a prova cobra. Se já tentou, pode ver.', 'Ver solução'))) return;
      sol.replaceChildren(h('b', {}, 'Solução de referência'), h('pre', { class: 'sol', html: highlight(ch.solucao) }), ch.explicacao ? h('p', { class: 'muted' }, ch.explicacao) : null, h('button', { class: 'btn small', onClick: () => { editor.setValue(ch.solucao); toast('Solução copiada para o editor'); } }, 'Levar para o editor')); sol.hidden = false; }
    else sol.hidden = true; } }, 'Ver solução');

  const schemaBox = h('details', { class: 'schema-d', onToggle: async e => {
    if (!e.target.open || schemaBox.dataset.loaded) return; schemaBox.dataset.loaded = '1';
    const slot = schemaBox.querySelector('.slot'); slot.textContent = 'Carregando estrutura…';
    try { await withDB(db => resetSchema(db, 'desafio', ch.dataset)); slot.replaceChildren(ch.dataset === 'vazio' ? h('p', { class: 'muted' }, 'O banco começa vazio: você mesmo cria as tabelas.') : await renderSchemaPanel('desafio', { compact: true })); }
    catch (err) { slot.textContent = 'Não foi possível ler a estrutura: ' + err.message; } } },
    h('summary', {}, `Estrutura do banco: ${DATASETS[ch.dataset].nome}`), h('div', { class: 'slot' }));

  wrap.append(
    h('div', { class: 'chv-head' }, h('h2', {}, `${ch.id}. ${ch.titulo}`), h('span', { class: 'lvl' }, 'Nível ' + stars(ch.nivel)), solved || initialOk ? h('span', { class: 'badge-ok' }, '✓ resolvido') : null),
    h('div', { class: 'enun prose', html: '<p>' + ch.enunciado + '</p>' }),
    h('p', { class: 'muted small' }, 'Banco: ', h('b', {}, DATASETS[ch.dataset].nome), ' · ', DATASETS[ch.dataset].desc),
    schemaBox, editor.el,
    h('div', { class: 'run-row' }, btnOk, btnRun, btnHint, btnSol, h('span', { class: 'muted small' }, 'Ctrl+Enter corrige')),
    hint, sol, out,
    exam ? null : h('div', { class: 'estudo-foot' }, h('span', { class: 'spacer' }), h('button', { class: 'btn', onClick: () => onNav && onNav(-1) }, '← Anterior'), h('button', { class: 'btn', onClick: () => onNav && onNav(1) }, 'Próximo →')));

  async function sandbox() {
    const code = editor.getValue(); if (!code.trim()) return;
    btnRun.disabled = true; out.replaceChildren(h('p', { class: 'muted' }, 'Executando…'));
    try {
      await getDB(); await withDB(db => resetSchema(db, 'desafio', ch.dataset));
      const r = await runScript(code, { schema: 'desafio' });
      out.replaceChildren(h('p', { class: 'muted small' }, 'Execução de teste em um banco novo. Nada aqui conta como correção.'), ...r.out.map(o => o.ok ? resultCard(o) : errorCard({ sql: o.sql, error: o.error })));
    } catch (e) { out.replaceChildren(h('p', { class: 'errmsg' }, 'Erro: ' + e.message)); }
    btnRun.disabled = false;
  }
  async function correct() {
    const code = editor.getValue();
    if (!code.trim()) { toast('Escreva sua resposta primeiro'); return; }
    btnOk.disabled = true; btnOk.textContent = 'Corrigindo…'; out.replaceChildren(h('p', { class: 'muted' }, 'Corrigindo…'));
    try {
      const r = await withDB(db => judge(db, ch, code));
      const dn = store.get('chDone', {}); const att = store.get('chTries', {}); att[ch.id] = (att[ch.id] || 0) + 1; store.set('chTries', att);
      const box = h('div', { class: 'verdict ' + (r.ok ? 'okv' : 'badv') }, h('b', {}, r.ok ? 'Correto. ' : 'Ainda não. '), r.reason);
      out.replaceChildren(box);
      if (r.ok) {
        dn[ch.id] = { t: Date.now(), tries: att[ch.id] }; store.set('chDone', dn);
        if (!exam) { out.append(ch.explicacao ? h('p', { class: 'muted' }, ch.explicacao) : null); }
        onDone && onDone(true);
      } else {
        if (exam) onDone && onDone(false);
        if (!exam && r.user && r.sol && !r.error) {
          out.append(h('div', { class: 'cmp' }, h('div', {}, h('h4', {}, 'Seu resultado'), table(r.user.fields, r.user.rows, { limit: 30 })), h('div', {}, h('h4', {}, 'Esperado'), table(r.sol.fields, r.sol.rows, { limit: 30 }))));
        }
      }
    } catch (e) { out.replaceChildren(h('p', { class: 'errmsg' }, 'Erro: ' + (e.message || e))); }
    btnOk.disabled = false; btnOk.textContent = 'Corrigir';
  }
  return wrap;
}
