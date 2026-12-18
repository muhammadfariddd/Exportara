"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowLeftRight,
  Bell,
  ClipboardList,
  FileText,
  Gauge,
  Globe,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  MessagesSquare,
  Package,
  RefreshCw,
  Send,
  ShieldAlert,
  Store,
  User,
  Users,
} from "lucide-react";
import { readiness } from "@exportara/matching";
import {
  chatConsult,
  request,
  State,
  sectors,
  english,
  questions,
  Role,
  demo,
  destination,
} from "@/model";
import ThemeToggle from "./ui/ThemeToggle";
import Matches from "./Matches";
import Profile from "./Profile";
import Documents from "./Documents";
import Offers from "./Offers";
import Markets from "./Markets";
import Consultations from "./Consultations";
import UmkmSummary from "./UmkmSummary";
import BuyerSummary from "./BuyerSummary";
import LandingChatbot from "./LandingChatbot";

interface NavItem {
  id: string;
  titleId: string;
  titleEn: string;
  navId: string;
  navEn: string;
}

const NAV_ITEMS: Record<Role, NavItem[]> = {
  umkm: [
    { id: "", titleId: "Ringkasan", titleEn: "Overview", navId: "Ringkasan", navEn: "Overview" },
    { id: "kesiapan", titleId: "Kesiapan & FOB", titleEn: "Readiness & FOB", navId: "Kesiapan & FOB", navEn: "Readiness & FOB" },
    { id: "pembeli", titleId: "Pembeli", titleEn: "Buyers", navId: "Pembeli", navEn: "Buyers" },
    { id: "penawaran", titleId: "Penawaran", titleEn: "Proposals", navId: "Penawaran", navEn: "Proposals" },
    { id: "dokumen", titleId: "Dokumen", titleEn: "Documents", navId: "Dokumen", navEn: "Documents" },
    { id: "pasar", titleId: "Pasar", titleEn: "Markets", navId: "Pasar", navEn: "Markets" },
    { id: "chat", titleId: "Konsultasi", titleEn: "Consultations", navId: "Konsultasi", navEn: "Consultations" },
  ],
  buyer: [
    { id: "", titleId: "Ringkasan", titleEn: "Overview", navId: "Ringkasan", navEn: "Overview" },
    { id: "brief", titleId: "Brief pembeli", titleEn: "Buyer brief", navId: "Brief pembeli", navEn: "Buyer brief" },
    { id: "suppliers", titleId: "Pemasok", titleEn: "Suppliers", navId: "Pemasok", navEn: "Suppliers" },
    { id: "proposals", titleId: "Penawaran masuk", titleEn: "Incoming proposals", navId: "Penawaran", navEn: "Proposals" },
    { id: "samples", titleId: "Sampel", titleEn: "Samples", navId: "Sampel", navEn: "Samples" },
    { id: "account", titleId: "Akun", titleEn: "Account", navId: "Akun", navEn: "Account" },
    { id: "chat", titleId: "Konsultasi", titleEn: "Consultations", navId: "Konsultasi", navEn: "Consultations" },
  ],
};

const tabIcons = {
  umkm: [LayoutGrid, Gauge, Users, Send, FileText, Globe, MessagesSquare],
  buyer: [LayoutDashboard, ClipboardList, Store, Inbox, Package, User, MessagesSquare],
};

// 4 core quick shortcuts + ThemeToggle = 5 circular icons in the floating dark dock
// (vertical on desktop left edge, horizontal centered floating pill on mobile/tablet).
const DOCK_INDICES = [0, 1, 2, 6];

