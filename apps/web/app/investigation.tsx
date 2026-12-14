"use client";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useLocale } from "./locale";
import { api, Grid, GridData, Schema, Draft } from "./work-tools";
import Notebook, { Cell } from "./notebook";
import Verdict, { Result } from "./verdict";
const Question = lazy(() => import("./questions"));
type Mode = "open" | "guided";
type Link = { from: string; to: string; label: string };
type Work = {
  sql: string;
  history: string[];
  notes: string;
  links: Link[];
  cells: Cell[];
  report: Draft;
  answers: Record<number, Draft>;
};
const initial: Work = {
  sql: "",
  history: [],
  notes: "",
  links: [],
  cells: [{ code: "df.head()" }],
  report: {},
  answers: {},
};
type State = {
  completed: number;
  question?: string;
  last?: Result;
  workspace: Partial<Work>;
};
const briefing = [
  "كل السجلات خيالية. أثار مراجع مستقل شكوكاً حول فروق مالية في مركز إيفرغرين الطبي خلال ٢٠٢١–٢٠٢٥. تحقّق من حجم الفارق والأقسام والتواريخ، واختبر التفسيرات البديلة وحدّد المسؤولية بأدلة مستقلة.",
  "All records are fictional. An independent auditor has raised concerns at Evergreen Medical Center, 2021–2025. Verify the discrepancy, identify departments and dates, test alternative explanations and establish responsibility with independent evidence.",
];
export default function Investigation() {
  const { ar, t } = useLocale();
  const [mode, choose] = useState<Mode>();
  if (mode) return <Workspace mode={mode} leave={() => choose(undefined)} />;
  return (
    <article className="casework">
      <small>
        {ar ? "القضية ٠٠١ · يناير ٢٠٢٦" : "CASE 001 · January 2026"}
      </small>
      <h2>{t("The Silent Millions")}</h2>
      <p>{briefing[ar ? 0 : 1]}</p>
      <div className="choices">
        <button onClick={() => choose("guided")}>
          <strong>{ar ? "تحقيق موجّه" : "Guided investigation"}</strong>
          {ar
            ? "عشرة أسئلة متدرّجة وتلميحات اختيارية، مع إتاحة جميع السجلات."
            : "Ten questions, optional hints and full data access."}
        </button>
        <button onClick={() => choose("open")}>
          <strong>{ar ? "تحقيق مفتوح" : "Open investigation"}</strong>
          {ar
            ? "استكشف بحرية وقدّم تقريرك في أي وقت."
            : "Follow your own leads and submit at any time."}
        </button>
      </div>
    </article>
  );
}

