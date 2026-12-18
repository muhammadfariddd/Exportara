"use client";
import {
  ArrowRight,
  Armchair,
  Coffee,
  Droplet,
  Fish,
  Package,
  Shirt,
  Sparkles,
  Utensils,
} from "lucide-react";
import { matcher, readiness, weights } from "@exportara/matching";
import { State, english, questions, sectors } from "@/model";
import Ring from "./ui/Ring";

const sectorIcon = {
  food: Utensils,
  agriculture: Coffee,
  furniture: Armchair,
  textiles: Shirt,
  crafts: Sparkles,
  "personal-care": Droplet,
  seafood: Fish,
  other: Package,
};

function reason(q: string, en: boolean): string {
  const s = q.toLowerCase();
  if (s.includes("hs"))
    return en
      ? "Accurate HS codes improve buyer matching precision."
      : "Kode HS yang benar membuat pencocokan pembeli akurat.";
  if (s.includes("kapasitas"))
    return en
      ? "Buyers check your monthly capacity before negotiating."
      : "Pembeli melihat kapasitasmu sebelum menawar.";
  if (s.includes("harga") || s.includes("fob"))
    return en
      ? "FOB pricing is used in matching scores and every proposal."
      : "Harga FOB dipakai di skor dan setiap penawaran.";
  if (s.includes("pajak") || s.includes("usaha"))
    return en
      ? "Baseline legal documents for export transactions."
      : "Dokumen dasar untuk transaksi ekspor.";
  if (s.includes("kemasan"))
    return en
      ? "Export packaging directly affects freight costs."
      : "Kemasan ekspor menentukan biaya kirim.";
  if (s.includes("label"))
    return en
      ? "English labels are required for international buyers."
      : "Label berbahasa Inggris wajib untuk pembeli luar.";
  return en
    ? "Adds readiness points and increases buyer confidence."
    : "Menambah poin kesiapan dan kepercayaan pembeli.";
}

function Sparkline({
  points,
  light = false,
}: {
  points: number[];
  light?: boolean;
}) {
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = Math.max(max - min, 1);
  const coords = points.map((v, i) => {
    const x = (i / Math.max(points.length - 1, 1)) * 180;
    const y = 30 - ((v - min) / span) * 22;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg
      className={"kpi-spark" + (light ? " kpi-spark-light" : "")}
      viewBox="0 0 180 34"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords.join(" ")}
      />
    </svg>
  );
}

