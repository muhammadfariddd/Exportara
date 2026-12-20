"use client";
import { useRef, useState } from "react";
import { Account, State, english, sectors } from "@/model";
import { matcher, weights } from "@exportara/matching";
import { ArrowRight, Search, SlidersHorizontal, Users, X } from "lucide-react";
import SupplierCatalog from "./SupplierCatalog";
import Ring from "./ui/Ring";
import { EmptyState } from "./ui/States";

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function Matches({
  state,
  send,
  consult,
  busy,
  error,
  en = false,
}: {
  state: State;
  send: (data: object) => void;
  consult: (id: string) => void;
  busy: boolean;
  error: string;
  en?: boolean;
}) {
  const { me, members } = state,
    p = me.profile!,
    buyer = me.role === "buyer";
  const panel = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<{
    recipient: Account;
    id: string;
  }>();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"score" | "name" | "volume">("score");
  const [onlySector, setOnlySector] = useState(false);
  const [onlyVerified, setOnlyVerified] = useState(false);

  if (buyer)
    return (
      <SupplierCatalog state={state} consult={consult} busy={busy} en={en} />
    );

  const compare = matcher(
    members.filter((x) => x.profile).map((x) => x.profile!),
  );
  const allMatches = members
    .filter((x) => x.role !== me.role && x.profile)
    .map((account) => {
      const s = p,
        b = account.profile!;
      return { account, s, b, ...compare(s, b) };
    });

  const matches = allMatches
    .filter(({ account, b }) => {
      if (onlyVerified && account.source) return false;
      if (onlySector && b.sector !== p.sector) return false;
      if (query.trim()) {
        const hay = [account.name, b.product, b.hs, b.country]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(query.trim().toLowerCase())) return false;
      }
      return true;
    })
    .sort((x, y) => {
      if (sort === "name") return x.account.name.localeCompare(y.account.name);
      if (sort === "volume") return y.b.volume - x.b.volume;
      return (
        y.total - x.total || x.account.name.localeCompare(y.account.name)
      );
    });

  const labels = en
    ? ["HS code", "Description", "Capacity", "Certificates", "FOB price"]
    : ["Kode HS", "Deskripsi", "Kapasitas", "Sertifikasi", "Harga FOB"];
  const simulated =
    !state.demo && members.some((x) => x.source === "simulasi");
  const sectorIdx = sectors.findIndex((s) => s.id === p.sector);
  const mySectorLabel =
    sectorIdx >= 0
      ? en
        ? english[sectorIdx]
        : sectors[sectorIdx].label_id
      : p.sector;
  const locale = en ? "en-US" : "id-ID";

  return (
    <div className="catalog">
      <div className="brief-strip">
        <span className="eyebrow">{en ? "Your profile" : "Profilmu"}</span>
        <div className="brief-items">
          <span>
            <b>{en ? "Product" : "Produk"}</b> {p.product}
          </span>
          <span>
            <b>HS</b> {p.hs}
          </span>
          <span>
            <b>{en ? "Capacity" : "Kapasitas"}</b> {p.volume.toLocaleString(locale)}{" "}
            {p.unit}
          </span>
          <span>
            <b>FOB</b> USD {p.price}/{p.unit}
          </span>
          <span>
            <b>{en ? "Sector" : "Sektor"}</b> {mySectorLabel}
          </span>
        </div>
        <a href="/dashboard/kesiapan" className="text-link">
          {en ? "Edit profile" : "Ubah profil"} <span aria-hidden="true">→</span>
        </a>
      </div>

      {simulated && (
        <div className="panel status-banner" role="note">
          {en
            ? "Verified buyer profiles are not loaded yet, so the list below displays clearly labelled simulation profiles."
            : "Data pembeli terverifikasi belum tersedia, sehingga daftar di bawah menampilkan profil simulasi berlabel jelas untuk keperluan evaluasi."}
        </div>
      )}

      <div className="catalog-toolbar">
        <label className="search">
          <Search aria-hidden="true" />
          <input
            name="buyer-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              en
                ? "Search buyer name, country, product, or HS…"
                : "Cari nama pembeli, negara, produk, atau HS…"
            }
            aria-label={en ? "Search buyers" : "Cari pembeli"}
          />
        </label>
        <label className="sort">
          <SlidersHorizontal aria-hidden="true" />
          <select
            name="buyer-sort"
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as "score" | "name" | "volume")
            }
            aria-label={en ? "Sort buyers" : "Urutkan pembeli"}
          >
            <option value="score">{en ? "Best match" : "Skor tertinggi"}</option>
            <option value="volume">
              {en ? "Largest volume" : "Volume terbesar"}
            </option>
            <option value="name">{en ? "Name A–Z" : "Nama A–Z"}</option>
          </select>
        </label>
      </div>

      <div
        className="filter-chips"
        role="group"
        aria-label={en ? "Buyer filters" : "Filter pembeli"}
      >
        <button
          type="button"
          className="filter-chip"
          aria-pressed={onlySector}
          onClick={() => setOnlySector((v) => !v)}
        >
          {en ? `Same sector (${mySectorLabel})` : `Sektor sama (${mySectorLabel})`}
        </button>
        <button
          type="button"
          className="filter-chip"
          aria-pressed={onlyVerified}
          onClick={() => setOnlyVerified((v) => !v)}
        >
          {en ? "Registered buyer accounts" : "Akun pembeli terdaftar"}
        </button>
        {(onlySector || onlyVerified || query) && (
          <button
            type="button"
            className="filter-chip clear"
            onClick={() => {
              setOnlySector(false);
              setOnlyVerified(false);
              setQuery("");
            }}
          >
            {en ? "Reset filters" : "Reset filter"}
          </button>
        )}
      </div>

      {!matches.length ? (
        <EmptyState
          icon={<Users aria-hidden="true" />}
          title={
            en
              ? "No buyers match these filters"
              : "Tidak ada pembeli yang sesuai filter"
          }
        >
          {en
            ? "Adjust your search keyword or clear filters to see all buyer profiles."
            : "Ubah kata kunci pencarian atau longgarkan filter untuk melihat semua profil pembeli."}
        </EmptyState>
      ) : (
        <div className="supplier-grid">
          {matches.map(({ account, total, points, missing, s, b }, idx) => (
            <article className="supplier-card" key={account.id}>
              <div className="supplier-top">
                <span
                  className={"mono " + (idx % 2 ? "mono-b" : "mono-a")}
                  aria-hidden="true"
                >
                  {initials(account.name)}
                </span>
                <div className="supplier-id">
                  <div className="supplier-name">
                    <h3>{account.name}</h3>
                    {!account.source ? (
                      <span className="source-badge verified">
                        {state.demo
                          ? en
                            ? "SAMPLE"
                            : "SIMULASI"
                          : en
                            ? "REGISTERED"
                            : "TERDAFTAR"}
                      </span>
                    ) : account.source === "simulasi" ? (
                      <span className="source-badge simulation">
                        {en ? "SIMULATION" : "SIMULASI"}
                      </span>
                    ) : (
                      <span className="source-badge reference">
                        {en ? "REFERENCE" : "REFERENSI"}
                      </span>
                    )}
                  </div>
                  <p>
                    {b.country} · HS {b.hs}
                    {b.sector !== p.sector
                      ? en
                        ? " · Different sector"
                        : " · Sektor berbeda"
                      : ""}
                  </p>
                </div>
                <Ring
                  value={Math.round(total)}
                  size={48}
                  stroke={4.5}
                  ariaLabel={
                    en
                      ? `Match score ${total} of 100`
                      : `Skor kecocokan ${total} dari 100`
                  }
                />
              </div>

              <strong className="supplier-product">{b.product}</strong>
              <p className="supplier-desc">{b.description}</p>

              <div className="component-bars">
                {points.map((x, i) => (
                  <div key={i}>
                    <span className="bar-label">{labels[i]}</span>
                    <span className="bar-track">
                      <i
                        style={{ width: `${(x / weights[i]) * 100}%` }}
                        aria-hidden="true"
                      />
                    </span>
                    <b>
                      {x}/{weights[i]}
                    </b>
                  </div>
                ))}
              </div>

              <div className="match-compare-box">
                <div className="match-compare-row">
                  <span>{en ? "HS code" : "Kode HS"}</span>
                  <b>
                    {s.hs} → {b.hs}
                  </b>
                </div>
                <div className="match-compare-row">
                  <span>Volume</span>
                  <b>
                    {s.volume} {s.unit} → {b.volume} {b.unit}
                  </b>
                </div>
                <div className="match-compare-row">
                  <span>{en ? "FOB price" : "Harga FOB"}</span>
                  <b>
                    ${s.price} → ${b.price}–${b.maxPrice}/{b.unit}
                  </b>
                </div>
                {s.unit !== b.unit && (
                  <small className="match-warn">
                    {en
                      ? `Different units (${s.unit} vs ${b.unit}): capacity & price score 0.`
                      : `Satuan berbeda (${s.unit} vs ${b.unit}): poin kapasitas & harga 0.`}
                  </small>
                )}
                {missing.length > 0 && (
                  <small className="match-warn">
                    {en
                      ? `Missing certificates: ${missing.join(", ")}`
                      : `Sertifikat belum terpenuhi: ${missing.join(", ")}`}
                  </small>
                )}
              </div>

              {account.source && account.source !== "simulasi" && (
                <p className="supplier-source-note">
                  {en
                    ? "Reference comparison profile · "
                    : "Profil referensi perbandingan · "}
                  <a
                    href={account.source}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    {en ? "Source" : "Sumber"} ({account.updated})
                  </a>
                </p>
              )}

              <div className="supplier-actions">
                <button
                  type="button"
                  className="btn ghost"
                  disabled={busy}
                  onClick={() => consult(account.id)}
                >
                  {en ? "Consult" : "Konsultasi"} <ArrowRight />
                </button>
                {!account.source && (
                  <button
                    type="button"
                    className="btn"
                    disabled={busy}
                    onClick={() => {
                      setSelected({
                        recipient: account,
                        id: crypto.randomUUID(),
                      });
                      panel.current!.showModal();
                    }}
                  >
                    {en ? "Send proposal" : "Ajukan penawaran"} <ArrowRight />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <details className="panel score-explainer">
        <summary>
          {en
            ? "How the matching score (0–100) is calculated"
            : "Cara menghitung skor pencocokan (0–100)"}
        </summary>
        <p>
          {en
            ? `HS earns ${weights[0]} points for 6 matching digits or 18 for 4 matching digits. Description uses TF-IDF similarity (${weights[1]} pts). Capacity (${weights[2]} pts) and certifications (${weights[3]} pts) scale proportionally to buyer needs (full points when no certificates are required). FOB price (${weights[4]} pts) decreases proportionally outside the target range.`
            : `Kode HS memperoleh ${weights[0]} poin bila 6 digit sama atau 18 poin bila 4 digit awal sama. Deskripsi dihitung dengan kemiripan TF-IDF (${weights[1]} poin). Kapasitas (${weights[2]} poin) dan sertifikasi (${weights[3]} poin) dinilai proporsional terhadap kebutuhan pembeli (tanpa syarat sertifikasi = poin penuh). Harga FOB (${weights[4]} poin) berkurang proporsional bila berada di luar rentang target pembeli.`}
        </p>
      </details>

      <dialog className="offerbox" ref={panel}>
        {selected && (
          <form
            key={selected.id}
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              send({
                action: "offer",
                id: selected.id,
                version: me.updated,
                buyer: selected.recipient.id,
                buyerVersion: selected.recipient.updated,
                quantity: Number(d.get("quantity")),
                message: d.get("message"),
              });
            }}
          >
            <div className="between">
              <div>
                <span className="eyebrow">
                  {en ? "Send proposal" : "Kirim penawaran"}
                </span>
                <h2>{selected.recipient.name}</h2>
              </div>
              <button
                className="icon-btn"
                aria-label={en ? "Close" : "Tutup"}
                type="button"
                onClick={() => panel.current!.close()}
              >
                <X />
              </button>
            </div>
            <div className="brief-strip">
              <div className="brief-items">
                <span>
                  <b>{en ? "Product" : "Produk"}</b> {p.product}
                </span>
                <span>
                  <b>FOB</b> USD {p.price.toFixed(2)}/{p.unit}
                </span>
                <span>
                  <b>{en ? "Port" : "Pelabuhan"}</b> {p.port || "Indonesia"}
                </span>
              </div>
            </div>
            <label className="field">
              <span>
                {en
                  ? `Proposal quantity (${p.unit})`
                  : `Jumlah penawaran (${p.unit})`}
              </span>
              <input
                name="quantity"
                type="number"
                min={1}
                max={1e8}
                required
                defaultValue={p.volume}
              />
            </label>
            <label className="field">
              <span>
                {en ? "Message in English" : "Pesan dalam bahasa Inggris"}
              </span>
              <textarea
                name="message"
                rows={5}
                required
                maxLength={1500}
                defaultValue={
                  "Dear " +
                  selected.recipient.name +
                  ", we offer " +
                  p.product +
                  " at USD " +
                  p.price.toFixed(2) +
                  " per " +
                  p.unit +
                  " FOB " +
                  p.port +
                  ". Please review the attached specifications and let us know if you need a sample."
                }
              />
            </label>
            <p className="hint">
              {en
                ? "Product specification sheet and draft proforma invoice are attached automatically."
                : "Lembar spesifikasi produk dan draf proforma invoice dilampirkan otomatis bersama penawaran ini."}
            </p>
            {error && <p role="alert">{error}</p>}
            <div className="between">
              <button
                type="button"
                className="btn ghost"
                onClick={() => panel.current!.close()}
              >
                {en ? "Cancel" : "Batal"}
              </button>
              <button className="btn" disabled={busy}>
                {en ? "Send proposal" : "Kirim penawaran"} <ArrowRight />
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