function Workspace({ mode, leave }: { mode: Mode; leave: () => void }) {
  const { ar, num } = useLocale();
  const guided = mode === "guided";
  const path = "/investigation/" + mode;
  const [state, setState] = useState<State>();
  const [schema, setSchema] = useState<Schema>({});
  const [work, setWork] = useState(initial);
  const [tab, view] = useState(0);
  const [status, show] = useState("");
  const [failed, fail] = useState(false);
  const [grid, result] = useState<GridData>();
  const [lastQuery, remember] = useState("");
  const [page, setPage] = useState(0);
  const [running, busy] = useState(false);
  const [error, warn] = useState("");
  const [docs, archive] = useState<GridData>();
  const [people, profiles] = useState<GridData>();
  const [link, connect] = useState<Link>({ from: "", to: "", label: "" });
  const [search, filter] = useState("");
  const [selected, select] = useState("");
  const queue = useRef(Promise.resolve());
  const version = useRef(0);
  function patch(delta: Partial<Work>) {
    setWork((prev) => ({ ...prev, ...delta }));
  }
  useEffect(() => {
    let ignore = false;
    const read = (sql: string) => api("/sql/execute", "POST", { sql });
    Promise.all([
      api(path),
      api("/sql/schema"),
      api("/archive"),
      read(
        "SELECT e.id,e.name,e.role,d.name FROM employees e JOIN departments d ON e.department_id=d.id WHERE e.id BETWEEN 1 AND 6 ORDER BY e.id",
      ),
    ])
      .then(([s, t, d, p]) => {
        if (ignore) return;
        setWork({ ...initial, ...s.workspace });
        if (s.completed >= 9) view(7);
        setSchema(t);
        archive({ rows: d, columns: [] });
        profiles(p);
        setState(s);
      })
      .catch(() => fail(true));
    return () => {
      ignore = true;
    };
  }, [path]);
  useEffect(() => {
    if (!state) return;
    const id = ++version.current;
    show("saving");
    const timer = setTimeout(() => {
      queue.current = queue.current
        .then(() => api(path, "PUT", work))
        .then(() => {
          if (id === version.current) show("saved");
        })
        .catch(() => {
          if (id === version.current) show("error");
        });
    }, 350);
    return () => clearTimeout(timer);
  }, [work, !!state, path]);
  async function run(sql: string, index = 0) {
    busy(true);
    warn("");
    try {
      const res = await api("/sql/execute", "POST", {
        sql,
        page: index,
        size: 100,
      });
      remember(sql);
      result(res);
      setPage(index);
      patch({
        history: [sql, ...work.history.filter((q) => q !== sql)].slice(0, 25),
      });
    } catch (e) {
      warn(
        String(e).includes("408")
          ? ar
            ? "انتهى وقت التنفيذ"
            : "Query timed out"
          : ar
            ? "تعذّر التنفيذ. راجع أسماء الأعمدة أو قلّل النتائج وحاول مجدداً."
            : "Check query syntax, limits and table names.",
      );
    } finally {
      busy(false);
    }
  }
  if (!state || !docs || !people)
    return (
      <article>
        <p>
          {failed
            ? ar
              ? "تعذّر فتح الأرشيف المعتمد."
              : "Verified archive unavailable."
            : "…"}
        </p>
        <button onClick={leave}>{ar ? "رجوع" : "Back"}</button>
      </article>
    );
  const level = state.completed + 1;
  const prompt = guided && level <= 9;
  const labels = ar
    ? [
        "التحليل",
        "بايثون",
        "الوثائق",
        "الشخصيات",
        "الملاحظات",
        "لوحة الأدلة",
        "الخط الزمني",
        "التقرير",
      ]
    : [
        "Analysis",
        "Python",
        "Documents",
        "People",
        "Notes",
        "Evidence board",
        "Timeline",
        "Report",
      ];
  const refs = docs.rows
    .map((r) => String(r[0]))
    .concat(people.rows.map((r) => String(r[1])));
  const answer = work.answers[level] || {};
  const exam = prompt && (
    <Suspense fallback="…">
      <Question
        key={level}
        level={level}
        question={state.question!}
        grid={grid}
        draft={answer}
        patch={(changes) =>
          patch({
            answers: { ...work.answers, [level]: { ...answer, ...changes } },
          })
        }
        advance={async () => {
          const updated = await api(path);
          setState(updated);
          view(updated.completed >= 9 ? 7 : 0);
          window.scrollTo(0, 0);
        }}
      />
    </Suspense>
  );
  return (
    <div className="casework">
      <div className="tools">
        <button disabled={status === "saving"} onClick={leave}>
          {ar ? "اختيار الوضع" : "Switch mode"}
        </button>
        <small>
          {guided
            ? (ar ? "تحقيق موجّه" : "Guided investigation") +
              " · " +
              num(state.completed) +
              "/10"
            : ar
              ? "تحقيق مفتوح"
              : "Open investigation"}
        </small>
        <small role="status">
          {status === "saved"
            ? ar
              ? "✓ محفوظ"
              : "✓ Saved"
            : status === "error"
              ? ar
                ? "تعذّر الحفظ"
                : "Save failed"
              : "…"}
        </small>
      </div>
      <details open={!guided}>
        <summary>
          {ar ? "ملف القضية والأهداف" : "Case briefing and objectives"}
        </summary>
        <p>{briefing[ar ? 0 : 1]}</p>
      </details>
      <div className="tools">
        {labels.map((s, i) =>
          i === 7 && prompt ? null : (
            <button key={i} aria-pressed={tab === i} onClick={() => view(i)}>
              {s}
            </button>
          ),
        )}
      </div>
      <div className={prompt ? "split" : ""}>
        <div style={{ minWidth: 0 }}>
          {tab === 0 && (
            <>
              <div className="task">
                <small>
                  {ar
                    ? "الأرشيف الكامل · مليون سجل"
                    : "Complete archive · 1,000,000 rows"}{" "}
                  · SQLite
                </small>
                <div className="tools">
                  {Object.entries(schema).map(([name, table]) => (
                    <button
                      disabled={running}
                      aria-pressed={selected === name}
                      key={name}
                      onClick={() => {
                        select(name);
                        run('SELECT * FROM "' + name + '" ORDER BY 1');
                      }}
                    >
                      {name} · {num(table.count)}
                    </button>
                  ))}
                </div>
                {schema[selected] && (
                  <p dir="ltr">
                    {schema[selected].columns
                      .map((c) => c.name + " " + c.type)
                      .join(" · ")}
                  </p>
                )}
                <textarea
                  dir="ltr"
                  aria-label="SQL"
                  value={work.sql}
                  placeholder="SQL"
                  spellCheck={false}
                  maxLength={16000}
                  onChange={(e) => patch({ sql: e.target.value })}
                  onKeyDown={(e) => {
                    if (
                      !running &&
                      e.key === "Enter" &&
                      (e.ctrlKey || e.metaKey)
                    )
                      run(work.sql);
                  }}
                />
                <button
                  disabled={running || !work.sql.trim()}
                  className="accent"
                  onClick={() => run(work.sql)}
                >
                  {running ? "…" : ar ? "تشغيل" : "Run SQL"}
                </button>
                <select
                  aria-label="History"
                  value=""
                  onChange={(e) => patch({ sql: e.target.value })}
                >
                  <option value="">
                    {ar ? "سجل الاستعلامات" : "Query history"}
                  </option>
                  {work.history.map((s) => (
                    <option key={s} value={s}>
                      {s.slice(0, 100)}
                    </option>
                  ))}
                </select>
                {error && <p role="alert">{error}</p>}
                {grid && (
                  <>
                    <pre dir="ltr">{lastQuery}</pre>
                    <Grid grid={grid} />
                    <div className="tools">
                      <button
                        disabled={running || !page}
                        onClick={() => run(lastQuery, page - 1)}
                      >
                        {ar ? "السابق" : "Previous"}
                      </button>
                      {num(page + 1)}
                      <button
                        disabled={running || !grid.more}
                        onClick={() => run(lastQuery, page + 1)}
                      >
                        {ar ? "التالي" : "Next"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
          <div hidden={tab !== 1}>
            <Notebook
              grid={grid}
              cells={work.cells}
              update={(cells) => patch({ cells })}
            />
          </div>
          {tab === 2 && (
            <>
              <input
                aria-label="Search"
                placeholder={
                  ar ? "بحث في المستندات الأصلية" : "Search original documents"
                }
                value={search}
                onChange={(e) => filter(e.target.value)}
              />
              {docs.rows
                .filter((r) =>
                  r.join(" ").toLowerCase().includes(search.toLowerCase()),
                )
                .map(([ref, date, source, body, localSource, localBody]) => (
                  <details key={ref}>
                    <summary>
                      <bdi>
                        {ref} · {date}
                      </bdi>{" "}
                      · {ar ? localSource : source}
                    </summary>
                    <p>{ar ? localBody : body}</p>
                    {ar && localBody !== body && <p dir="ltr">{body}</p>}
                    <button
                      onClick={() => {
                        connect({ ...link, from: String(ref) });
                        view(5);
                      }}
                    >
                      {ar ? "ربط دليل" : "Link evidence"}
                    </button>
                  </details>
                ))}
            </>
          )}
          {tab === 3 &&
            people.rows.map(([id, name, role, dept]) => (
              <div className="task" key={id}>
                <small>
                  #{id} · {dept}
                </small>
                <h3>{name}</h3>
                <p>{role}</p>
                <button
                  onClick={() => {
                    connect({ ...link, to: String(name) });
                    view(5);
                  }}
                >
                  {ar ? "ربط بالشخصية" : "Link person"}
                </button>
              </div>
            ))}
          {tab === 4 && (
            <textarea
              rows={16}
              aria-label="Notes"
              value={work.notes}
              onChange={(e) => patch({ notes: e.target.value })}
            />
          )}
          {tab === 5 && (
            <div className="task">
              <p>
                {ar
                  ? "كل رابط فرضية تحتاج إلى تحقق."
                  : "Connections are hypotheses to verify."}
              </p>
              <datalist id="refs">
                {refs.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </datalist>
              {(["from", "label", "to"] as const).map((k, i) => (
                <label key={k}>
                  {ar ? ["من", "العلاقة", "إلى"][i] : k}
                  <input
                    list={k === "label" ? undefined : "refs"}
                    value={link[k]}
                    onChange={(e) => connect({ ...link, [k]: e.target.value })}
                  />
                </label>
              ))}
              <button
                disabled={!link.from || !link.to || !link.label}
                onClick={() => {
                  patch({ links: [...work.links, link] });
                  connect({ from: "", label: "", to: "" });
                }}
              >
                {ar ? "إضافة رابط" : "Add link"}
              </button>
              {work.links.map((l, i) => (
                <div className="edge" key={i}>
                  <b>{l.from}</b>
                  <span>── {l.label} ──</span>
                  <b>{l.to}</b>
                  <button
                    aria-label="Remove"
                    onClick={() =>
                      patch({ links: work.links.filter((_, j) => i !== j) })
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
          {tab === 6 &&
            docs.rows.map(([ref, date, source, , localSource]) => (
              <button
                className="event"
                key={ref}
                onClick={() => {
                  filter(String(ref));
                  view(2);
                }}
              >
                {date} · {ref} · {ar ? localSource : source}
              </button>
            ))}
          {tab === 7 && !prompt && (
            <>
              {guided && state.question && (
                <p>
                  {ar
                    ? "من المسؤول؟ ما المبلغ والفترة؟ وضّح ما تثبته الأدلة وحدودها، وأرفق النتائج والفرضيات المستبعدة."
                    : state.question}
                </p>
              )}
              {guided && level === 10 && (
                <details>
                  <summary>
                    {ar ? "تلميحات اختيارية" : "Optional hints"}
                  </summary>
                  {(ar
                    ? [
                        "راجع وحدات المبالغ.",
                        "اربط كل ادعاء بمصدر مستقل.",
                        "افصل بين ما ثبت وما بقي مجهولاً.",
                      ]
                    : [
                        "Check monetary units.",
                        "Support each claim independently.",
                        "Separate established facts from uncertainty.",
                      ]
                  ).map((s, i) => (
                    <details key={s}>
                      <summary>
                        {ar ? "تلميح" : "Hint"} {i + 1}
                      </summary>
                      {s}
                    </details>
                  ))}
                </details>
              )}
              <Verdict
                path={path}
                sql={work.sql}
                cells={work.cells}
                draft={work.report}
                patch={(d) => patch({ report: { ...work.report, ...d } })}
                last={
                  state.last?.scores || state.last?.local
                    ? state.last
                    : undefined
                }
                finish={(r) =>
                  setState({
                    ...state,
                    completed: r.accepted || r.local ? 10 : state.completed,
                    last: r,
                  })
                }
              />
            </>
          )}
        </div>
        {exam}
      </div>
    </div>
  );
}