const subtitles: Record<Role, Record<string, [string, string]>> = {
  umkm: {
    "": [
      "Pantau kesiapan ekspor, pembeli cocok, dan aktivitas penawaran.",
      "Track export readiness, matched buyers, and proposal activity.",
    ],
    kesiapan: [
      "Lengkapi data produk dan hitung estimasi harga FOB.",
      "Complete product details and calculate estimated FOB pricing.",
    ],
    pembeli: [
      "Pembeli internasional yang cocok dengan profil produkmu.",
      "International buyers matched to your product profile.",
    ],
    penawaran: [
      "Penawaran ekspor yang telah kamu kirim beserta statusnya.",
      "Export proposals you have sent and their current status.",
    ],
    dokumen: [
      "Lembar spesifikasi dan draf proforma invoice siap cetak.",
      "Print-ready product specifications and draft proforma invoices.",
    ],
    pasar: [
      "Riset nilai ekspor dan negara tujuan berdasarkan kode HS.",
      "Export value and top destination markets by HS code.",
    ],
    chat: [
      "Ruang negosiasi dan kesepakatan deal dengan pembeli.",
      "Direct negotiations and deal agreements with buyers.",
    ],
  },
  buyer: {
    "": [
      "Pantau pemasok Indonesia yang cocok, penawaran masuk, dan sampel.",
      "Monitor matched Indonesian suppliers, proposals, and sample evaluations.",
    ],
    brief: [
      "Atur kebutuhan perusahaan, kode HS, dan rentang harga FOB target.",
      "Define your company requirements, HS code, and target FOB range.",
    ],
    suppliers: [
      "Pemasok terverifikasi dan referensi berdasarkan kecocokan brief Anda.",
      "Verified and reference suppliers ranked against your brief.",
    ],
    proposals: [
      "Tinjau penawaran pemasok, minta sampel, atau kirim catatan revisi.",
      "Review supplier offers, request samples, or send feedback.",
    ],
    samples: [
      "Pantau penawaran yang sedang dalam tahap evaluasi sampel.",
      "Track proposals with active sample evaluations.",
    ],
    account: [
      "Detail akun perusahaan dan konfigurasi brief pengadaan aktif.",
      "Your company account and active sourcing configuration.",
    ],
    chat: [
      "Negosiasi langsung, kesepakatan deal, dan ulasan pemasok.",
      "Direct negotiations, deal agreements, and supplier reviews.",
    ],
  },
};

function initialsFrom(name?: string) {
  return (
    (name ?? "")
      .split(/\s+/)
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "EX"
  );
}

