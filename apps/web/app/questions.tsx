import { browserEdition } from "./work-tools";
import { useState } from "react";
import { useLocale } from "./locale";
import { api, refs, type GridData, csv, type Draft } from "./work-tools";

const guide = [
  [
    "هل تثبت التقارير السنوية اختفاء أموال؟ احسب الإيرادات والمصروفات والأرباح لخمس سنوات.",
    "revenue EGP, expenses EGP, profit EGP",
    "راجع وحدة التقرير|اجمع كل عمود على حدة|قارن نطاق التقرير بنطاق المعاملات",
    "Check the units|Sum each column separately|Compare the scope of reports and transactions",
    "context:سياق مالي فقط:Financial context only",
    "proof:التقارير تكفي لإثبات الفقد:Reports prove loss",
  ],
  [
    "ما الفروق الظاهرية التي تفسّرها التسويات الموثّقة؟ قارن المسجّل بالمؤكّد.",
    "reason, count, sum_piasters",
    "افحص أسباب التسويات|قارن القيم بنفس الوحدة|قد تفسّر التسوية جزءاً من الفرق فقط",
    "Inspect reasons|Compare like units|A correction may explain only part of a difference",
    "exclude:استبعد كل معاملة لها تسوية:Drop every adjusted row",
    "adjust:اطرح قيمة التسوية وحدها:Deduct the documented amount",
  ],
  [
    "كم يتبقّى بلا تفسير بعد احتساب التسويات؟",
    "total_piasters",
    "ابدأ بالمعاملات|احتفظ بالمعاملات دون تسوية|غياب تسوية يعني صفر تسويات",
    "Start with transactions|Keep unadjusted transactions|No adjustment means zero adjustment",
    "residual:الفرق بعد التسويات:Net of adjustments",
    "gross:الفرق قبل التسويات:Before adjustments",
  ],
  [
    "ما الأقسام المرتبطة بالفارق؟ قارن العدد والقيمة.",
    "department_id, count, sum_piasters",
    "استبعد الفروق الصفرية|اجمع بحسب القسم|لا تكرر القيم عند ربط المراجعات",
    "Exclude zero gaps|Group by department|Avoid counting multiple reviews as transactions",
    "uniform:موزّع بالتساوي:Uniform",
    "concentration:متركّز في أقسام محددة:Concentrated",
  ],
  [
    "متى ظهرت الفروق؟ قدّم الإجماليات السنوية والشهرية وتاريخ أول وآخر معاملة متأثرة.",
    "YYYY-MM, sum_piasters • YYYY, sum_piasters • first_date, last_date",
    "استخدم تاريخ المعاملة|اعرض الأشهر ذات الفارق فقط|أضف ملخص السنوات ثم سطر التاريخين",
    "Use transaction dates|Include only months with gaps|Append year totals and one date pair",
    "calendar:تاريخ المعاملة:Transaction date",
    "review:تاريخ المراجعة:Review date",
  ],
  [
    "هل يفسّر نقل النظام سنة ٢٠٢٣ الفارق بأكمله؟ استشهد بالوثائق والتواريخ.",
    "first_date, last_date",
    "افتح الأرشيف|قارن تقرير التقنية بالفترة المتأثرة|هل سبقت الفروق نقل النظام؟",
    "Open the archive|Compare IT documentation with the affected period|Look for earlier observations",
    "all:يفسّره بالكامل:Explains all",
    "predates:الفروق أقدم من النقل:Earlier gaps exist",
  ],
  [
    "من ارتبط بالمعاملات المتأثرة ومراجعاتها؟ قارن بالنشاط العادي. هل يكفي التكرار لإثبات المسؤولية؟",
    "T or R, employee_id, affected_count, normal_count",
    "افصل المعاملات T عن المراجعات R|عدّ أحداث المراجعة منفردة|أدرج فقط من يظهر في الحالات المتأثرة مع توثيق حدود الاستنتاج",
    "Separate transactions T from reviews R|Count review events individually|Only include people with affected activity and cite the limits of inference",
    "association:ارتباط فقط:Association only",
    "guilt:إثبات كافٍ:Sufficient proof",
  ],
  [
    "ما الشكوى التاريخية وما الأقوال المتناقضة؟ أعد بناء التسلسل الزمني بالمراجع.",
    "reference, YYYY-MM-DD",
    "ابحث عن شكوى قديمة|قارنها بأقوال المقابلة|تحقق من محضر الاجتماع",
    "Locate the earlier complaint|Compare the interview|Verify the minutes",
    "proof:إثبات قاطع:Conclusive proof",
    "conflict:تناقض يستحق التحقيق:Conflict needing review",
  ],
  [
    "ما الأدلة المستقلة التي تربط النتائج بمستفيد وشخص؟ طابق المصادر وسجل الموظف.",
    "beneficiary_reference, employee_id",
    "تتبّع مراجع النتائج|ميّز التحقّق من الملكية عن الشهادة|استشهد بثلاثة مصادر مستقلة",
    "Trace finding references|Separate ownership from witness testimony|Cite three independent sources",
    "corroboration:مصادر مستقلة متوافقة:Independent corroboration",
    "frequency:التكرار وحده:Frequency alone",
  ],
];

