"use client";
import { useLocale } from "./locale";
import Investigation from "./investigation";
import { FormEvent, useState, useEffect } from "react";
import {
  Fingerprint,
  ArrowRight,
  FolderOpen,
  LogOut,
  MapPin,
  CalendarDays,
  Users,
  Building2,
} from "lucide-react";
import Scan from "./scan";
import summary from "../../../cases/case-001/public/summary.json";

const titles: Record<string, string> = {
  login: "Sign in",
  register: "Create account",
  forgot: "Reset password",
  reset: "Set new password",
};
async function request(action: string, data?: object) {
  const res = await fetch(
    "/api/v1/auth/" + action,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Detective": "1" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const result = await res.json();
  if (!res.ok)
    throw Error(
      typeof result.detail === "string"
        ? result.detail
        : "Check your email address and password length.",
    );
  return result;
}

export default function Portal({ screen }: { screen: string }) {
  const { ar, t, num } = useLocale();
  const [player, setPlayer] = useState<{
    email: string;
    completed: number;
    case: typeof summary;
  }>();
  const [message, show] = useState("");
  const [busy, setBusy] = useState(true);
  const dashboard = screen === "dashboard" || screen === "case";
  useEffect(() => {
    setBusy(false);
    if (dashboard)
      request("me")
        .then(setPlayer)
        .catch(() => location.replace("/login"));
  }, [dashboard]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (screen === "reset") data.token = location.hash.slice(1);
    try {
      await request(screen, data);
      if (screen === "forgot")
        show(
          "If registered, find your 15-minute reset link in the local development outbox.",
        );
      else location.assign(screen === "reset" ? "/login" : "/dashboard");
    } catch (error) {
      show((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const file = player?.case || summary;
  return (
    <>
      <header>
        <nav>
          <a className="brand" href="/">
            <Fingerprint size={33} />
            {t("DATA DETECTIVE")}
          </a>
          {dashboard ? (
            <button
              onClick={async () => {
                await request("logout", {});
                location.replace("/login");
              }}
            >
              <LogOut size={16} />
              {t("Sign out")}
            </button>
          ) : (
            <a
              className="outline"
              href={screen === "login" ? "/register" : "/login"}
            >
              {screen === "login" ? t("Register") : t("Sign in")}
              <ArrowRight size={16} />
            </a>
          )}
        </nav>
      </header>
      <main>
        {screen === "case" ? (
          player ? (
            <Investigation />
          ) : (
            <p>{t("Checking session…")}</p>
          )
        ) : screen === "home" ? (
          <section>
            <div>
              <small>{t("INVESTIGATION SIMULATOR")}</small>
              <h1>
                {t("DATA")}
                <br />
                <span>{t("DETECTIVE")}</span>
              </h1>
              <p>{t("Every dataset hides a story. Find the truth.")}</p>
              <a className="primary" href="/register">
                {t("Start investigation")} <ArrowRight size={19} />
              </a>
            </div>
            <Scan />
          </section>
        ) : dashboard ? (
          <article>
            <small>{t("PLAYER DASHBOARD")}</small>
            <h2>{t("Case desk")}</h2>
            <p>{player?.email || t("Checking session…")}</p>
          </article>
        ) : (
          <form method="post" onSubmit={submit}>
            <small>{t("DETECTIVE ACCESS")}</small>
            <h2>{t(titles[screen])}</h2>
            {screen !== "reset" && (
              <label>
                {t("Email address")}
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                />
              </label>
            )}
            {screen !== "forgot" && (
              <label>
                {t("Password")}
                <input
                  type="password"
                  name="password"
                  minLength={10}
                  maxLength={128}
                  placeholder={t("At least 10 characters")}
                  autoComplete={
                    screen === "login" ? "current-password" : "new-password"
                  }
                  required
                />
              </label>
            )}
            <p role="status">{t(message)}</p>
            <button className="primary" disabled={busy}>
              {busy
                ? t("Please wait…")
                : screen === "forgot"
                  ? t("Request reset link")
                  : t(titles[screen])}
              <ArrowRight size={18} />
            </button>
            {screen === "login" && (
              <a href="/forgot">{t("Forgot password?")}</a>
            )}
            {screen === "register" && (
              <a href="/login">{t("Already registered? Sign in")}</a>
            )}
          </form>
        )}
        {(screen === "home" || (player && screen === "dashboard")) && (
          <aside>
            <div>
              <small>
                <FolderOpen size={18} /> {t(file.id)} / {t("CONFIDENTIAL")}
              </small>
              <h3>{t(file.title)}</h3>
              <div className="flex flex-wrap gap-4 text-sm text-slate-300">
                <span>
                  <MapPin />
                  {t(file.location)}
                </span>
                <span>
                  <CalendarDays />
                  {ar ? "٢٠٢١–٢٠٢٥" : file.period}
                </span>
              </div>
            </div>
            <div>
              <small>SQLite</small>
              <h3>
                {num(1000000)} {ar ? "سجل" : "records"}
              </h3>
            </div>
            {player && (
              <div className="w-full">
                <div className="flex flex-wrap gap-5">
                  <span>
                    <Users />
                    {num(file.employees)} {ar ? "موظفاً" : "employees"}
                  </span>
                  <span>
                    <Building2 />
                    {num(file.departments)} {ar ? "قسماً" : "departments"}
                  </span>
                  <span>
                    {ar
                      ? "فُتحت القضية في ١٥ يناير ٢٠٢٦"
                      : "Opened " + file.opened}
                  </span>
                </div>
                <a className="primary" href="/case">
                  {t("Open case")}
                  <ArrowRight size={18} />
                </a>
              </div>
            )}
          </aside>
        )}
      </main>
    </>
  );
}
