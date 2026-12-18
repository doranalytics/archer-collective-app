// Exports every table and view to demo/data/tables.json for the data browser page.
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
const ROOT = new URL('../', import.meta.url).pathname;
const db = new DatabaseSync(ROOT + 'db/archer.db', { readOnly: true });
const HIDE = { members: ['password_hash'] };
const objs = db.prepare("SELECT name, type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type, rowid").all();
const out = objs.map(({ name, type }) => {
  const cols = db.prepare(`PRAGMA table_info(${name})`).all().map((c) => c.name).filter((c) => !(HIDE[name] || []).includes(c));
  const rows = db.prepare(`SELECT ${cols.join(',')} FROM ${name}`).all().map((r) => cols.map((c) => r[c]));
  return { name, type, cols, rows };
});
writeFileSync(ROOT + 'demo/data/tables.json', JSON.stringify(out));
console.log(out.map((t) => `${t.name}:${t.rows.length}`).join(' '));