export default function Question({
  level,
  question,
  draft,
  patch,
  advance,
  grid,
}: {
  level: number;
  question: string;
  draft: Draft;
  patch: (x: Draft) => void;
  advance: () => Promise<void>;
  grid?: GridData;
}) {
  const { ar, num } = useLocale();
  const [hints, reveal] = useState(0);
  const [feedback, set] = useState("");
  const [pending, busy] = useState(false);
  const [title, format, arabic, english, ...options] = guide[level - 1];
  async function check() {
    busy(true);
    try {
      const res = await api("/investigation/guided/finding", "POST", {
        level,
        rows: draft.rows || "",
        interpretation: draft.choice || "",
        reasoning: draft.reasoning || "",
        evidence: refs(draft.refs),
      });
      if (res.accepted) await advance();
      else
        set(
          Object.keys(res.checks)
            .filter((k) => !res.checks[k])
            .map((k) =>
              ar
                ? (
                    {
                      values: "الأرقام والصفوف",
                      reasoning: "التفسير",
                      evidence: "المراجع",
                    } as Record<string, string>
                  )[k]
                : k,
            )
            .join(" · "),
        );
    } catch {
      set(
        ar
          ? "تحقق من الإجابة واكتب تبريراً من ١٢ حرفاً على الأقل."
          : "Check your inputs and explain in at least 12 characters.",
      );
    } finally {
      busy(false);
    }
  }
  return (
    <div className="task">
      <small>
        {ar ? "سؤال" : "Question"} {num(level)} / {num(10)}
      </small>
      <h3>{ar ? title : question}</h3>
      {(ar ? arabic : english)
        .split("|")
        .slice(0, hints)
        .map((x) => (
          <p key={x}>{x}</p>
        ))}
      {hints < 3 && (
        <button onClick={() => reveal(hints + 1)}>
          {ar ? "تلميح" : "Hint"} +
        </button>
      )}
      <p>
        {ar
          ? "صفوف بلا عناوين، بفواصل. مبالغ العمليات بالقروش."
          : "Comma-separated rows without headers. Transaction amounts in piasters."}
      </p>
      <code dir="ltr">{format}</code>
      <textarea
        aria-label="CSV"
        dir="ltr"
        value={draft.rows || ""}
        onChange={(e) => patch({ rows: e.target.value })}
      />
      {grid && (
        <button
          onClick={() =>
            patch({
              rows: [draft.rows, csv(grid, false)].filter(Boolean).join("\n"),
            })
          }
        >
          {ar ? "أضف نتائج الصفحة" : "Append result rows"}
        </button>
      )}
      <select
        aria-label={ar ? "التفسير" : "Interpretation"}
        value={draft.choice || ""}
        onChange={(e) => patch({ choice: e.target.value })}
      >
        <option value="">{ar ? "اختر استنتاجاً" : "Interpretation"}</option>
        {options.map((o) => {
          const [v, a, b] = o.split(":");
          return (
            <option key={v} value={v}>
              {ar ? a : b}
            </option>
          );
        })}
      </select>
      <label>
        {ar ? "التفسير بالأدلة" : "Reasoning"}
        <textarea
          value={draft.reasoning || ""}
          onChange={(e) => patch({ reasoning: e.target.value })}
        />
      </label>
      <label>
        {ar ? "مراجع الوثائق عند الحاجة" : "Document references when relevant"}
        <input
          dir="ltr"
          value={draft.refs || ""}
          onChange={(e) => patch({ refs: e.target.value })}
        />
      </label>
      <button className="accent" disabled={pending} onClick={check}>
        {browserEdition
          ? ar
            ? "حفظ الإجابة والمتابعة"
            : "Save and continue"
          : ar
            ? "تحقّق من النتيجة"
            : "Submit finding"}
      </button>
      {feedback && (
        <p role="alert">
          {ar ? "راجع" : "Review"} · {feedback}
        </p>
      )}
    </div>
  );
}
