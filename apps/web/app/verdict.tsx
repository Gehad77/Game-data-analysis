import { browserEdition } from "./work-tools";
import { useState } from "react";
import { useLocale } from "./locale";
import { api, refs, Draft } from "./work-tools";
import type { Cell } from "./notebook";
const fields = [
  ["employee", "رقم الموظف المسؤول", "Responsible employee ID"],
  ["beneficiary", "مرجع المستفيد", "Beneficiary reference"],
  ["loss", "الفقد بالقروش", "Loss in piasters"],
  ["departments", "أرقام الأقسام بفواصل", "Department IDs, comma-separated"],
  [
    "years",
    "المبالغ السنوية بالقروش من ٢٠٢١ إلى ٢٠٢٥ بفواصل",
    "Annual amounts in piasters, 2021–2025, comma-separated",
  ],
  [
    "dates",
    "تاريخا أول وآخر معاملة بفاصلة",
    "First and last transaction dates, comma-separated",
  ],
  [
    "evidence",
    "مراجع أدلة مستقلة بفواصل",
    "Independent evidence IDs, comma-separated",
  ],
  [
    "sql",
    "استعلام يستخدم المعاملات والتأكيدات والتسويات ويعيد الفارق الإجمالي أو السنوي بالقروش",
    "SQL using transactions, confirmations and adjustments to return total or annual gaps in piasters",
  ],
  ["python", "تحليل بايثون", "Python analysis"],
  [
    "python_output",
    "ناتج بايثون متضمناً الإجمالي أو السنوات الخمس بالقروش",
    "Python output including total or all five annual gaps in piasters",
  ],
  [
    "alternatives",
    "الفرضيات البديلة وأسباب استبعادها",
    "Alternatives and why they were rejected",
  ],
  [
    "explanation",
    "ما الذي تثبته الأدلة؟ اربط كل ادعاء بمصدره",
    "What does the evidence establish? Cite sources for each claim.",
  ],
  ["uncertainty", "ما الذي ما زال مجهولاً؟", "What remains uncertain?"],
];
export type Result = {
  accepted: boolean;
  local?: boolean;
  scores?: number[];
  score?: number;
  supports?: boolean;
  python_support?: boolean;
};
export default function Verdict({
  path,
  sql,
  cells,
  draft,
  patch,
  last,
  finish,
}: {
  path: string;
  sql: string;
  cells: Cell[];
  draft: Draft;
  patch: (d: Draft) => void;
  last?: Result;
  finish: (r: Result) => void;
}) {
  const { ar, num } = useLocale();
  const [error, fail] = useState(false);
  const [busy, set] = useState(false);
  async function submit() {
    set(true);
    fail(false);
    const numbers = (s: string) =>
      refs(
        s
          .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632))
          .replaceAll("٬", ""),
      ).map(Number);
    try {
      const result = await api(path + "/report", "POST", {
        ...draft,
        loss: numbers(draft.loss)[0],
        employee: numbers(draft.employee)[0],
        departments: numbers(draft.departments),
        years: numbers(draft.years),
        dates: refs(draft.dates),
        evidence: refs(draft.evidence),
      });
      finish(result);
    } catch {
      fail(true);
    } finally {
      set(false);
    }
  }
  return (
    <div className="task">
      <h3>{ar ? "تقرير التحقيق النهائي" : "Final investigation report"}</h3>
      <p>
        {ar
          ? "أدخل القيم الصحيحة دون فواصل آلاف. افصل القيم المتعددة بفاصلة."
          : "Use integers without thousands separators. Separate list items with commas."}
      </p>
      <button
        onClick={() =>
          patch({
            sql,
            python: cells.map((c) => c.code).join("\n"),
            python_output: cells
              .map(
                (c) =>
                  (c.output || "") + (c.frame ? JSON.stringify(c.frame) : ""),
              )
              .join("\n"),
          })
        }
      >
        {ar ? "استيراد التحليل الحالي" : "Import current analysis"}
      </button>
      {fields.map(([key, a, b], i) => (
        <label key={key}>
          {ar ? a : b}
          {i < 7 ? (
            <input
              dir="ltr"
              value={draft[key] || ""}
              onChange={(e) => patch({ [key]: e.target.value })}
            />
          ) : (
            <textarea
              dir={i < 10 ? "ltr" : "auto"}
              value={draft[key] || ""}
              onChange={(e) => patch({ [key]: e.target.value })}
            />
          )}
        </label>
      ))}
      <label>
        {ar
          ? "هل ثبتت الآلية التفصيلية؟"
          : "Is the precise mechanism established?"}
        <select
          value={draft.mechanism || ""}
          onChange={(e) => patch({ mechanism: e.target.value })}
        >
          <option value="">—</option>
          <option value="established">{ar ? "نعم" : "Yes"}</option>
          <option value="unresolved">{ar ? "لا" : "No"}</option>
        </select>
      </label>
      <button
        className="accent"
        disabled={busy || last?.accepted}
        onClick={submit}
      >
        {browserEdition
          ? ar
            ? "حفظ وتنزيل التقرير"
            : "Save and download report"
          : ar
            ? "تقديم التقرير"
            : "Submit report"}
      </button>
      {error && (
        <p role="alert">
          {ar
            ? "راجع الحقول والمراجع والاستعلام. اكتب شرحاً وافياً."
            : "Check required fields, references, SQL and narrative detail."}
        </p>
      )}
      {last?.local && (
        <p role="status">
          {ar
            ? "تم حفظ التقرير محلياً دون تقييم رسمي."
            : "Saved locally without official grading."}
        </p>
      )}
      {last?.scores && (
        <div role="status">
          <h3>
            {last.accepted
              ? ar
                ? "اكتمل التحقيق"
                : "Investigation complete"
              : ar
                ? "يحتاج التقرير إلى مراجعة"
                : "Revision required"}{" "}
            · {num(last.score!)}/100
          </h3>
          {(ar
            ? [
                "الدقة المالية",
                "الأقسام والتواريخ",
                "سلسلة الأدلة",
                "البدائل والحدود",
              ]
            : [
                "Finance",
                "Scope and dates",
                "Evidence",
                "Alternatives and limits",
              ]
          ).map((s, i) => (
            <p key={i}>
              {s} · {num(last.scores![i])} / {num([30, 20, 30, 20][i])}
            </p>
          ))}
          {!last.python_support && (
            <p>{ar ? "راجع ناتج بايثون" : "Check the Python output"}</p>
          )}
          {!last.supports && (
            <p>
              {ar
                ? "راجع ناتج الاستعلام الداعم"
                : "Check the supporting SQL output"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
