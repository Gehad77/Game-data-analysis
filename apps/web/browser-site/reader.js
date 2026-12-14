import create from "wa-sqlite/dist/wa-sqlite.mjs";
import * as SQLite from "wa-sqlite";
import * as VFS from "wa-sqlite/src/VFS.js";
import { unzipSync } from "fflate";

// File slices stay in the worker. Only one bounded page is posted to the UI.
class PlayerFile extends VFS.Base {
  name = "player";
  cache = new Map();
  reader = new FileReaderSync();
  constructor(file) {
    super();
    this.file = file;
  }
  xOpen(name, id, flags, out) {
    if (!(flags & SQLite.SQLITE_OPEN_MAIN_DB)) return SQLite.SQLITE_CANTOPEN;
    out.setInt32(0, SQLite.SQLITE_OPEN_READONLY, true);
    return 0;
  }
  xAccess(name, flags, out) {
    out.setInt32(0, 0, true);
    return 0;
  }
  xClose() {
    return 0;
  }
  xFileSize(id, size) {
    size.setBigInt64(0, BigInt(this.file.size), true);
    return 0;
  }
  xRead(id, target, pos) {
    const block = 262144;
    let n = 0;
    while (n < target.length && pos < this.file.size) {
      const base = pos - (pos % block);
      if (!this.cache.has(base)) {
        if (this.cache.size >= 40)
          this.cache.delete(this.cache.keys().next().value);
        const bytes = this.reader.readAsArrayBuffer(
          this.file.slice(base, base + block),
        );
        this.cache.set(base, new Uint8Array(bytes));
      }
      const chunk = this.cache
        .get(base)
        .subarray(pos - base, pos - base + target.length - n);
      target.set(chunk, n);
      n += chunk.length;
      pos += chunk.length;
    }
    if (n === target.length) return 0;
    target.fill(0, n);
    return SQLite.SQLITE_IOERR_SHORT_READ;
  }
}
let sqlite, db;
async function select(sql, page = 0, size = 100) {
  const start = performance.now();
  if (!/^\s*(select|with)\b/i.test(sql) || sql.length > 16000)
    throw Error("SQL");
  const query =
    "SELECT * FROM (\n" +
    sql.trim().replace(/;$/, "") +
    "\n) LIMIT " +
    (size + 1) +
    " OFFSET " +
    page * size;
  let columns = [],
    rows = [],
    more = false,
    bytes = 0;
  for await (const stmt of sqlite.statements(db, query)) {
    columns = sqlite.column_names(stmt);
    while ((await sqlite.step(stmt)) === SQLite.SQLITE_ROW) {
      if (rows.length === size) {
        more = true;
        break;
      }
      const row = sqlite
        .row(stmt)
        .map((v) => (typeof v === "bigint" ? String(v) : v));
      bytes += JSON.stringify(row).length;
      if (bytes > 1000000) throw Error("size");
      rows.push(row);
    }
    break;
  }
  return { columns, rows, more, ms: Math.round(performance.now() - start) };
}
async function open(file) {
  if (file.size === 14991338) {
    const raw = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (f) =>
        f.name === "evergreen.sqlite" && f.originalSize === 51404800,
    });
    file = new Blob([raw["evergreen.sqlite"]]);
  }
  if (file.size !== 51404800) throw Error("size");
  const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  if (
    Array.from(new Uint8Array(hash), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("") !==
    "ef374432d6860b09fb3dded2bb75b2e3a7fbf9fe8cb430e3434093524df5f7a9"
  )
    throw Error("digest");
  sqlite = SQLite.Factory(
    await create({
      locateFile: () => new URL("./wa-sqlite.wasm", self.location.href).href,
    }),
  );
  const vfs = new PlayerFile(file);
  sqlite.vfs_register(vfs);
  db = await sqlite.open_v2(
    "evergreen.sqlite",
    SQLite.SQLITE_OPEN_READONLY,
    vfs.name,
  );
  await sqlite.exec(
    db,
    "PRAGMA temp_store=MEMORY;PRAGMA query_only=ON;PRAGMA trusted_schema=OFF",
  );
  const schema = {};
  for (const [name] of (
    await select("SELECT name FROM sqlite_master WHERE type='table'")
  ).rows) {
    const columns = (
      await select("SELECT name,type,pk FROM pragma_table_info('" + name + "')")
    ).rows.map(([name, type, pk]) => ({ name, type, pk }));
    const count = (await select('SELECT COUNT(*) FROM "' + name + '"'))
      .rows[0][0];
    schema[name] = { count, columns };
  }
  if (Object.values(schema).reduce((n, t) => n + t.count, 0) !== 1000000)
    throw Error("counts");
  return schema;
}
let pending = Promise.resolve();
onmessage = ({ data }) => {
  pending = pending.then(async () => {
    try {
      const value = data.file
        ? await open(data.file)
        : await select(data.sql, data.page, data.size);
      postMessage({ id: data.id, value });
    } catch (e) {
      postMessage({ id: data.id, error: String(e) });
    }
  });
};
