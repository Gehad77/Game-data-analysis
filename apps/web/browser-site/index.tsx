import { createRoot } from "react-dom/client";
import { useState } from "react";
import { Fingerprint, FolderOpen } from "lucide-react";
import { Locale, useLocale } from "../app/locale";
import Hospital from "../app/hospital";
import Investigation from "../app/investigation";
import { installBrowserStorage } from "../app/work-tools";
import { openFile, localApi } from "./storage";

installBrowserStorage(localApi);
function Site() {
  const { ar, t } = useLocale();
  const [state, show] = useState("start");
  async function load(file: File) {
    show("loading");
    try {
      await openFile(file);
      localStorage.setItem("evergreen.browser.check", "1");
      show("ready");
    } catch (e) {
      show(e instanceof DOMException ? "storage" : "invalid");
    }
  }
  return (
    <>
      <header>
        <nav>
          <b className="brand">
            <Fingerprint />
            {t("DATA DETECTIVE")}
          </b>
          <small>{ar ? "نسخة المتصفح" : "Browser edition"}</small>
        </nav>
      </header>
      <main>
        {state !== "ready" ? (
          <div className="launch">
            <Hospital ar={ar} shot={0} />
            <div className="sheet">
              <small>
                {ar
                  ? "القضية ٠٠١ · مركز إيفرغرين الطبي"
                  : "CASE 001 · Evergreen Medical Center"}
              </small>
              <h2>{t("The Silent Millions")}</h2>
              <p>
                {ar
                  ? "خمس سنوات من الأرباح ومليون سجل. هل تحكي الأرقام القصة كاملة؟ افتح ملف اللاعب لبدء التحقيق الموجّه أو المفتوح."
                  : "Five years of profit. One million records. Do the figures tell the whole story? Open the player file for guided or open investigation."}
              </p>
              <label className="primary">
                <FolderOpen />
                {state === "loading"
                  ? ar
                    ? "جارٍ فحص الملف…"
                    : "Checking file…"
                  : ar
                    ? "اختيار ملف اللاعب"
                    : "Choose player file"}
                <input
                  type="file"
                  accept=".zip,.sqlite"
                  disabled={state === "loading"}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) load(file);
                  }}
                />
              </label>
              <p dir="ltr">evergreen_player.zip · evergreen.sqlite</p>
              {state === "invalid" && (
                <p role="alert">
                  {ar
                    ? "تعذّر فتح الملف. اختر ملف اللاعب الأصلي أو قاعدة البيانات، وتأكد من استخدام متصفح حديث."
                    : "Choose the original player ZIP or SQLite file in a current browser."}
                </p>
              )}
              {state === "storage" && (
                <p role="alert">
                  {ar
                    ? "اسمح بالتخزين المحلي للمتصفح."
                    : "Enable local browser storage."}
                </p>
              )}
              <p>
                {ar
                  ? "اختَر ملف اللاعب من جهازك من غير فك الضغط. بياناته لا تُرفع إلى الإنترنت. عند العودة، اختَر نفس الملف لاستكمال التحقيق."
                  : "Your file stays on this device. Select it again to resume."}
              </p>
              <a href="./practice/" className="trial">
                {ar
                  ? "ما عندكش الملف؟ جرّب النسخة المصغّرة بأربع مهمات"
                  : "No file? Try the four-mission preview"}{" "}
                →
              </a>
            </div>
          </div>
        ) : (
          <Investigation />
        )}
        <p className="notice">
          {ar
            ? "الحفظ على هذا المتصفح فقط. تُفحص الإجابات للتأكد من اكتمالها، والتقييم الرسمي يحتاج إلى الخادم."
            : "Saved in this browser only. Answers are checked for completeness. Official grading requires the server."}
        </p>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <Locale>
    <Site />
  </Locale>,
);
