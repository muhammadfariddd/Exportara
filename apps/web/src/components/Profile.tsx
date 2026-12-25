"use client";
import { useState, type FormEvent } from "react";
import { fob, readiness } from "@exportara/matching";
import {
  Listing,
  State,
  questionText,
  questions,
  sectors,
  english,
  empty,
} from "@/model";
import { ArrowRight, Check } from "lucide-react";
import Ring from "./ui/Ring";

const CERT_SUGGESTIONS = [
  "ISO 9001",
  "HACCP",
  "HALAL",
  "ORGANIC",
  "GAP",
  "PHYTOSANITARY",
];
const STEP_LABELS_ID = ["Produk", "Kapasitas & harga", "Dokumen", "Publikasi"];
const STEP_LABELS_EN = ["Product", "Capacity & price", "Documents", "Publish"];
const FOB_LABELS_ID = ["HPP", "Kemasan", "Pengiriman", "Margin"];
const FOB_LABELS_EN = ["COGS", "Packaging", "Freight", "Margin"];
const FOB_COLORS = ["var(--fob-1)", "var(--fob-2)", "var(--fob-3)", "var(--fob-4)"];

// Split the existing readiness questions into four near-equal steps so the
// stepper never introduces a second source of truth.
function groupQuestions(list: string[], en: boolean) {
  const labels = en ? STEP_LABELS_EN : STEP_LABELS_ID;
  const base = Math.floor(list.length / labels.length);
  const extra = list.length % labels.length;
  let start = 0;
  return labels.map((label, i) => {
    const size = base + (i < extra ? 1 : 0);
    const items = list.slice(start, start + size);
    start += size;
    return { label, items };
  });
}

