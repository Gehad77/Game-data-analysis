import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
const out = process.argv[2];
if (!out || fs.existsSync(out)) throw Error("Supply a new output directory");
fs.mkdirSync(out, { recursive: true });
const copy = (src, name = path.basename(src)) =>
  fs.cpSync(src, path.join(out, name), { recursive: true });
for (const [entry, filename] of [
  ["browser-site/index.tsx", "game.js"],
  ["browser-site/reader.js", "reader.js"],
]) {
  await build({
    entryPoints: [entry],
    outfile: path.join(out, filename),
    bundle: true,
    minify: true,
    format: "esm",
    jsx: "automatic",
    legalComments: "inline",
    define: {
      "process.env.NODE_ENV": '"production"',
      "process.env.NEXT_PUBLIC_PAGES": '"yes"',
    },
  });
}
for (const name of [
  "wa-sqlite",
  "fflate",
  "react",
  "react-dom",
  "lucide-react",
]) {
  copy("node_modules/" + name + "/LICENSE", name + "-LICENSE.txt");
}
copy("node_modules/wa-sqlite/dist/wa-sqlite.wasm");
copy("browser-site/NOTICE.txt");
copy("public/python-runtime");
copy("public/notebook-worker.js");
copy("../../demo", "practice");
const css = fs
  .readFileSync("app/style.css", "utf8")
  .split("\n")
  .slice(1)
  .join("\n");
const html = `<!doctype html><html lang="ar" dir="rtl" translate="no"><head><meta charset="utf-8"><link rel="icon" href="data:,"><meta name="viewport" content="width=device-width, initial-scale=1"><title>محقّق البيانات | الملايين الصامتة</title>
<style>*{box-sizing:border-box}body{margin:0}button{border:none;background:none;color:inherit;cursor:pointer}a{text-decoration:none;color:#bea6ff}table{border-collapse:collapse}h2{line-height:1.2}input,select,textarea{color:white;font-size:16px}label{display:block}
${css}
.launch{max-width:860px;margin:28px auto 0;background:#151b26;border-radius:18px;overflow:hidden;border:1px solid #433857}.launch .primary{position:relative;display:inline-flex;cursor:pointer;color:white;gap:10px;margin-top:8px;align-items:center}.launch input{position:absolute;inset:0;opacity:0;cursor:pointer;margin:0}.launch .primary:focus-within{outline:3px solid white}.launch p[dir=ltr]{text-align:match-parent;font:14px monospace;color:#ccb4ff}.launch .hospital{display:block;max-height:250px}.notice{font-size:14px;line-height:1.8;text-align:center;margin:16px auto 30px}.brand{display:flex;align-items:center;gap:9px}.brand svg{color:#b99cff}.trial{padding:8px 0}header nav{height:60px}.casework button{color:white}.casework summary{line-height:1.6}.casework label{display:block}.casework select{max-width:100%}
@media(max-width:480px){.launch p[dir=ltr]{font-size:12px}.launch .hospital{height:150px}.launch{margin-top:16px}.casework .choices button{width:100%;padding:16px}}
</style></head><body><div id="root"></div><script type="module" src="./game.js"></script></body></html>`;
for (const file of ["index.html", "ar.html"])
  fs.writeFileSync(path.join(out, file), html);
fs.writeFileSync(path.join(out, ".nojekyll"), "");
