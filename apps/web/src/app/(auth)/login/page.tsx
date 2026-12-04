"use client";
import { useState, useEffect } from "react";
import { ArrowRight, Play } from "lucide-react";
import Brand from "@/components/ui/Brand";
import { destination, demo, request, sectors, Role } from "@/model";

export default function Login() {
  const [role, setRole] = useState<Role>(),
    [en, setEn] = useState(false),
    [register, setRegister] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [sector, setSector] = useState<string>(),
    [current, setCurrent] = useState<Role>();
  const t = (a: string, b: string) => (en ? b : a);
  function choose(side: Role) {
    setRole(side);
    setEn(side === "buyer");
    setError("");
  }
  function path(side: Role) {
    if (side === "buyer") return "/buyer/brief";
    if (sector) return "/dashboard/kesiapan?sector=" + sector;
    const params = new URLSearchParams(location.search);
    return params.get("tab") === "penawaran"
      ? "/dashboard/penawaran"
      : params.has("role")
        ? "/dashboard/kesiapan"
        : "/dashboard";
  }
  useEffect(() => {
    const query = new URLSearchParams(location.search),
      r = query.get("role");
    if (r === "buyer" || r === "umkm") choose(r);
    else setEn(query.get("lang") === "en");
    setSector(sectors.find((s) => s.id === query.get("sector"))?.id);
    request()
      .then((data) => setCurrent(data.me.role))
      .catch(() => {});
  }, []);
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "id";
  }, [en]);
  return (
    <main className="login">
      <div className="loginbox">
        <div className="between">
          <Brand />
          <button onClick={() => setEn(!en)}>
            {en ? "ID / ● EN" : "● ID / EN"}
          </button>
        </div>
        <h1>
          {!role
            ? t("Masuk sebagai", "Choose your role")
            : register
              ? t("Buat akun", "Create account")
              : t("Masuk", "Sign in")}
        </h1>
        {current && (!role || role === current) && (
          <a
            className="underline"
            href={role ? path(current) : destination(current)}
          >
            {t("Lanjutkan sesi", "Continue session")} · {current.toUpperCase()}
          </a>
        )}
        {!role ? (
          (["umkm", "buyer"] as const).map((r) => (
            <div key={r} className="mt-6">
              <button
                className={"btn full " + (r === "buyer" ? "dark" : "")}
                onClick={() => choose(r)}
              >
                {r === "umkm" ? "UMKM / Eksportir" : "Buyer / Importer"}
                <ArrowRight />
              </button>
              <button className="mt-2" onClick={() => demo(r, sector)}>
                <Play />
                {r === "umkm" ? "Demo UMKM" : "Try buyer demo"}
              </button>
            </div>
          ))
        ) : (
          <>
            <button
              onClick={() => {
                setRole(undefined);
                setRegister(false);
              }}
            >
              ← {role === "umkm" ? "UMKM" : "Buyer"} ·{" "}
              {t("Ganti peran", "Change role")}
            </button>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const values = Object.fromEntries(
                  new FormData(e.currentTarget),
                );
                setBusy(true);
                setError("");
                try {
                  await request({
                    ...values,
                    action: register ? "register" : "login",
                    role,
                  });
                  location.assign(path(role));
                } catch (e) {
                  setError((e as Error).message);
                  setBusy(false);
                }
              }}
            >
              {register && (
                <label>
                  {t("Nama usaha", "Company name")}
                  <input name="name" required maxLength={120} />
                </label>
              )}
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                />
              </label>
              <label>
                {t(
                  "Kata sandi (minimal 8 karakter)",
                  "Password (8 characters minimum)",
                )}
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete={register ? "new-password" : "current-password"}
                />
              </label>
              {error && <p role="alert">{error}</p>}
              <button className="btn full" disabled={busy}>
                {register ? t("Daftar", "Register") : t("Masuk", "Sign in")}
                <ArrowRight />
              </button>
            </form>
            <div className="between flex-wrap mt-4">
              <button
                onClick={() => {
                  setRegister(!register);
                  setError("");
                }}
              >
                {register
                  ? t("Masuk", "Sign in")
                  : t("Buat akun", "Create account")}
              </button>
              <button disabled={busy} onClick={() => demo(role, sector)}>
                <Play />
                {role === "buyer" ? "Try buyer demo" : "Demo UMKM"}
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