function FobDonut({
  slices,
  total,
  en,
}: {
  slices: number[];
  total: number;
  en: boolean;
}) {
  const fobLabels = en ? FOB_LABELS_EN : FOB_LABELS_ID;
  return (
    <div className="fob-donut">
      <svg
        width="120"
        height="120"
        viewBox="0 0 100 100"
        role="img"
        aria-label={en ? "Estimated FOB breakdown" : "Komposisi estimasi FOB"}
      >
        <circle
          cx="50"
          cy="50"
          r="37"
          strokeWidth="16"
          fill="none"
          stroke="var(--blue-light)"
        />
        {total > 0 &&
          slices.map((n, i) => (
            <circle
              key={i}
              cx="50"
              cy="50"
              r="37"
              strokeWidth="16"
              fill="none"
              pathLength="100"
              stroke={FOB_COLORS[i]}
              strokeDasharray={`${(100 * n) / total} 100`}
              strokeDashoffset={
                (-100 * slices.slice(0, i).reduce((sum, x) => sum + x, 0)) /
                total
              }
              transform="rotate(-90 50 50)"
            />
          ))}
      </svg>
      <ul>
        {fobLabels.map((label, i) => (
          <li key={label}>
            <i style={{ background: FOB_COLORS[i] }} aria-hidden="true" />
            <span>{label}</span>
            <b>{total > 0 ? ((100 * slices[i]) / total).toFixed(1) + "%" : "–"}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Profile({
  state,
  sector,
  save,
  onRestoreSaved,
  busy,
  en = false,
}: {
  state: State;
  sector?: string;
  save: (data: object) => void;
  onRestoreSaved?: () => void;
  busy: boolean;
  en?: boolean;
}) {
  const buyer = state.me.role === "buyer";
  const old = state.me.profile;
  const replacingSector = Boolean(old && sector && old.sector !== sector);
  const [draft, set] = useState(
    old && (!sector || old.sector === sector) ? old : empty(sector),
  );
  const [numeric, setNumeric] = useState({
    price: String(draft.price || ""),
    maxPrice: String(draft.maxPrice || ""),
    volume: String(draft.volume || ""),
  });
  const [version] = useState(state.me.updated);
  const [costs, setCosts] = useState(["", "0", "0", "1", "0", ""]);
  const [calcOpen, setCalcOpen] = useState(false);

  function restoreSavedProfile() {
    if (!old) return;
    set(old);
    setNumeric({
      price: String(old.price || ""),
      maxPrice: String(old.maxPrice || ""),
      volume: String(old.volume || ""),
    });
    onRestoreSaved?.();
  }

  function amount(key: keyof typeof numeric, value: string) {
    setNumeric({ ...numeric, [key]: value });
    field(key, Number(value));
  }
  const field = (key: keyof Listing, value: string | number | string[]) =>
    set({ ...draft, [key]: value });

  const list = questions(draft.sector);
  const ready = readiness(list, draft.checks);
  const groups = groupQuestions(list, en);
  const activeStep = groups.findIndex((g) =>
    g.items.some((q) => !draft.checks.includes(q)),
  );

  const [a, b, c, d, e, f] = costs.map(Number);
  const rawTotal = (a + b + c / d) / (1 - e / 100);
  const total = Number.isFinite(rawTotal) && rawTotal > 0 ? rawTotal : 0;
  const slices = [
    a || 0,
    b || 0,
    Number.isFinite(c / d) ? c / d : 0,
    (total * (e || 0)) / 100,
  ];
  const result = costs.includes("") ? null : fob(a, b, c, d, e, f);

  const certList = draft.certifications
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  const ownsCert = (cert: string) =>
    certList.some((x) => x.toUpperCase() === cert.toUpperCase());
  function toggleCert(cert: string) {
    const next = ownsCert(cert)
      ? certList.filter((x) => x.toUpperCase() !== cert.toUpperCase())
      : [...certList, cert];
    field("certifications", next.join(", "));
  }

  const number = (
    key: "volume" | "price" | "maxPrice",
    label: string,
    hint?: string,
  ) => (
    <label className="field" htmlFor={"f-" + key}>
      <span>{label}</span>
      <input
        id={"f-" + key}
        type="number"
        step={key === "volume" ? 1 : "0.01"}
        min={key === "volume" ? 1 : 0.01}
        max={1e8}
        required
        value={numeric[key]}
        onChange={(ev) => amount(key, ev.target.value)}
      />
      {hint && <small className="hint">{hint}</small>}
    </label>
  );

  const sectorField = (
    <label className="field" htmlFor="f-sector">
      <span>{en ? "Sector" : "Sektor"}</span>
      <select
        id="f-sector"
        value={draft.sector}
        onChange={(ev) =>
          set({ ...draft, sector: ev.target.value, checks: [] })
        }
      >
        {sectors.map((s, i) => (
          <option key={s.id} value={s.id}>
            {en ? english[i] : s.name_id}
          </option>
        ))}
      </select>
    </label>
  );
  const productField = (
    <label className="field" htmlFor="f-product">
      <span>
        {buyer
          ? en
            ? "Product"
            : "Produk yang dicari"
          : en
            ? "Product (in English)"
            : "Produk (bahasa Inggris)"}
      </span>
      <input
        id="f-product"
        required
        maxLength={120}
        value={draft.product}
        onChange={(ev) => field("product", ev.target.value)}
      />
      {!buyer && (
        <small className="hint">
          {en ? "Write in English for global buyers." : "Tulis dalam bahasa Inggris."}
        </small>
      )}
    </label>
  );
  const hsField = (
    <label className="field" htmlFor="f-hs">
      <span>{en ? "HS code (6 digits)" : "Kode HS (6 digit)"}</span>
      <input
        id="f-hs"
        required
        pattern="[0-9]{6}"
        inputMode="numeric"
        maxLength={6}
        value={draft.hs}
        onChange={(ev) => field("hs", ev.target.value)}
      />
      <small className="hint">
        {en ? "6 digits, e.g. 090111." : "6 digit, contoh 090111."}
      </small>
    </label>
  );
  const destinationField = (
    <label className="field" htmlFor={buyer ? "f-country" : "f-port"}>
      <span>
        {buyer
          ? en
            ? "Destination country"
            : "Negara tujuan"
          : en
            ? "Loading port"
            : "Pelabuhan muat"}
      </span>
      <input
        id={buyer ? "f-country" : "f-port"}
        required
        maxLength={120}
        value={buyer ? draft.country : draft.port}
        onChange={(ev) =>
          field(buyer ? "country" : "port", ev.target.value)
        }
      />
      {!buyer && (
        <small className="hint">
          {en ? "Example: Tanjung Emas." : "Contoh Tanjung Emas."}
        </small>
      )}
    </label>
  );
  const unitField = (
    <label className="field" htmlFor="f-unit">
      <span>{en ? "Unit" : "Satuan"}</span>
      <select
        id="f-unit"
        value={draft.unit}
        onChange={(ev) => field("unit", ev.target.value)}
      >
        {["kg", "pcs", "m", "L"].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
  const descriptionField = (
    <label className="field" htmlFor="f-description">
      <span>
        {buyer
          ? en
            ? "Product requirements"
            : "Spesifikasi kebutuhan produk"
          : en
            ? "Product description (in English)"
            : "Deskripsi produk (bahasa Inggris)"}
      </span>
      <textarea
        id="f-description"
        required
        maxLength={1200}
        value={draft.description}
        onChange={(ev) => field("description", ev.target.value)}
      />
      <small className="hint">
        {en
          ? "Quality, packaging, origin, and key details buyers look for."
          : "Mutu, kemasan, asal bahan dan informasi yang dicari pembeli."}
      </small>
    </label>
  );
  const checksField = (
    <fieldset className="readiness-checks">
      <legend>
        {en ? "Readiness checklist" : "Daftar kesiapan"} · {ready.total}%
      </legend>
      <p>
        {en
          ? "Check off completed steps. Every item carries equal weight. Adjust requirements to match your product and destination."
          : "Centang langkah yang sudah selesai. Setiap langkah berbobot sama. Sesuaikan persyaratan dengan produk dan negara tujuan."}
      </p>
      {groups.map((g, gi) => (
        <div className="check-group" id={`step-${gi}`} key={g.label}>
          <h3>
            <span className="step-num" aria-hidden="true">
              {gi + 1}
            </span>
            {g.label}
            <small>
              {g.items.filter((q) => draft.checks.includes(q)).length}/
              {g.items.length}
            </small>
          </h3>
          {g.items.length ? (
            g.items.map((q) => (
              <label className="check" key={q}>
                <input
                  type="checkbox"
                  checked={draft.checks.includes(q)}
                  onChange={(ev) =>
                    field(
                      "checks",
                      ev.target.checked
                        ? [...draft.checks, q]
                        : draft.checks.filter((s) => s !== q),
                    )
                  }
                />
                <span>{questionText(q, en)}</span>
              </label>
            ))
          ) : (
            <p className="hint">
              {en
                ? "No steps in this group."
                : "Tidak ada langkah di kelompok ini."}
            </p>
          )}
        </div>
      ))}
    </fieldset>
  );

  const onSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    if (
      old &&
      old.sector !== draft.sector &&
      !confirm(
        buyer
          ? en
            ? "Replace your existing brief?"
            : "Ganti brief pengadaan sebelumnya?"
          : en
            ? "Replace your existing product profile?"
            : "Ganti profil produk sebelumnya?",
      )
    )
      return;
    save({
      action: "profile",
      version,
      profile: buyer
        ? draft
        : { ...draft, maxPrice: draft.price, country: "Indonesia" },
    });
  };

  if (buyer) {
    const sectorIdx = sectors.findIndex((s) => s.id === draft.sector);
    const sectorTitle =
      sectorIdx >= 0
        ? en
          ? english[sectorIdx]
          : sectors[sectorIdx].label_id
        : draft.sector;
    const minNum = Number(numeric.price) || 0;
    const maxNum = Number(numeric.maxPrice) || 0;
    const rangeInvalid = minNum > 0 && maxNum > 0 && maxNum < minNum;
    const locale = en ? "en-US" : "id-ID";

    return (
      <form className="profile-form" onSubmit={onSubmit}>
        <section
          className="panel form-head"
          aria-label={en ? "Sourcing brief summary" : "Ringkasan brief pengadaan"}
        >
          <div className="form-head-copy">
            <strong>
              {draft.product
                ? draft.product
                : en
                  ? "New sourcing brief"
                  : "Brief pengadaan baru"}
            </strong>
            <span>
              {sectorTitle}
              {draft.hs ? ` · HS ${draft.hs}` : ""}
              {draft.country ? ` · ${draft.country}` : ""}
            </span>
          </div>
          <div className="ws-head-badges" style={{ marginLeft: "auto" }}>
            <span className="chip">
              {minNum > 0 && maxNum >= minNum
                ? `FOB USD ${minNum}-${maxNum}/${draft.unit}`
                : en
                  ? "Set target FOB range"
                  : "Isi rentang FOB target"}
            </span>
            <span className="chip">
              {Number(numeric.volume) > 0
                ? `MOQ ${Number(numeric.volume).toLocaleString(locale)} ${draft.unit}`
                : en
                  ? "Set MOQ"
                  : "Isi MOQ"}
            </span>
          </div>
        </section>

        <div className="form-layout">
          <div className="form-main">
            <section
              className="panel form-section"
              aria-labelledby="buyer-sec-1"
            >
              <header>
                <span className="section-chip">1 / 2</span>
                <h2 id="buyer-sec-1">
                  {en
                    ? "Target product & destination"
                    : "Produk target & negara tujuan"}
                </h2>
                <p>
                  {en
                    ? "Your company name and sourcing brief are visible to Indonesian suppliers on Exportara."
                    : "Nama perusahaan dan brief pengadaan Anda ditampilkan kepada pemasok Indonesia di Exportara."}
                </p>
              </header>
              <div className="formgrid">
                {sectorField}
                {productField}
                {hsField}
                {destinationField}
              </div>
              <div style={{ marginTop: 16 }}>{descriptionField}</div>
            </section>

            <section
              className="panel form-section"
              aria-labelledby="buyer-sec-2"
            >
              <header>
                <span className="section-chip">2 / 2</span>
                <h2 id="buyer-sec-2">
                  {en
                    ? "Order volume, FOB budget & certificates"
                    : "Volume pesanan, anggaran FOB & sertifikasi"}
                </h2>
                <p>
                  {en
                    ? "Used directly to rank suppliers across capacity (20 pts), certifications (20 pts), and FOB price (10 pts)."
                    : "Dipakai langsung untuk memeringkat pemasok pada aspek kapasitas (20 poin), sertifikasi (20 poin), dan harga FOB (10 poin)."}
                </p>
              </header>
              <div className="formgrid" style={{ marginBottom: 18 }}>
                {number(
                  "volume",
                  en ? "Minimum order (MOQ)" : "Pesanan minimum (MOQ)",
                  en
                    ? "Target quantity per order or monthly shipment."
                    : "Kuantitas target per pesanan atau kiriman bulanan.",
                )}
                {unitField}
                {number(
                  "price",
                  en ? "Min FOB (USD/unit)" : "FOB Minimum (USD/unit)",
                  en ? "Lower bound of target FOB." : "Batas bawah target FOB.",
                )}
                {number(
                  "maxPrice",
                  en ? "Max FOB (USD/unit)" : "FOB Maksimum (USD/unit)",
                  rangeInvalid
                    ? en
                      ? "Max FOB must be >= Min FOB."
                      : "FOB maksimum minimal sama dengan FOB minimum."
                    : en
                      ? "Upper bound of target FOB."
                      : "Batas atas target FOB.",
                )}
              </div>

              <div className="cert-grid">
                {CERT_SUGGESTIONS.map((cert) => {
                  const owned = ownsCert(cert);
                  return (
                    <button
                      key={cert}
                      type="button"
                      className={"cert-chip" + (owned ? " owned" : "")}
                      aria-pressed={owned}
                      onClick={() => toggleCert(cert)}
                    >
                      <span>{cert}</span>
                      <small>
                        {owned
                          ? en
                            ? "Required"
                            : "Wajib"
                          : en
                            ? "Optional"
                            : "Opsional"}
                      </small>
                    </button>
                  );
                })}
              </div>

              <label className="field" htmlFor="f-certifications">
                <span>
                  {en
                    ? "Required certificates (comma separated)"
                    : "Sertifikat yang dibutuhkan (pisahkan koma)"}
                </span>
                <input
                  id="f-certifications"
                  maxLength={400}
                  value={draft.certifications}
                  onChange={(ev) => field("certifications", ev.target.value)}
                />
              </label>
            </section>

            <div className="form-actions">
              <button disabled={busy || rangeInvalid} className="btn">
                {en ? "Save brief" : "Simpan brief"} <ArrowRight />
              </button>
            </div>
          </div>

          <aside
            className="form-rail"
            aria-label={en ? "Sourcing brief preview" : "Pratinjau brief pengadaan"}
          >
            <section className="panel rail-card">
              <h3>{en ? "Active brief preview" : "Pratinjau brief"}</h3>
              <ul className="rail-steps">
                <li>
                  <span>{en ? "Sector" : "Sektor"}</span>
                  <b>{sectorTitle}</b>
                </li>
                <li>
                  <span>HS</span>
                  <b>{draft.hs || "-"}</b>
                </li>
                <li>
                  <span>MOQ</span>
                  <b>
                    {Number(numeric.volume) > 0
                      ? `${Number(numeric.volume).toLocaleString(locale)} ${draft.unit}`
                      : "-"}
                  </b>
                </li>
                <li>
                  <span>FOB</span>
                  <b>
                    {minNum > 0 && maxNum > 0
                      ? `$${minNum}-$${maxNum}/${draft.unit}`
                      : "-"}
                  </b>
                </li>
                <li>
                  <span>{en ? "Certificates" : "Sertifikat"}</span>
                  <b>
                    {certList.length
                      ? `${certList.length} ${en ? "required" : "wajib"}`
                      : en
                        ? "None"
                        : "Tanpa syarat"}
                  </b>
                </li>
              </ul>
            </section>
            <section className="panel rail-card">
              <h3>{en ? "How suppliers are ranked" : "Cara peringkat pemasok"}</h3>
              <p>
                {en
                  ? "Exportara scores every Indonesian supplier from 0 to 100 across HS code (30), English TF-IDF specs (20), monthly capacity (20), certificates (20), and FOB range (10)."
                  : "Exportara menilai setiap pemasok Indonesia 0-100 berdasarkan kode HS (30), kemiripan spesifikasi bahasa Inggris (20), kapasitas (20), sertifikat (20), dan rentang FOB (10)."}
              </p>
            </section>
          </aside>
        </div>
      </form>
    );
  }

  return (
    <form className="profile-form" onSubmit={onSubmit}>
      {replacingSector && old && (
        <div className="panel draft-sector-notice" role="note">
          <p>
            {en
              ? `Preparing a draft for a new sector. Your saved profile (${old.product}) stays intact until you save.`
              : `Sedang menyiapkan draf untuk sektor baru. Profil tersimpan sebelumnya (${old.product}) tetap aman hingga Anda menekan Simpan.`}
          </p>
          <button
            type="button"
            className="btn ghost"
            onClick={restoreSavedProfile}
          >
            {en ? "Restore saved profile" : "Kembali ke profil tersimpan"}
          </button>
        </div>
      )}
      <section
        className="panel form-head"
        aria-label={en ? "Readiness summary" : "Ringkasan kesiapan"}
      >
        <Ring
          value={ready.total}
          size={48}
          stroke={5}
          ariaLabel={
            en
              ? `Readiness ${ready.total} percent`
              : `Kesiapan ${ready.total} persen`
          }
        />
        <div className="form-head-copy">
          <strong>
            {ready.total}% {en ? "export ready" : "siap ekspor"}
          </strong>
          <span>
            {en
              ? `${list.length - ready.missing.length} of ${list.length} steps${
                  ready.missing.length
                    ? ` · ${ready.missing.length} left`
                    : " · all done"
                }`
              : `${list.length - ready.missing.length} dari ${list.length} langkah${
                  ready.missing.length
                    ? ` · ${ready.missing.length} tersisa`
                    : " · semua selesai"
                }`}
          </span>
        </div>
        <ol className="stepper">
          {groups.map((g, i) => {
            const done = g.items.filter((q) =>
              draft.checks.includes(q),
            ).length;
            const complete = g.items.length > 0 && done === g.items.length;
            return (
              <li
                key={g.label}
                aria-current={i === activeStep ? "step" : undefined}
              >
                <a href={`#step-${i}`}>
                  <span className={"step-dot" + (complete ? " done" : "")}>
                    {complete ? <Check aria-hidden="true" /> : i + 1}
                  </span>
                  <span className="step-label">
                    {g.label}
                    <small>
                      {done}/{g.items.length}
                    </small>
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="form-layout">
        <div className="form-main">
          <section className="panel form-section" aria-labelledby="section-1">
            <header>
              <span className="section-chip">1 / 3</span>
              <h2 id="section-1">{en ? "Product" : "Produk"}</h2>
              <p>
                {en
                  ? "Product identity visible to international buyers."
                  : "Identitas produk yang dilihat pembeli."}
              </p>
            </header>
            <div className="formgrid">
              {sectorField}
              {productField}
              {hsField}
              {descriptionField}
            </div>
          </section>

          <section className="panel form-section" aria-labelledby="section-2">
            <header>
              <span className="section-chip">2 / 3</span>
              <h2 id="section-2">
                {en ? "Capacity & pricing" : "Kapasitas & harga"}
              </h2>
              <p>
                {en
                  ? "Used in matching scores and every export proposal."
                  : "Angka ini dipakai di skor kecocokan dan penawaran."}
              </p>
            </header>
            <div className="formgrid">
              {number(
                "volume",
                en ? "Monthly capacity (units)" : "Kapasitas per bulan (unit)",
                en
                  ? "Quantity you can ship every month."
                  : "Jumlah yang bisa kamu kirim tiap bulan.",
              )}
              {unitField}
              {number(
                "price",
                en ? "FOB price (USD/unit)" : "Harga FOB (USD/unit)",
                en
                  ? "Unit price delivered to the loading port."
                  : "Harga per unit sampai pelabuhan muat.",
              )}
              {destinationField}
            </div>
          </section>

          <section className="fob-strip" aria-labelledby="fob-title">
            <div>
              <span className="eyebrow" id="fob-title">
                {en ? "Current FOB estimate" : "Estimasi FOB saat ini"}
              </span>
              <strong>
                USD {draft.price ? draft.price.toFixed(2) : "0.00"} /{" "}
                {draft.unit}
              </strong>
              <p>
                {en
                  ? "From your profile price. The calculator adds COGS, packaging, freight, and margin."
                  : "Dari harga profil. Kalkulator menambahkan HPP, kemasan, pengiriman dan margin."}
              </p>
            </div>
            <button
              type="button"
              className="btn ghost"
              aria-expanded={calcOpen}
              aria-controls="fob-calc"
              onClick={() => setCalcOpen(!calcOpen)}
            >
              {calcOpen
                ? en
                  ? "Close calculator"
                  : "Tutup kalkulator"
                : en
                  ? "Recalculate"
                  : "Hitung ulang"}
            </button>
          </section>

          {calcOpen && (
            <section className="panel calc-panel" id="fob-calc">
              <h2>{en ? "Calculate FOB estimate" : "Hitung estimasi FOB"}</h2>
              <div className="formgrid">
                {(en
                  ? [
                      "COGS per unit (IDR)",
                      "Packaging per unit (IDR)",
                      "Port & freight cost per shipment (IDR)",
                      "Units per shipment",
                      "Sales margin (%)",
                      "Exchange rate (IDR per USD)",
                    ]
                  : [
                      "HPP per unit (Rp)",
                      "Kemasan per unit (Rp)",
                      "Biaya sampai muat kapal per kiriman (Rp)",
                      "Jumlah unit per kiriman",
                      "Margin penjualan (%)",
                      "Kurs (Rp per USD)",
                    ]
                ).map((label, i) => (
                  <label className="field" key={label} htmlFor={`cost-${i}`}>
                    <span>{label}</span>
                    <input
                      id={`cost-${i}`}
                      type="number"
                      step="any"
                      value={costs[i]}
                      onChange={(ev) =>
                        setCosts(
                          costs.map((x, j) =>
                            j === i ? ev.target.value : x,
                          ),
                        )
                      }
                    />
                  </label>
                ))}
              </div>
              <p>
                {en
                  ? "Sum COGS, packaging, and per-unit freight, then divide by (1 − margin) and exchange rate. Rounded up to the nearest cent."
                  : "Jumlahkan HPP, kemasan dan biaya kiriman per unit. Bagi dengan (1 − margin) dan kurs. Hasil dibulatkan ke atas ke sen terdekat."}
              </p>
              {result !== null ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => amount("price", result.toFixed(2))}
                >
                  {en ? `Use USD ${result.toFixed(2)}` : `Gunakan USD ${result.toFixed(2)}`}{" "}
                  <ArrowRight />
                </button>
              ) : (
                <p className="hint">
                  {en
                    ? "Enter costs, quantity, and exchange rate. Margin must be below 100%."
                    : "Isi biaya, jumlah, dan kurs. Margin harus di bawah 100%."}
                </p>
              )}
            </section>
          )}

          <section className="panel form-section" aria-labelledby="section-3">
            <header>
              <span className="section-chip">3 / 3</span>
              <h2 id="section-3">
                {en ? "Documents & publishing" : "Dokumen & publikasi"}
              </h2>
              <p>
                {en
                  ? "Certificates and readiness steps before offering your product."
                  : "Sertifikat dan langkah kesiapan sebelum menawarkan produk."}
              </p>
            </header>
            <div className="cert-grid">
              {CERT_SUGGESTIONS.map((cert) => {
                const owned = ownsCert(cert);
                return (
                  <button
                    key={cert}
                    type="button"
                    className={"cert-chip" + (owned ? " owned" : "")}
                    aria-pressed={owned}
                    onClick={() => toggleCert(cert)}
                  >
                    <span>{cert}</span>
                    <small>
                      {owned
                        ? en
                          ? "Owned"
                          : "Dimiliki"
                        : en
                          ? "Not yet"
                          : "Belum"}
                    </small>
                  </button>
                );
              })}
            </div>
            <label className="field" htmlFor="f-certifications">
              <span>
                {en
                  ? "Other certificates (comma separated)"
                  : "Sertifikat lain (pisahkan dengan koma)"}
              </span>
              <input
                id="f-certifications"
                maxLength={400}
                value={draft.certifications}
                onChange={(ev) =>
                  field("certifications", ev.target.value)
                }
              />
            </label>
            {checksField}
          </section>

          <div className="form-actions">
            <button disabled={busy} className="btn">
              {en ? "Save & continue" : "Simpan & lanjut"} <ArrowRight />
            </button>
          </div>
        </div>

        <aside
          className="form-rail"
          aria-label={en ? "Readiness and FOB summary" : "Rincian kesiapan dan FOB"}
        >
          <section className="panel rail-card">
            <h3>{en ? "Readiness" : "Kesiapan"}</h3>
            <div className="rail-score">
              <Ring
                value={ready.total}
                size={96}
                stroke={8}
                caption={en ? "ready" : "siap"}
                ariaLabel={
                  en
                    ? `Readiness ${ready.total} percent`
                    : `Kesiapan ${ready.total} persen`
                }
              />
            </div>
            <ul className="rail-steps">
              {groups.map((g, i) => {
                const done = g.items.filter((q) =>
                  draft.checks.includes(q),
                ).length;
                return (
                  <li key={g.label}>
                    <a href={`#step-${i}`}>{g.label}</a>
                    <span>
                      {done}/{g.items.length}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className="panel rail-card">
            <h3>{en ? "Why this matters" : "Kenapa ini penting"}</h3>
            <p>
              {en
                ? "Readiness score and FOB pricing help buyers evaluate offers. Complete documents before sending your first proposal."
                : "Skor kesiapan dan harga FOB dipakai pembeli untuk menilai penawaran. Lengkapi dokumen sebelum mengirim penawaran pertama."}
            </p>
          </section>
          <section className="panel rail-card">
            <h3>{en ? "FOB breakdown" : "Komposisi FOB"}</h3>
            <FobDonut slices={slices} total={total} en={en} />
            <p className="hint">
              {en
                ? "Recalculate to inspect your COGS, packaging, freight, and margin shares."
                : "Hitung ulang untuk melihat pembagian HPP, kemasan, pengiriman dan margin."}
            </p>
          </section>
        </aside>
      </div>
    </form>
  );
}
