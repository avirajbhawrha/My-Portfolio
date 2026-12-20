import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";

export function openDatabase(path = ":memory:") {
  const conn = new DatabaseSync(path);
  conn.exec("CREATE TABLE IF NOT EXISTS local_migrations(filename TEXT PRIMARY KEY)");
  const folder = new URL("./migrations/",import.meta.url);
  for (const file of readdirSync(folder).filter(s=>s.endsWith(".sql")).sort()) {
    if (conn.prepare("SELECT filename FROM local_migrations WHERE filename=?").get(file)) continue;
    conn.exec("BEGIN");
    try {
      conn.exec(readFileSync(new URL(file,folder),"utf8"));
      conn.prepare("INSERT INTO local_migrations VALUES(?)").run(file);
      conn.exec("COMMIT");
    } catch (e) {conn.exec("ROLLBACK");throw e;}
  }
  // Match the D1 subset used by the production handler.
  return {
    prepare(sql) {
      const stmt = conn.prepare(sql);
      let args = [];
      return {
        bind(...params) { args=params;return this; },
        async first(){ return stmt.get(...args) ?? null; },
        async all(){ return {results:stmt.all(...args)}; },
        async run(){ return {meta:stmt.run(...args)}; }
      };
    },
    close(){conn.close();}
  };
}