export default function UmkmSummary({
  state,
  ready,
  href,
  consult,
  busy,
  en = false,
}: {
  state: State;
  ready: ReturnType<typeof readiness>;
  href: (i: number) => string;
  consult: (id: string) => void;
  busy: boolean;
  en?: boolean;
}) {
  const p = state.me.profile!;
  const sectorIdx = sectors.findIndex((s) => s.id === p.sector);
  const sectorLabel =
    sectorIdx >= 0
      ? en
        ? english[sectorIdx]
        : sectors[sectorIdx].label_id
      : p.sector;
  const Icon = sectorIcon[p.sector as keyof typeof sectorIcon] ?? Package;
  const compare = matcher(
    state.members.filter((x) => x.profile).map((x) => x.profile!),
  );
  const allMatches = state.members
    .filter((x) => x.role !== state.me.role && x.profile)
    .map((account) => ({
      account,
      ...compare(p, account.profile!),
    }))
    .sort(
      (a, b) =>
        b.total - a.total || a.account.name.localeCompare(b.account.name),
    );
  const matches = allMatches.slice(0, 3);
  const topScore = allMatches[0] ? Math.round(allMatches[0].total) : 0;
  const waiting = state.offers.filter((o) =>
    ["Sent", "Reviewed", "Sample requested"].includes(o.status),
  );
  const allQuestions = questions(p.sector);
  const totalChecks = allQuestions.length;
  const doneChecks = totalChecks - ready.missing.length;
  const donePct = totalChecks ? Math.round((doneChecks / totalChecks) * 100) : 0;
  const remPct = 100 - donePct;
  const monthlyFobValue = p.price * p.volume;
  const locale = en ? "en-US" : "id-ID";

  const steps = [
    {
      n: "01",
      label: en ? "Complete profile & FOB" : "Lengkapi profil & FOB",
      href: href(1),
    },
    {
      n: "02",
      label: en ? "Find matched buyers" : "Temukan pembeli cocok",
      href: href(2),
    },
    {
      n: "03",
      label: en ? "Manage export proposals" : "Kelola penawaran ekspor",
      href: href(3),
    },
    {
      n: "04",
      label: en ? "Print export documents" : "Cetak dokumen ekspor",
      href: href(4),
    },
  ];

  return (
    <div className="summary">
      <section className="panel bento-banner" aria-labelledby="umkm-profile-banner">
        <div className="bento-banner-head">
          <div className="bento-banner-title">
            <Icon aria-hidden="true" />
            <h2 id="umkm-profile-banner">
              {en ? "Export profile & capacity" : "Profil & kapasitas ekspor"}
            </h2>
          </div>
          <a className="bento-banner-link" href={href(1)}>
            {en ? "Readiness & FOB" : "Kesiapan & FOB"}{" "}
            <span aria-hidden="true">→</span>
          </a>
        </div>
        <div className="bento-metrics">
          <div className="bento-metric">
            <span>{en ? "Flagship product" : "Produk unggulan"}</span>
            <strong>{p.product}</strong>
            <small>
              {sectorLabel} · HS {p.hs}
            </small>
          </div>
          <div className="bento-metric">
            <span>{en ? "Unit FOB price" : "Harga satuan FOB"}</span>
            <strong>USD {p.price.toFixed(2)}</strong>
            <small>
              per {p.unit} · FOB{" "}
              {p.port || (en ? "Port not set" : "Pelabuhan belum diisi")}
            </small>
          </div>
          <div className="bento-metric">
            <span>{en ? "Monthly capacity" : "Kapasitas bulanan"}</span>
            <strong>
              {p.volume.toLocaleString(locale)} {p.unit}
            </strong>
            <small>
              Est. USD{" "}
              {monthlyFobValue.toLocaleString(locale, {
                maximumFractionDigits: 0,
              })}
              {en ? "/mo" : "/bln"}
            </small>
          </div>
        </div>
      </section>

      <section
        className="kpi-grid"
        aria-label={en ? "Export readiness metrics" : "Metrik kesiapan ekspor"}
      >
        <article className="kpi-card kpi-dark">
          <span className="kpi-label">
            {en ? "Export readiness" : "Kesiapan ekspor"}
          </span>
          <strong className="kpi-value">{ready.total}%</strong>
          <div className="kpi-meta">
            <span className="kpi-pill kpi-pill-sage">
              {doneChecks}/{totalChecks} {en ? "checks" : "syarat"}
            </span>
            <small>
              {ready.total >= 80
                ? en
                  ? "Ready to offer"
                  : "Siap menawar"
                : en
                  ? "Needs attention"
                  : "Perlu dilengkapi"}
            </small>
          </div>
          <Sparkline
            light
            points={[32, 46, 54, 68, 74, Math.max(ready.total, 40)]}
          />
        </article>

        <article className="kpi-card">
          <span className="kpi-label">
            {en ? "Matched buyers" : "Pembeli cocok"}
          </span>
          <strong className="kpi-value">{allMatches.length}</strong>
          <div className="kpi-meta">
            <span className="kpi-pill">Top {topScore}/100</span>
            <small>{en ? "matching score" : "skor pencocokan"}</small>
          </div>
          <Sparkline
            points={
              allMatches.length >= 3
                ? allMatches.slice(0, 6).reverse().map((m) => m.total)
                : [24, 42, 48, 63, 72]
            }
          />
        </article>

        <article className="kpi-card">
          <span className="kpi-label">
            {en ? "Proposals sent" : "Penawaran terkirim"}
          </span>
          <strong className="kpi-value">{state.offers.length}</strong>
          <div className="kpi-meta">
            <span className="kpi-pill">
              {waiting.length} {en ? "active" : "aktif"}
            </span>
            <small>{en ? "in progress" : "dalam proses"}</small>
          </div>
          <Sparkline
            points={[10, 14, 14, 24, 28, 18 + state.offers.length * 10]}
          />
        </article>

        <article className="kpi-card">
          <span className="kpi-label">
            {en ? "Remaining items" : "Perlu dilengkapi"}
          </span>
          <strong className="kpi-value">{ready.missing.length}</strong>
          <div className="kpi-meta">
            <span className="kpi-pill kpi-pill-amber">
              {en ? "Checklist" : "Daftar periksa"}
            </span>
            <small>{en ? "steps left" : "langkah tersisa"}</small>
          </div>
          <Sparkline
            points={[6, 5, 4, 3, Math.max(ready.missing.length, 1)]}
          />
        </article>
      </section>

      <section className="panel ready-hero">
        <div className="ready-ring">
          <Ring
            value={ready.total}
            size={168}
            stroke={12}
            caption={en ? "export ready" : "siap ekspor"}
            ariaLabel={
              en
                ? `Export readiness ${ready.total} percent`
                : `Kesiapan ekspor ${ready.total} persen`
            }
          />
        </div>
        <div className="ready-copy">
          <p className="eyebrow">{en ? "Next steps" : "Langkah berikutnya"}</p>
          <h2>
            {ready.total >= 80
              ? en
                ? "Almost ready to sell internationally."
                : "Hampir siap menjual ke luar negeri."
              : ready.missing.length === 1
                ? en
                  ? "One step left to export readiness."
                  : "Satu langkah lagi menuju siap ekspor."
                : en
                  ? `${ready.missing.length} steps left to export readiness.`
                  : `${ready.missing.length} langkah lagi menuju siap ekspor.`}
          </h2>
          <p>
            {en
              ? `Score calculated from your profile checklist: ${
                  ready.missing.length
                    ? `${ready.missing.length} items remaining.`
                    : "all steps completed."
                }`
              : `Skor dihitung dari daftar kesiapan profilmu: ${
                  ready.missing.length
                    ? `${ready.missing.length} langkah belum selesai.`
                    : "semua langkah sudah selesai."
                }`}
          </p>
          <ol className="next-steps">
            {ready.missing.slice(0, 3).map((q, i) => (
              <li key={q}>
                <span className="step-num" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <strong>{q}</strong>
                  <small>{reason(q, en)}</small>
                </div>
              </li>
            ))}
            {!ready.missing.length && (
              <li>
                <span className="step-num done" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <strong>
                    {en ? "All steps completed" : "Semua langkah selesai"}
                  </strong>
                  <small>
                    {en
                      ? "Review your profile and send your first export offer."
                      : "Tinjau profil lalu kirim penawaran pertamamu."}
                  </small>
                </div>
              </li>
            )}
          </ol>
          <div className="cta-row">
            <a className="btn" href={href(1)}>
              {en ? "Complete profile" : "Lengkapi profil"} <ArrowRight />
            </a>
            <a className="text-link" href="/panduan">
              {en ? "Read export guide" : "Baca panduan"}{" "}
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>

      <div className="summary-lower">
        <div className="summary-stack">
          <section
            className="panel inspection-card"
            aria-labelledby="check-ratio-title"
          >
            <h3 id="check-ratio-title">
              {en ? "Readiness check summary" : "Hasil pemeriksaan kesiapan"}
            </h3>
            <div className="ratio-head">
              <div>
                <b>{donePct}%</b>{" "}
                <span>{en ? "Completed" : "Terpenuhi"}</span>
              </div>
              <div>
                <b>{remPct}%</b>{" "}
                <span>{en ? "Remaining" : "Penyesuaian"}</span>
              </div>
            </div>
            <div className="ratio-track" aria-hidden="true">
              <i style={{ width: `${donePct}%` }} />
            </div>
            <ul className="ratio-list">
              <li>
                <span>
                  <i className="dot dot-dark" aria-hidden="true" />{" "}
                  {en ? "Completed items" : "Syarat terpenuhi"}
                </span>
                <b>
                  {doneChecks} {en ? "items" : "poin"}
                </b>
              </li>
              <li>
                <span>
                  <i className="dot dot-muted" aria-hidden="true" />{" "}
                  {en ? "Remaining items" : "Perlu dilengkapi"}
                </span>
                <b>
                  {ready.missing.length} {en ? "items" : "poin"}
                </b>
              </li>
            </ul>
          </section>

          <section className="panel quick-actions" aria-labelledby="quick-title">
            <h3 id="quick-title">{en ? "Quick actions" : "Aksi cepat"}</h3>
            <ol>
              {steps.map((s) => (
                <li key={s.n}>
                  <a href={s.href}>
                    <span className="qa-num" aria-hidden="true">
                      {s.n}
                    </span>
                    <span>{s.label}</span>
                    <ArrowRight aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="summary-stack">
          <section
            className="panel matches-preview"
            aria-labelledby="match-title"
          >
            <div className="panel-head">
              <h3 id="match-title">
                {en ? "Top matched buyers" : "Pembeli paling cocok"}
              </h3>
              <a className="text-link" href={href(2)}>
                {en ? "View all" : "Lihat semua"}{" "}
                <span aria-hidden="true">→</span>
              </a>
            </div>
            {!matches.length && (
              <div className="mini-empty">
                <p>
                  {en
                    ? "No registered buyers yet."
                    : "Belum ada pembeli terdaftar."}
                </p>
              </div>
            )}
            <ol>
              {matches.map(({ account, total, points }) => (
                <li key={account.id}>
                  <div className="match-row">
                    <span className="avatar" aria-hidden="true">
                      {account.name
                        .split(/\s+/)
                        .map((w) => w[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()}
                    </span>
                    <div className="match-id">
                      <strong>{account.name}</strong>
                      <small>
                        {account.profile!.country} · {account.profile!.product}
                      </small>
                    </div>
                    <Ring
                      value={Math.round(total)}
                      size={42}
                      stroke={4}
                      ariaLabel={
                        en
                          ? `Match score ${Math.round(total)}`
                          : `Skor kecocokan ${Math.round(total)}`
                      }
                    />
                  </div>
                  <div className="match-bars">
                    {points.map((x, i) => (
                      <span key={i}>
                        <i
                          style={{ width: `${(x / weights[i]) * 100}%` }}
                          aria-hidden="true"
                        />
                      </span>
                    ))}
                  </div>
                  <div className="between">
                    <span className="chip">HS {account.profile!.hs}</span>
                    <button
                      type="button"
                      className="text-link"
                      disabled={busy}
                      onClick={() => consult(account.id)}
                    >
                      {en ? "Consult" : "Konsultasi"}{" "}
                      <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section
            className="panel attention"
            aria-labelledby="attention-title"
          >
            <div className="panel-head">
              <h3 id="attention-title">
                {en ? "Needs attention" : "Perlu perhatian"}
              </h3>
              <span className="chip">
                {ready.missing.length + (waiting.length ? 1 : 0)}
              </span>
            </div>
            {ready.missing.length > 0 && (
              <ul>
                {ready.missing.slice(0, 2).map((q) => (
                  <li key={q}>
                    <span>{q}</span>
                    <a href={href(1)}>{en ? "Complete" : "Lengkapi"}</a>
                  </li>
                ))}
              </ul>
            )}
            {waiting.length ? (
              <a className="attention-link" href={href(3)}>
                {en
                  ? `${waiting.length} proposals in progress`
                  : `${waiting.length} penawaran sedang berjalan`}{" "}
                <span aria-hidden="true">→</span>
              </a>
            ) : (
              <div className="mini-empty">
                <p>
                  {en
                    ? "No proposals sent yet."
                    : "Belum ada penawaran terkirim."}
                </p>
                <a className="btn" href={href(2)}>
                  {en ? "Find buyers" : "Temukan pembeli"} <ArrowRight />
                </a>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
