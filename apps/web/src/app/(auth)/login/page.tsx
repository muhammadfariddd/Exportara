"use client";
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Eye,
  EyeOff,
  LogIn,
  RefreshCw,
  ShoppingBag,
  X,
} from "lucide-react";
import Brand from "@/components/ui/Brand";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useDocumentTitle } from "@/components/ui/useDocumentTitle";
import { demo, english, request, sectors, Role } from "@/model";
import "./login.css";

export default function Login() {
  const [role, setRole] = useState<Role>(),
    [en, setEn] = useState(false),
    [languageChosen, setLanguageChosen] = useState(false),
    [register, setRegister] = useState(false),
    [showPassword, setShowPassword] = useState(false),
    [busy, setBusy] = useState(false),
    [demoRoleLoading, setDemoRoleLoading] = useState<Role | null>(null),
    [error, setError] = useState(""),
    [sector, setSector] = useState<string>();
  const t = (a: string, b: string) => (en ? b : a);

  function choose(side: Role) {
    setRole(side);
    if (!languageChosen) setEn(side === "buyer");
    setError("");
  }

  function pickLang(next: boolean) {
    setEn(next);
    setLanguageChosen(true);
    try {
      localStorage.setItem("lang", next ? "en" : "id");
    } catch {}
  }

  function restart() {
    setRole(undefined);
    setRegister(false);
    setShowPassword(false);
    setError("");
  }

  async function startDemo(side: Role) {
    setBusy(true);
    setDemoRoleLoading(side);
    setError("");
    if (languageChosen) {
      try {
        localStorage.setItem(`exportara-ws-lang-${side}`, en ? "en" : "id");
      } catch {}
    } else {
      try {
        localStorage.setItem(
          `exportara-ws-lang-${side}`,
          side === "buyer" ? "en" : "id",
        );
      } catch {}
    }
    try {
      await demo(side, sector);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
      setDemoRoleLoading(null);
    }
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
    if (r === "buyer" || r === "umkm") setRole(r);
    const lang = query.get("lang");
    let savedLang: string | null = null;
    try {
      savedLang = localStorage.getItem("lang");
    } catch {}
    const resolvedLang =
      lang === "en" || lang === "id"
        ? lang
        : savedLang === "en" || savedLang === "id"
          ? savedLang
          : null;
    setLanguageChosen(resolvedLang !== null);
    setEn(resolvedLang === "en" || (resolvedLang !== "id" && r === "buyer"));
    setSector(sectors.find((s) => s.id === query.get("sector"))?.id);
  }, []);

  useDocumentTitle(
    `${register ? (en ? "Sign up" : "Daftar") : en ? "Sign in" : "Masuk"} | Exportara`,
  );

  useEffect(() => {
    document.documentElement.lang = en ? "en" : "id";
  }, [en]);

  const sectorIdx = sector ? sectors.findIndex((s) => s.id === sector) : -1;
  const selectedSectorLabel =
    sectorIdx >= 0
      ? en
        ? english[sectorIdx]
        : sectors[sectorIdx].label_id
      : undefined;

  const quickAccess = (
    <section className="authQuick" aria-labelledby="quick-login-title">
      <div className="between" style={{ marginBottom: 10 }}>
        <h2 id="quick-login-title" style={{ margin: 0 }}>
          {t("Masuk cepat (Simulasi Demo)", "Quick access (Demo)")}
        </h2>
      </div>
      <div className="authQuickActions">
        <button
          type="button"
          className="authQuickBtn"
          disabled={busy}
          onClick={() => startDemo("umkm")}
        >
          {demoRoleLoading === "umkm" && (
            <RefreshCw className="authSpin" aria-hidden="true" />
          )}
          <span>
            {demoRoleLoading === "umkm"
              ? t("Menyiapkan...", "Loading...")
              : t("Lanjut sebagai UMKM", "Continue as UMKM")}
          </span>
        </button>
        <button
          type="button"
          className="authQuickBtn"
          disabled={busy}
          onClick={() => startDemo("buyer")}
        >
          {demoRoleLoading === "buyer" && (
            <RefreshCw className="authSpin" aria-hidden="true" />
          )}
          <span>
            {demoRoleLoading === "buyer"
              ? t("Menyiapkan...", "Loading...")
              : t("Lanjut sebagai Pembeli", "Continue as Buyer")}
          </span>
        </button>
      </div>
    </section>
  );

  return (
    <main className="login">
      <div className="loginbox">
        <div className="between authTop">
          <Brand showName />
          <div className="login-utils">
            <div
              className="authLang"
              data-en={en}
              role="group"
              aria-label={t("Bahasa", "Language")}
            >
              <button
                type="button"
                aria-pressed={!en}
                aria-label="ID · Bahasa Indonesia"
                onClick={() => pickLang(false)}
              >
                ID
              </button>
              <button
                type="button"
                aria-pressed={en}
                aria-label="EN · English"
                onClick={() => pickLang(true)}
              >
                EN
              </button>
            </div>
            <ThemeToggle en={en} />
          </div>
        </div>

        <header className="authHeading">
          <h1 id="login-title">
            {!role
              ? t("Masuk dengan akun", "Sign in to Exportara")
              : register
                ? t("Buat akun baru", "Create account")
                : t("Masuk dengan akun", "Sign in with account")}
          </h1>
          {!role ? (
            <p>
              {t(
                "Pilih peran akunmu atau gunakan akses cepat di bawah.",
                "Select your account role or continue directly below.",
              )}
            </p>
          ) : (
            <div className="authRoleLine">
              <span className="authRoleTag">
                <i aria-hidden="true" />
                {role === "buyer"
                  ? t("Pembeli / Importir", "Buyer / Importer")
                  : t("UMKM / Eksportir", "Supplier / Exporter")}
              </span>
              <button type="button" disabled={busy} onClick={restart}>
                <ArrowLeft aria-hidden="true" />
                <span className="authLabel">
                  {t("Ganti peran", "Change role")}
                </span>
              </button>
            </div>
          )}
        </header>

        {selectedSectorLabel && (
          <div className="authSectorBadge">
            <span>
              {t("Sektor dipilih:", "Selected sector:")}{" "}
              <strong>{selectedSectorLabel}</strong>
            </span>
            <button
              type="button"
              aria-label={t("Hapus pilihan sektor", "Clear selected sector")}
              onClick={() => setSector(undefined)}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        )}

        {!role ? (
          <>
            {error && <p role="alert">{error}</p>}
            <div className="authRoles">
              <button
                type="button"
                className="btn full"
                onClick={() => choose("umkm")}
              >
                <span>
                  <Box aria-hidden="true" />
                  {t("UMKM / Eksportir", "Supplier / Exporter")}
                </span>
                <ArrowRight aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn dark full"
                onClick={() => choose("buyer")}
              >
                <span>
                  <ShoppingBag aria-hidden="true" />
                  {t("Pembeli / Importir", "Buyer / Importer")}
                </span>
                <ArrowRight aria-hidden="true" />
              </button>
            </div>

            {quickAccess}

            <nav className="authHome">
              <a href="/">
                <ArrowLeft aria-hidden="true" />
                <span className="authLabel">
                  {t("Kembali ke Beranda", "Back to home")}
                </span>
              </a>
            </nav>
          </>
        ) : (
          <>
            <form
              aria-labelledby="login-title"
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
                  if (languageChosen) {
                    try {
                      localStorage.setItem(
                        `exportara-ws-lang-${role}`,
                        en ? "en" : "id",
                      );
                    } catch {}
                  }
                  location.assign(path(role));
                } catch (e) {
                  setError((e as Error).message);
                  setBusy(false);
                }
              }}
            >
              {register && (
                <label className="authField">
                  <span>{t("Nama usaha", "Company name")}</span>
                  <input
                    name="name"
                    required
                    maxLength={120}
                    autoComplete="organization"
                    placeholder={t(
                      "PT Karya Nusantara",
                      "Sakura Imports Co.",
                    )}
                  />
                </label>
              )}
              <label className="authField">
                <span>Email</span>
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder={t("nama@perusahaan.com", "name@company.com")}
                />
              </label>
              <div className="authField">
                <label htmlFor="login-password">
                  {t("Kata sandi", "Password")}
                </label>
                <div className="authPassword">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={128}
                    aria-describedby={register ? "password-hint" : undefined}
                    autoComplete={
                      register ? "new-password" : "current-password"
                    }
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? t("Sembunyikan kata sandi", "Hide password")
                        : t("Tampilkan kata sandi", "Show password")
                    }
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" />
                    ) : (
                      <Eye aria-hidden="true" />
                    )}
                  </button>
                </div>
                {register && (
                  <small className="authHint" id="password-hint">
                    {t("Minimal 8 karakter.", "At least 8 characters.")}
                  </small>
                )}
              </div>
              {error && <p role="alert">{error}</p>}
              <button className="authSubmit" disabled={busy}>
                <LogIn aria-hidden="true" />
                {busy
                  ? t("Memproses…", "Please wait…")
                  : register
                    ? t("Daftar", "Register")
                    : t("Masuk", "Sign in")}
              </button>
            </form>

            <div className="authSwitch">
              <span>
                {register
                  ? t("Sudah punya akun?", "Already have an account?")
                  : t("Belum punya akun?", "New to Exportara?")}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setRegister(!register);
                  setShowPassword(false);
                  setError("");
                }}
              >
                {register
                  ? t("Masuk", "Sign in")
                  : t("Daftar akun", "Create account")}
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
