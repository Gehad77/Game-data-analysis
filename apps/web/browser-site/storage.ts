import questions from "./prompts.json";
let worker: Worker | undefined;
let source: File | Blob;
let schema: unknown;
let sequence = 0;
let queue = Promise.resolve();
function request(data: object): Promise<any> {
  const w = worker!;
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      w.terminate();
      worker = undefined;
      reject(Error("408"));
    }, 18000);
    w.onerror = () => {
      clearTimeout(timer);
      w.terminate();
      worker = undefined;
      reject(Error("worker"));
    };
    w.onmessage = ({ data }) => {
      if (data.id !== id) return;
      clearTimeout(timer);
      if (data.error) reject(Error(data.error));
      else resolve(data.value);
    };
    w.postMessage({ ...data, id });
  });
}
export async function openFile(file: Blob) {
  worker?.terminate();
  worker = new Worker("./reader.js", { type: "module" });
  source = file;
  schema = await request({ file });
}
function run(body: any) {
  const task = queue.then(async () => {
    if (!worker) await openFile(source);
    return request(body);
  });
  queue = task.then(
    () => {},
    () => {},
  );
  return task;
}
const prefix = "evergreen.browser.v1.";
function get(key: string) {
  return JSON.parse(localStorage.getItem(prefix + key) || "{}");
}
function put(key: string, data: object) {
  localStorage.setItem(prefix + key, JSON.stringify(data));
}
export async function localApi(path: string, method = "GET", body?: any) {
  if (path === "/sql/schema") return schema;
  if (path === "/sql/execute") return run(body);
  if (path === "/archive") {
    const result = await run({
      sql: "SELECT reference,event_date,source,body FROM documents ORDER BY event_date",
    });
    return result.rows.map((row: string[]) => [...row, row[2], row[3]]);
  }
  const [, section, mode, action] = path.split("/");
  if (section !== "investigation" || !["guided", "open"].includes(mode))
    throw Error("route");
  const record = get(mode);
  const completed = record.completed || 0;
  if (method === "GET")
    return {
      ...record,
      completed,
      workspace: record.workspace || {},
      question: mode === "guided" ? questions[completed] : undefined,
    };
  if (method === "PUT") {
    put(mode, { ...record, workspace: body });
    return;
  }
  if (action === "finding") {
    const checks = {
      values: body.rows.trim().length > 0,
      reasoning: !!body.interpretation && body.reasoning.trim().length >= 12,
      evidence: body.level < 6 || body.evidence.length > 0,
    };
    const accepted =
      body.level === completed + 1 && Object.values(checks).every(Boolean);
    if (accepted) put(mode, { ...record, completed: completed + 1 });
    return { checks, accepted };
  }
  if (action === "report") {
    if (
      !body.employee ||
      !Number.isSafeInteger(body.loss) ||
      !body.departments.length ||
      body.years.length !== 5 ||
      body.years.some((v: number) => !Number.isSafeInteger(v)) ||
      body.dates.length !== 2 ||
      !body.evidence.length ||
      !body.mechanism ||
      ![
        "beneficiary",
        "sql",
        "python",
        "python_output",
        "explanation",
        "alternatives",
        "uncertainty",
      ].every((k) => body[k]?.trim())
    )
      throw Error("incomplete");
    const result = await run({ sql: body.sql });
    if (!result.rows.length) throw Error("empty");
    const last = { local: true, accepted: false };
    put(mode, { ...record, completed: 10, last, workspace: record.workspace });
    const url = URL.createObjectURL(
      new Blob(
        [JSON.stringify({ mode, report: body, sqlResult: result }, null, 2)],
        { type: "application/json" },
      ),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "Evergreen-report.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return last;
  }
  throw Error("route");
}
