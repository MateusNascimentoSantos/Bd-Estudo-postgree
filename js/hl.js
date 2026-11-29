import { esc } from './util.js';
const KW = new Set(('select from where group by having order limit offset distinct as and or not in exists between like ilike is null join inner left right full outer cross natural on using union intersect except all any some ' +
  'insert into values update set delete create table alter add drop column constraint primary key foreign references check unique default cascade restrict no action set view materialized refresh index ' +
  'function procedure returns return begin end if then elsif else loop for foreach declare raise exception notice warning trigger before after each row execute when new old grant revoke to with option user role password ' +
  'commit rollback savepoint transaction start case asc desc true false type domain inherits only returning rename schema language replace temporary temp data nocheck validate valid disable enable on update').split(/\s+/));
const TYPES = new Set('integer int bigint smallint serial bigserial numeric decimal varchar char character text date time timestamp boolean bool float real double precision void record uuid json jsonb money varying'.split(' '));
const FUNCS = new Set('count sum avg min max coalesce round upper lower now current_date extract crypt gen_salt md5 length concat substring trim abs floor ceil nullif'.split(' '));
const RE = /(--[^\n]*)|(\/\*[\s\S]*?\*\/)|('(?:[^']|'')*'?)|(\$\$)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|([\s\S])/g;
export function highlight(code) {
  let out = '';
  code.replace(RE, (m, lc, bc, str, dq, num, id) => {
    if (lc || bc) out += `<span class="t-c">${esc(m)}</span>`;
    else if (str) out += `<span class="t-s">${esc(m)}</span>`;
    else if (dq) out += `<span class="t-k">$$</span>`;
    else if (num) out += `<span class="t-n">${m}</span>`;
    else if (id) {
      const l = id.toLowerCase();
      if (KW.has(l)) out += `<span class="t-k">${esc(m)}</span>`;
      else if (TYPES.has(l)) out += `<span class="t-t">${esc(m)}</span>`;
      else if (FUNCS.has(l)) out += `<span class="t-f">${esc(m)}</span>`;
      else out += esc(m);
    } else out += esc(m);
    return '';
  });
  return out;
}
