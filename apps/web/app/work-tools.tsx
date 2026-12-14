import { useLocale } from "./locale";
export type Draft = Record<string, string>;
export type GridData = {
  columns: string[];
  rows: (string | number | null)[][];
  more?: boolean;
  ms?: number;
};
export type Schema = Record<
  string,
  { count: number; columns: { name: string; type: string; pk: number }[] }
>;
export const browserEdition = process.env.NEXT_PUBLIC_PAGES === "yes";
let adapter:
  ((path: string, method?: string, body?: object) => Promise<any>) | undefined;
export function installBrowserStorage(handler: NonNullable<typeof adapter>) {
  adapter = handler;
}
export async function api(path: string, method = "GET", body?: object) {
  if (adapter) return adapter(path, method, body);
  const res = await fetch("/api/v1" + path, {
    method,
    headers: { "X-Detective": "1", "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw Error(String(res.status));
  return res.json();
}
export function csv(grid: GridData, header = true) {
  return (header ? [grid.columns, ...grid.rows] : grid.rows)
    .map((row) =>
      row
        .map((v) => {
          const s = String(v ?? "");
          const safe =
            header && typeof v === "string" && /^[=+@\-\t\r]/.test(s)
              ? "'" + s
              : s;
          return '"' + safe.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\n");
}
export function Grid({ grid }: { grid: GridData }) {
  const { ar, num } = useLocale();
  return (
    <>
      <small>
        {num(grid.rows.length)} {ar ? "صفوف" : "rows"}{" "}
        {grid.ms != null && " · " + num(grid.ms) + " ms"}
      </small>
      <div className="ledger">
        <table dir="ltr">
          <thead>
            <tr>
              {grid.columns.map((c, i) => (
                <th key={i}>{String(c)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.rows.map((r, i) => (
              <tr key={i}>
                {r.map((v, j) => (
                  <td key={j}>{String(v ?? "—")}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <a
        download="investigation.csv"
        href={
          "data:text/csv;charset=utf-8," +
          encodeURIComponent("\uFEFF" + csv(grid))
        }
      >
        {ar ? "تنزيل الصفحة" : "Download page"} CSV ↓
      </a>
    </>
  );
}
export const refs = (text = "") =>
  text
    .toUpperCase()
    .split(/[\s,،]+/)
    .filter(Boolean);
