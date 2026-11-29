// Progresso salvo no navegador (localStorage). Se estiver bloqueado, tudo continua funcionando só na sessão.
const KEY = 'bdestudo.v1';
let state = {};
try { state = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { state = {}; }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignorado */ } }
export const store = {
  get(k, d) { return k in state ? state[k] : d; },
  set(k, v) { state[k] = v; persist(); },
  update(k, fn, d) { state[k] = fn(k in state ? state[k] : d); persist(); return state[k]; },
  reset() { state = {}; persist(); },
};