export default function Workspace({ role, tab }: { role: Role; tab: string }) {
  const isBuyer = role === "buyer",
    base = destination(role);
  const [en, setEn] = useState(isBuyer);
  const [state, setState] = useState<State>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [profileOpen, setProfileOpen] = useState(false);

  const profileMenuRef = useRef<HTMLDivElement>(null);
  const langKey = `exportara-ws-lang-${role}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(langKey);
      if (saved === "en" || saved === "id") {
        setEn(saved === "en");
      } else {
        setEn(isBuyer);
      }
    } catch {
      setEn(isBuyer);
    }
  }, [isBuyer, langKey]);

  function changeLang(next: boolean) {
    setEn(next);
    try {
      localStorage.setItem(langKey, next ? "en" : "id");
    } catch {}
  }

  const items = NAV_ITEMS[role],
    index = items.findIndex((item) => item.id === tab);
  const href = (i: number) => base + (i ? "/" + items[i].id : "");

  useEffect(() => {
    document.documentElement.lang = en ? "en" : "id";
    const active = items[index] ?? items[0];
    if (active) {
      document.title = `${en ? active.titleEn : active.titleId} | Exportara`;
    }
  }, [en, index, items]);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const res = await fetch("/api/workspace", { cache: "no-store" });
        if (!alive) return;
        if (res.status === 401) {
          location.replace("/login?role=" + role);
          return;
        }
        const data = await res.json();
        if (!res.ok) throw Error(data.error);
        if (data.me.role !== role) {
          location.replace(destination(data.me.role));
          return;
        }
        if (alive) setState(data);
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    }
    load();
    const timer =
      index === 3 || index === 0
        ? setInterval(() => {
            if (!document.hidden) load();
          }, 10000)
        : undefined;
    document
      .querySelector(".ws-topnav [aria-current='page']")
      ?.scrollIntoView({ inline: "center", block: "nearest" });
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [index, role]);

  useEffect(() => {
    if (!profileOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (!profileMenuRef.current?.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setProfileOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileOpen]);

  async function consult(id: string) {
    setBusy(true);
    setError("");
    try {
      const { room } = await chatConsult(id);
      location.assign(base + "/chat?room=" + encodeURIComponent(room));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  async function submit(data: object, to: string) {
    setBusy(true);
    setError("");
    try {
      await request({ ...data, account: state!.me.id });
      location.assign(to);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const profile = state?.me.profile;
  const ready = profile && readiness(questions(profile.sector), profile.checks);
  const target = state
    ? sectors.find(
        (x) => x.id === new URLSearchParams(location.search).get("sector"),
      )?.id
    : undefined;
  const attention = state
    ? state.offers.filter((o) => o.status !== "Declined").length
    : 0;

  const firstActionTitle = en ? items[1].titleEn : items[1].titleId;
  const setup = (
    <div className="panel empty-setup">
      <span className="eyebrow">
        {en ? "Workspace onboarding" : "Langkah awal"}
      </span>
      <h2>
        {isBuyer
          ? en
            ? "What are you looking for?"
            : "Produk apa yang Anda cari?"
          : en
            ? "What is your flagship product?"
            : "Apa produk unggulanmu?"}
      </h2>
      <p>
        {isBuyer
          ? en
            ? "Add a sourcing brief with your target HS code, volume, and FOB budget to rank matching Indonesian suppliers."
            : "Tambahkan brief pengadaan dengan kode HS, volume, dan rentang harga FOB target untuk memeringkat pemasok Indonesia."
          : en
            ? "Fill in your product profile to check export readiness, estimate FOB pricing, and match with international buyers."
            : "Isi profil produk untuk memeriksa skor kesiapan ekspor, menghitung harga FOB, dan mencari pembeli internasional."}
      </p>
      <a className="btn" href={href(1)}>
        {firstActionTitle}
        <ArrowRight />
      </a>
    </div>
  );

  const currentItem = items[index];
  const page = currentItem ? (en ? currentItem.titleEn : currentItem.titleId) : "404";
  const subtitlePair = subtitles[role][tab];
  const pageSubtitle = subtitlePair ? (en ? subtitlePair[1] : subtitlePair[0]) : "";
  const sectorIdx = profile
    ? sectors.findIndex((s) => s.id === profile.sector)
    : -1;
  const buyerSectorName =
    sectorIdx >= 0
      ? en
        ? english[sectorIdx]
        : sectors[sectorIdx].label_id
      : profile?.sector ?? "—";

  return (
    <div className="workspace-shell">
      <header className="ws-topbar">
        <div className="ws-topbar-inner">
          <a href="/" className="ws-brand" aria-label="Exportara">
            <span className="ws-brand-tile" aria-hidden="true">
              <i />
            </span>
            <span className="ws-brand-wordmark">Exportara</span>
          </a>

          <nav
            className="ws-topnav"
            aria-label={en ? "Workspace sections" : "Navigasi ruang kerja"}
          >
            {items.map((item, i) => {
              const Icon = tabIcons[role][i];
              const label = en ? item.navEn : item.navId;
              const fullTitle = en ? item.titleEn : item.titleId;
              const count =
                item.id === (isBuyer ? "proposals" : "penawaran") &&
                attention > 0
                  ? attention
                  : 0;
              return (
                <a
                  key={item.id}
                  href={href(i)}
                  aria-current={tab === item.id ? "page" : undefined}
                  aria-label={count ? `${fullTitle}, ${count}` : fullTitle}
                >
                  <Icon aria-hidden="true" />
                  <span>{label}</span>
                  {count > 0 && <b className="ws-nav-count">{count}</b>}
                </a>
              );
            })}
          </nav>

          <div className="ws-actions">
            {state?.demo && (
              <button
                type="button"
                className="ws-switch-pill"
                onClick={() => demo(isBuyer ? "umkm" : "buyer")}
                title={
                  isBuyer
                    ? en
                      ? "Switch to UMKM workspace"
                      : "Beralih ke ruang kerja UMKM"
                    : en
                      ? "Switch to Buyer workspace"
                      : "Beralih ke ruang kerja Pembeli"
                }
              >
                <ArrowLeftRight aria-hidden="true" />
                <span>
                  {isBuyer
                    ? en
                      ? "Continue as UMKM"
                      : "Lanjut sebagai UMKM"
                    : en
                      ? "Continue as Buyer"
                      : "Lanjut sebagai Pembeli"}
                </span>
              </button>
            )}

            <div
              className="ws-lang-switch"
              role="group"
              aria-label={en ? "Language" : "Bahasa"}
            >
              <button
                type="button"
                aria-pressed={!en}
                onClick={() => changeLang(false)}
              >
                ID
              </button>
              <button
                type="button"
                aria-pressed={en}
                onClick={() => changeLang(true)}
              >
                EN
              </button>
            </div>

            <a
              href={href(3)}
              className="ws-circle-btn ws-bell-btn"
              aria-label={
                isBuyer
                  ? en
                    ? `Incoming proposals (${attention})`
                    : `Penawaran masuk (${attention})`
                  : en
                    ? `Active proposals (${attention})`
                    : `Penawaran aktif (${attention})`
              }
              title={en ? "Proposals" : "Penawaran"}
            >
              <Bell aria-hidden="true" />
              {attention > 0 && <i className="ws-bell-dot" aria-hidden="true" />}
            </a>

            <div className="ws-profile-wrap" ref={profileMenuRef}>
              <button
                type="button"
                className="ws-circle-btn ws-avatar-btn"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                aria-label={
                  state?.me.name
                    ? `${state.me.name} (${en ? "Account menu" : "Menu akun"})`
                    : en
                      ? "Account menu"
                      : "Menu akun"
                }
                onClick={() => setProfileOpen((v) => !v)}
              >
                {state ? (
                  <span className="ws-avatar-initials">
                    {initialsFrom(state.me.name)}
                  </span>
                ) : (
                  <User aria-hidden="true" />
                )}
              </button>

              {profileOpen && (
                <div className="ws-popover" role="menu">
                  <div className="ws-popover-head">
                    <span className="avatar" aria-hidden="true">
                      {initialsFrom(state?.me.name)}
                    </span>
                    <div>
                      <strong>{state?.me.name ?? "Exportara"}</strong>
                      <small>
                        {isBuyer
                          ? en
                            ? "Buyer / Importer"
                            : "Pembeli / Importir"
                          : en
                            ? "UMKM / Exporter"
                            : "UMKM / Eksportir"}
                        {state?.demo ? (en ? " · Sample" : " · Simulasi") : ""}
                      </small>
                    </div>
                  </div>
                  <div className="ws-popover-links">
                    <a
                      role="menuitem"
                      href={isBuyer ? href(5) : href(1)}
                      onClick={() => setProfileOpen(false)}
                    >
                      <User aria-hidden="true" />
                      <span>
                        {isBuyer
                          ? en
                            ? "Account & brief"
                            : "Akun & brief"
                          : en
                            ? "Profile & readiness"
                            : "Profil & Kesiapan"}
                      </span>
                    </a>
                    {state?.demo && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          void demo(isBuyer ? "umkm" : "buyer");
                        }}
                      >
                        <ArrowLeftRight aria-hidden="true" />
                        <span>
                          {isBuyer
                            ? en
                              ? "Continue as UMKM"
                              : "Lanjut sebagai UMKM"
                            : en
                              ? "Continue as Buyer"
                              : "Lanjut sebagai Pembeli"}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      className="ws-logout-item"
                      disabled={busy || !state}
                      onClick={() => {
                        setProfileOpen(false);
                        void submit({ action: "logout" }, "/");
                      }}
                    >
                      <LogOut aria-hidden="true" />
                      <span>{en ? "Log out" : "Keluar"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <nav
        className="ws-side-dock"
        aria-label={en ? "Quick navigation" : "Navigasi cepat"}
      >
        {DOCK_INDICES.map((i) => {
          const item = items[i];
          const Icon = tabIcons[role][i];
          const title = en ? item.titleEn : item.titleId;
          return (
            <a
              key={item.id}
              href={href(i)}
              className="ws-dock-btn"
              aria-current={tab === item.id ? "page" : undefined}
              aria-label={title}
              title={title}
            >
              <Icon aria-hidden="true" />
            </a>
          );
        })}
        <ThemeToggle className="ws-dock-btn ws-dock-theme" />
      </nav>

      <main className="workspace">
        <div className="workspace-main">
          <header className="ws-head">
            <div className="ws-title-row">
              <div className="ws-title">
                <h1>{page}</h1>
                <p>{pageSubtitle}</p>
              </div>
              <div className="ws-head-badges">
                <span className="ws-role-pill">
                  <i aria-hidden="true" />
                  {isBuyer ? (en ? "Buyer" : "Pembeli") : "UMKM"}
                  {state?.demo && (
                    <small>{en ? "· Sample" : "· Simulasi"}</small>
                  )}
                </span>
              </div>
            </div>
          </header>

          <div className="ws-body">
            {error && (
              <p role="alert">
                {error}{" "}
                <button aria-label="Reload" onClick={() => location.reload()}>
                  <RefreshCw />
                </button>
              </p>
            )}
            {!state && !error && (
              <div className="panel" aria-busy="true">
                <div className="skeleton" aria-hidden="true">
                  <span style={{ width: "45%" }} />
                  <span style={{ width: "85%" }} />
                  <span style={{ width: "70%" }} />
                </div>
              </div>
            )}
            {state && (
              <>
                {state.referenceError && (
                  <p role="alert">
                    {en
                      ? "Check the reference CSV file."
                      : "Periksa format CSV profil referensi."}
                  </p>
                )}

                {index === 0 &&
                  (profile ? (
                    isBuyer ? (
                      <BuyerSummary
                        state={state}
                        href={href}
                        consult={consult}
                        busy={busy}
                        en={en}
                      />
                    ) : (
                      <UmkmSummary
                        state={state}
                        ready={ready!}
                        href={href}
                        consult={consult}
                        busy={busy}
                        en={en}
                      />
                    )
                  ) : (
                    setup
                  ))}

                {index === 1 && (
                  <Profile
                    busy={busy}
                    state={state}
                    sector={target}
                    save={(data) => submit(data, base)}
                    en={en}
                  />
                )}

                {index === 2 &&
                  (profile ? (
                    <Matches
                      state={state}
                      send={(data) => submit(data, href(3))}
                      consult={consult}
                      busy={busy}
                      error={error}
                      en={en}
                    />
                  ) : (
                    setup
                  ))}

                {(index === 3 || (index === 4 && isBuyer)) && (
                  <Offers
                    key={state.me.id}
                    state={state}
                    samples={index === 4}
                    reply={(data) => submit(data, href(3))}
                    busy={busy}
                    en={en}
                  />
                )}

                {index === 4 &&
                  !isBuyer &&
                  (profile ? (
                    <Documents p={profile} company={state.me.name} en={en} />
                  ) : (
                    setup
                  ))}

                {index === 5 &&
                  (isBuyer ? (
                    <div className="account-grid">
                      <section className="panel bento-banner">
                        <div className="bento-banner-head">
                          <div className="bento-banner-title">
                            <User aria-hidden="true" />
                            <h2>{state.me.name}</h2>
                          </div>
                          <span className="ws-role-pill">
                            <i aria-hidden="true" />
                            {en ? "Buyer / Importer" : "Pembeli / Importir"}
                          </span>
                        </div>
                        <div className="bento-metrics">
                          <div className="bento-metric">
                            <span>
                              {en ? "Destination market" : "Negara tujuan"}
                            </span>
                            <strong>
                              {profile?.country || (en ? "Not set" : "Belum diisi")}
                            </strong>
                            <small>
                              {state.demo
                                ? en
                                  ? "Sample simulation session"
                                  : "Sesi simulasi sampel"
                                : en
                                  ? "Registered buyer account"
                                  : "Akun pembeli terdaftar"}
                            </small>
                          </div>
                          <div className="bento-metric">
                            <span>
                              {en ? "Active brief sector" : "Sektor brief aktif"}
                            </span>
                            <strong>{buyerSectorName}</strong>
                            <small>
                              {profile
                                ? `${profile.product} · HS ${profile.hs}`
                                : en
                                  ? "No brief saved yet"
                                  : "Belum ada brief tersimpan"}
                            </small>
                          </div>
                          <div className="bento-metric">
                            <span>
                              {en ? "Target budget" : "Rentang anggaran"}
                            </span>
                            <strong>
                              {profile
                                ? `USD ${profile.price}–${profile.maxPrice}`
                                : "—"}
                            </strong>
                            <small>
                              {profile
                                ? `${en ? "per" : "per"} ${profile.unit} · ${profile.volume.toLocaleString(en ? "en-US" : "id-ID")} ${profile.unit}`
                                : en
                                  ? "Add a brief to start"
                                  : "Isi brief untuk memulai"}
                            </small>
                          </div>
                        </div>
                        <div className="cta-row" style={{ marginTop: 18 }}>
                          <a href={href(1)} className="btn">
                            {en ? "Update buyer brief" : "Perbarui brief pembeli"}{" "}
                            <ArrowRight />
                          </a>
                          <a href={href(2)} className="btn ghost">
                            {en ? "Browse suppliers" : "Lihat pemasok"}{" "}
                            <ArrowRight />
                          </a>
                        </div>
                      </section>
                    </div>
                  ) : (
                    <Markets state={state} en={en} />
                  ))}

                {index === 6 && <Consultations state={state} en={en} />}

                {!state.demo && index === (isBuyer ? 5 : 0) && (
                  <details className="panel danger-panel">
                    <summary>
                      <ShieldAlert aria-hidden="true" />
                      <span>{en ? "Delete account" : "Hapus akun"}</span>
                    </summary>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (
                          confirm(
                            en
                              ? "Permanently remove your account and all related proposals for both parties?"
                              : "Hapus permanen akun dan semua penawaran terkait dari kedua pihak?",
                          )
                        )
                          submit(
                            {
                              action: "erase",
                              password: new FormData(e.currentTarget).get(
                                "password",
                              ),
                            },
                            "/",
                          );
                      }}
                    >
                      <label className="field">
                        <span>
                          {en ? "Confirm password" : "Konfirmasi kata sandi"}
                        </span>
                        <input
                          required
                          name="password"
                          type="password"
                          autoComplete="current-password"
                        />
                      </label>
                      <button disabled={busy} className="btn dark">
                        {en ? "Delete permanently" : "Hapus permanen"}
                      </button>
                    </form>
                  </details>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      <LandingChatbot en={en} workspaceRole={role} workspaceTab={tab} />
    </div>
  );
}
