/* tools/d1-mock.mjs
   Imita la API de D1 (prepare/bind/first/all/run) sobre node:sqlite.
   Lo usan tools/worker-test.mjs y tools/ranking.mjs para correr el MISMO
   worker/index.js sin tocar Cloudflare. */
import { DatabaseSync } from 'node:sqlite';

export function d1(db) {
  return {prepare(sql) {
    const st = db.prepare(sql);
    let ps = [];
    const api = {
      bind(...v) { ps = v; return api},
      first() { const r = st.get(...ps); return r === undefined ? null: r},
      all() { return {results: st.all(...ps)}},
      run() { const r = st.run(...ps); return {success: true, meta: {changes: Number(r.changes)}}}};
    return api}};
}

export function dbNueva(schemaSql) {
  const db = new DatabaseSync(':memory:');
  db.exec(schemaSql);
  return db;
}
