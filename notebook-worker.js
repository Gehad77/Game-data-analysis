// Runs as a blob worker inside a sandboxed opaque-origin iframe. No API credentials.
let runtime;
let output = "";
function append(line) {
  output = (output + line + "\n").slice(0, 32000);
}
async function start(files) {
  const base = "https://runtime.invalid/";
  const source = (name) => new TextDecoder().decode(files[name]);
  self.fetch = async (input) => {
    const name = new URL(input.url || input, base).pathname.slice(1);
    if (!Object.hasOwn(files, name)) throw Error("Offline notebook");
    return new Response(files[name], {
      headers: {
        "Content-Type": name.endsWith(".wasm")
          ? "application/wasm"
          : "application/octet-stream",
      },
    });
  };
  const load = (name) => {
    const url = URL.createObjectURL(
      new Blob([source(name)], { type: "text/javascript" }),
    );
    try {
      importScripts(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  load("pyodide.js");
  load("pyodide.asm.js");
  const py = await loadPyodide({
    indexURL: base,
    stdout: append,
    stderr: append,
  });
  await py.loadPackage(["pandas"], { messageCallback: () => {} });
  await py.runPythonAsync("import pandas as pd, numpy as np, json");
  return py;
}
self.onmessage = async ({ data }) => {
  try {
    if (data.files) {
      runtime = await start(data.files);
      postMessage({ ready: true });
      return;
    }
    output = "";
    runtime.globals.set("_page_json", JSON.stringify(data.page));
    runtime.runPython(
      '_page=json.loads(_page_json)\ndf=pd.DataFrame(_page["rows"], columns=_page["columns"])',
    );
    const result = await runtime.runPythonAsync(data.code);
    let frame;
    if (result !== undefined) {
      runtime.globals.set("_last", result);
      const json = runtime.runPython(
        '(_last.iloc[:100,:40].to_json(orient="split",date_format="iso") if isinstance(_last,pd.DataFrame) else None)',
      );
      if (json && json.length < 500000) frame = JSON.parse(json);
      else append(String(result));
      result?.destroy?.();
    }
    postMessage({ output, frame });
  } catch (error) {
    postMessage({ error: (output + String(error)).slice(-8000) });
  }
};
