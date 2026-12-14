import { useEffect, useRef, useState } from "react";
import { useLocale } from "./locale";
import { kernel } from "./kernel";
import { Grid, GridData } from "./work-tools";
export type Cell = { code: string; output?: string; frame?: GridData };
export default function Notebook({
  grid,
  cells,
  update,
}: {
  grid?: GridData;
  cells: Cell[];
  update: (c: Cell[]) => void;
}) {
  const { ar } = useLocale();
  const [running, start] = useState(-1);
  const [status, show] = useState("");
  const engine = useRef<{
    abort: AbortController;
    send?: (payload: object) => void;
    finish?: (value: any) => void;
  }>({ abort: new AbortController() });
  function reset() {
    engine.current.abort.abort();
    engine.current = { abort: new AbortController() };
    start(-1);
    show("");
  }
  useEffect(() => () => engine.current.abort.abort(), []);
  async function run(index: number) {
    if (engine.current.abort.signal.aborted) reset();
    const k = engine.current;
    start(index);
    show(ar ? "جارٍ التحميل والتشغيل…" : "Loading and running…");
    const timeout = setTimeout(
      () => {
        reset();
        show(ar ? "انتهى الوقت" : "Time limit reached");
      },
      k.send ? 15000 : 60000,
    );
    try {
      k.send ??= await kernel(
        (data) => k.finish?.(data),
        () => {},
        k.abort.signal,
      );
      const data = await new Promise<any>((resolve, reject) => {
        k.finish = resolve;
        k.abort.signal.addEventListener("abort", () => reject(Error()), {
          once: true,
        });
        k.send!({
          page: grid || { columns: [], rows: [] },
          code: cells[index].code,
        });
      });
      k.finish = undefined;
      const frame = data.frame
        ? { columns: data.frame.columns, rows: data.frame.data }
        : undefined;
      update(
        cells.map((c, i) =>
          i === index
            ? { ...c, output: String(data.error || data.output || "✓"), frame }
            : c,
        ),
      );
      show("");
    } catch {
      if (!k.abort.signal.aborted)
        show(ar ? "تعذّر تحميل بايثون" : "Unable to load Python");
    } finally {
      clearTimeout(timeout);
      if (!k.abort.signal.aborted) start(-1);
    }
  }
  return (
    <div>
      <p>
        {ar
          ? "يتاح ناتج صفحة الاستعلام الأخيرة في df عند تشغيل كل خلية. احتفظ بنسخة في متغيّر آخر لتجميع الصفحات."
          : "Each cell receives the current result page in df. Copy it to another variable to combine pages."}
      </p>
      <button onClick={reset}>
        {ar ? "إلغاء وإعادة تشغيل" : "Cancel and restart"}
      </button>{" "}
      {status}
      {cells.map((cell, index) => (
        <div key={index} className="task">
          <textarea
            aria-label={"Python " + (index + 1)}
            dir="ltr"
            spellCheck={false}
            disabled={running >= 0}
            value={cell.code}
            maxLength={12000}
            onChange={(e) =>
              update(
                cells.map((c, i) =>
                  i === index ? { code: e.target.value } : c,
                ),
              )
            }
          />
          <button disabled={running >= 0} onClick={() => run(index)}>
            {ar ? "تشغيل الخلية" : "Run cell"} ▷
          </button>
          <pre dir="ltr">{cell.output}</pre>
          {cell.frame && <Grid grid={cell.frame} />}
        </div>
      ))}
      <button
        disabled={running >= 0 || cells.length >= 12}
        onClick={() => update([...cells, { code: "" }])}
      >
        + {ar ? "خلية" : "Cell"}
      </button>
    </div>
  );
}
