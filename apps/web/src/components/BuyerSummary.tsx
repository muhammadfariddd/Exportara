"use client";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Inbox,
  MessagesSquare,
  Package,
  Store,
} from "lucide-react";
import { matcher, weights } from "@exportara/matching";
import { State, sectors, english } from "@/model";
import Ring from "./ui/Ring";
import { ProportionBar, ScoreCurve } from "./ui/KpiVisuals";

function sectorLabel(id: string, en: boolean) {
  const idx = sectors.findIndex((s) => s.id === id);
  if (idx === -1) return id;
  return en ? english[idx] : sectors[idx].label_id;
}

const statusIdMap: Record<string, string> = {
  Sent: "Terkirim",
  Reviewed: "Ditinjau",
  "Sample requested": "Sampel diminta",
  "Revision requested": "Revisi diminta",
  Declined: "Ditolak",
};

export default function BuyerSummary({
  state,
  href,
  consult,
  busy,
  en = true,
}: {
  state: State;
  href: (i: number) => string;
  consult: (id: string) => void;
  busy: boolean;
  en?: boolean;
}) {
  const p = state.me.profile!;
  const locale = en ? "en-US" : "id-ID";
  const compare = matcher(
    state.members.filter((x) => x.profile).map((x) => x.profile!),
  );
  const suppliers = state.members
    .filter((x) => x.role !== state.me.role && x.profile)
    .map((account) => ({
      account,
      ...compare(account.profile!, p),
    }))
    .sort(
      (a, b) =>
        b.total - a.total || a.account.name.localeCompare(b.account.name),
    );

  const topSuppliers = suppliers.slice(0, 3);
  const topScore = suppliers[0] ? Math.round(suppliers[0].total) : 0;
  const strongMatches = suppliers.filter((s) => s.total >= 60).length;
  const awaiting = state.offers.filter((o) => o.status === "Sent");
  const samples = state.offers.filter((o) => o.status === "Sample requested");
  const processed = state.offers.filter((o) => o.status !== "Sent");
  const totalOffers = state.offers.length;
  const processedPct = totalOffers
    ? Math.round((processed.length / totalOffers) * 100)
    : 0;
  const pendingPct = totalOffers ? 100 - processedPct : 0;

  const actions = [
    {
      n: "01",
      label: en ? "Update sourcing brief" : "Perbarui brief pengadaan",
      href: href(1),
      Icon: ClipboardList,
    },
    {
      n: "02",
      label: en ? "Browse & compare suppliers" : "Jelajahi & bandingkan pemasok",
      href: href(2),
      Icon: Store,
    },
    {
      n: "03",
      label: en ? "Review incoming proposals" : "Tinjau penawaran masuk",
      href: href(3),
      Icon: Inbox,
    },
    {
      n: "04",
      label: en ? "Open supplier consultations" : "Buka konsultasi pemasok",
      href: href(6),
      Icon: MessagesSquare,
    },
  ];

  return (
    <div className="summary">
      <section className="panel bento-banner" aria-labelledby="buyer-brief-banner">
        <div className="bento-banner-head">
          <div className="bento-banner-title">
            <ClipboardList aria-hidden="true" />
            <h2 id="buyer-brief-banner">
              {en ? "Active sourcing brief" : "Brief pengadaan aktif"}
            </h2>
          </div>
          <a className="bento-banner-link" href={href(1)}>
            <span>{en ? "Edit brief" : "Ubah brief"}</span>
            <ArrowRight aria-hidden="true" />
          </a>
        </div>
        <div className="bento-metrics">
          <div className="bento-metric">
            <span>{en ? "Target product & HS" : "Produk target & HS"}</span>
            <strong>{p.product}</strong>
            <small>
              HS {p.hs} · {sectorLabel(p.sector, en)}
            </small>
          </div>
          <div className="bento-metric">
            <span>{en ? "Target FOB range" : "Rentang harga FOB"}</span>
            <strong>
              USD {p.price}–{p.maxPrice}
            </strong>
            <small>per {p.unit} · FOB Indonesia</small>
          </div>
          <div className="bento-metric">
            <span>{en ? "Volume & destination" : "Volume & tujuan"}</span>
            <strong>
              {p.volume.toLocaleString(locale)} {p.unit}
            </strong>
            <small>
              {en ? "Ship to" : "Kirim ke"}{" "}
              {p.country || (en ? "International" : "Internasional")}
            </small>
          </div>
        </div>
      </section>

      <section
        className="kpi-grid"
        aria-label={en ? "Sourcing metrics" : "Metrik pengadaan"}
      >
        <article className="kpi-card kpi-dark">
          <span className="kpi-label">
            {en ? "Matched suppliers" : "Pemasok cocok"}
          </span>
          <strong className="kpi-value">{suppliers.length}</strong>
          <div className="kpi-meta">
            <span className="kpi-pill kpi-pill-sage">Top {topScore}/100</span>
            <small>{en ? "ranked by brief fit" : "distribusi skor cocok"}</small>
          </div>
          <ScoreCurve
            id="buyer-suppliers"
            light
            values={suppliers
              .slice(0, 8)
              .map((s) => s.total)
              .reverse()}
          />
        </article>

        <article className="kpi-card">
          <span className="kpi-label">
            {en ? "Strong matches" : "Kecocokan tinggi"}
          </span>
          <strong className="kpi-value">{strongMatches}</strong>
          <div className="kpi-meta">
            <span className="kpi-pill">
              {en ? "Score ≥ 60" : "Skor ≥ 60"}
            </span>
            <small>
              {en ? "HS & capacity aligned" : "HS & kapasitas selaras"}
            </small>
          </div>
          <ProportionBar
            total={suppliers.length}
            parts={[
              { value: strongMatches, tone: "sage" },
              {
                value: Math.max(suppliers.length - strongMatches, 0),
                tone: "muted",
              },
            ]}
          />
        </article>

        <article className="kpi-card">
          <span className="kpi-label">
            {en ? "Incoming proposals" : "Penawaran masuk"}
          </span>
          <strong className="kpi-value">{totalOffers}</strong>
          <div className="kpi-meta">
            <span className="kpi-pill">
              {awaiting.length} {en ? "awaiting" : "menunggu"}
            </span>
            <small>
              {processed.length} {en ? "reviewed" : "ditinjau"}
            </small>
          </div>
          <ProportionBar
            total={totalOffers}
            parts={[
              { value: processed.length, tone: "navy" },
              { value: awaiting.length, tone: "amber" },
            ]}
          />
        </article>

        <article className="kpi-card">
          <span className="kpi-label">
            {en ? "Samples requested" : "Permintaan sampel"}
          </span>
          <strong className="kpi-value">{samples.length}</strong>
          <div className="kpi-meta">
            <span className="kpi-pill kpi-pill-amber">
              {en ? "Evaluation" : "Evaluasi"}
            </span>
            <small>
              {en ? "active sample requests" : "evaluasi sampel aktif"}
            </small>
          </div>
          <ProportionBar
            total={totalOffers}
            parts={[
              { value: samples.length, tone: "amber" },
              {
                value: Math.max(totalOffers - samples.length, 0),
                tone: "muted",
              },
            ]}
          />
        </article>
      </section>

      <section
        className="panel matches-preview"
        aria-labelledby="buyer-top-suppliers"
      >
        <div className="panel-head">
          <h3 id="buyer-top-suppliers">
            {en ? "Top matched suppliers" : "Pemasok paling cocok"}
          </h3>
          <a className="text-link" href={href(2)}>
            <span>{en ? "View catalog" : "Lihat katalog"}</span>
            <ArrowRight aria-hidden="true" />
          </a>
        </div>
        {!topSuppliers.length ? (
          <div className="mini-empty">
            <p>
              {en
                ? "No suppliers have listed a matching product yet."
                : "Belum ada pemasok yang mencantumkan produk cocok."}
            </p>
          </div>
        ) : (
          <ol>
            {topSuppliers.map(({ account, total, points }) => (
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
                      {account.profile!.product} · USD {account.profile!.price}/
                      {account.profile!.unit}
                    </small>
                  </div>
                  <Ring
                    value={Math.round(total)}
                    size={44}
                    stroke={4}
                    suffix=""
                    ariaLabel={
                      en
                        ? `Match score ${Math.round(total)} of 100`
                        : `Skor kecocokan ${Math.round(total)} dari 100`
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
                  <span className="chip">
                    {!account.source
                      ? state.demo
                        ? en
                          ? "Demo account"
                          : "Akun demo"
                        : en
                          ? "Verified"
                          : "Terverifikasi"
                      : account.source === "simulasi"
                        ? en
                          ? "Simulation"
                          : "Simulasi"
                        : en
                          ? "Reference"
                          : "Referensi"}{" "}
                    · HS {account.profile!.hs}
                  </span>
                  <button
                    type="button"
                    className="text-link"
                    disabled={busy}
                    onClick={() => consult(account.id)}
                  >
                    <span>{en ? "Consult" : "Konsultasi"}</span>
                    <ArrowRight aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="summary-stack">
        <section
          className="panel inspection-card"
          aria-labelledby="proposal-health"
        >
          <h3 id="proposal-health">
            {en ? "Proposal review status" : "Status tinjauan penawaran"}
          </h3>
          <div className="ratio-head">
            <div>
              <b>{processedPct}%</b>{" "}
              <span>{en ? "Reviewed" : "Ditinjau"}</span>
            </div>
            <div>
              <b>{pendingPct}%</b>{" "}
              <span>{en ? "Awaiting" : "Menunggu"}</span>
            </div>
          </div>
          <div className="ratio-track" aria-hidden="true">
            <i style={{ width: `${processedPct}%` }} />
          </div>
          <ul className="ratio-list">
            <li>
              <span>
                <i className="dot dot-dark" aria-hidden="true" />{" "}
                {en ? "Reviewed / decided" : "Sudah ditinjau"}
              </span>
              <b>
                {processed.length} {en ? "proposals" : "penawaran"}
              </b>
            </li>
            <li>
              <span>
                <i className="dot dot-muted" aria-hidden="true" />{" "}
                {en ? "Awaiting response" : "Menunggu balasan"}
              </span>
              <b>
                {awaiting.length} {en ? "proposals" : "penawaran"}
              </b>
            </li>
            <li>
              <span>
                <i className="dot dot-amber" aria-hidden="true" />{" "}
                {en ? "Samples requested" : "Sampel diminta"}
              </span>
              <b>
                {samples.length} {en ? "samples" : "sampel"}
              </b>
            </li>
          </ul>
        </section>

        <section
          className="panel quick-actions"
          aria-labelledby="buyer-quick-actions"
        >
          <h3 id="buyer-quick-actions">
            {en ? "Quick workflow" : "Alur cepat"}
          </h3>
          <ol>
            {actions.map((s) => (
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

      {state.offers.length > 0 && (
        <section
          className="panel summary-full"
          aria-labelledby="buyer-recent-offers"
        >
          <div className="panel-head">
            <h3 id="buyer-recent-offers">
              {en ? "Recent incoming proposals" : "Penawaran masuk terbaru"}
            </h3>
            <a className="text-link" href={href(3)}>
              <span>
                {en ? "Manage all" : "Kelola semua"} ({state.offers.length})
              </span>
              <ArrowRight aria-hidden="true" />
            </a>
          </div>
          <div className="mini-offers-grid">
            {state.offers.slice(0, 3).map((o) => (
              <a key={o.id} href={href(3)} className="mini-offer-card">
                <div className="between">
                  <strong>{o.fromName}</strong>
                  <span className="chip">
                    {o.status === "Sample requested" ? (
                      <Package width={12} height={12} aria-hidden="true" />
                    ) : (
                      <CheckCircle2 width={12} height={12} aria-hidden="true" />
                    )}
                    {en ? o.status : statusIdMap[o.status] ?? o.status}
                  </span>
                </div>
                <p>
                  {o.snapshot.product} · {o.quantity} {o.snapshot.unit}
                </p>
                <b>
                  USD{" "}
                  {(o.snapshot.price * o.quantity).toLocaleString(locale, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </b>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
