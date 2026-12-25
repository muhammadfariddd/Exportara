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
  const compareDialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<{
    recipient: Account;
    id: string;
  }>();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"score" | "name" | "volume">("score");
  const [onlySector, setOnlySector] = useState(false);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [shown, setShown] = useState(6);
  const [picked, setPicked] = useState<string[]>([]);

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

  const visible = matches.slice(0, shown);
  const chosen = picked
    .map((id) => allMatches.find((r) => r.account.id === id))
    .filter((r): r is (typeof allMatches)[number] => Boolean(r));
  const best = chosen.length ? Math.max(...chosen.map((r) => r.total)) : 0;

  function togglePick(id: string) {
    setPicked((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
          ? prev
          : [...prev, id],
    );
  }

  function resetFilters() {
    setOnlySector(false);
    setOnlyVerified(false);
    setQuery("");
    setShown(6);
  }

  const labels = en
    ? ["HS code", "Description", "Capacity", "Certificates", "FOB price"]
    : ["Kode HS", "Deskripsi", "Kapasitas", "Sertifikasi", "Harga FOB"];
  const simulated =
    !state.demo && members.some((x) => x.role === "buyer" && x.source === "simulasi");
  const sectorIdx = sectors.findIndex((s) => s.id === p.sector);
  const mySectorLabel =
    sectorIdx >= 0
      ? en
        ? english[sectorIdx]
        : sectors[sectorIdx].label_id
      : p.sector;
  const locale = en ? "en-US" : "id-ID";
  const compareRows: [string, (r: (typeof allMatches)[number]) => string][] = [
    [en ? "Country" : "Negara", (r) => r.b.country],
    [en ? "HS code" : "Kode HS", (r) => r.b.hs],
    [
      en ? "Target volume" : "Kebutuhan volume",
      (r) => `${r.b.volume.toLocaleString(locale)} ${r.b.unit}`,
    ],
    [
      en ? "Target FOB" : "Rentang FOB",
      (r) => `USD ${r.b.price}-${r.b.maxPrice}/${r.b.unit}`,
    ],
    [
      en ? "Required certs" : "Syarat sertifikat",
      (r) => r.b.certifications || (en ? "None required" : "Tidak disyaratkan"),
    ],
    [
      en ? "Match score" : "Skor kecocokan",
      (r) =>
        `${r.total}${
          r.total === best
            ? en
              ? " · best"
              : " · terbaik"
            : ` (-${(best - r.total).toFixed(1)})`
        }`,
    ],
  ];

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
          <span>{en ? "Edit profile" : "Ubah profil"}</span>
          <ArrowRight aria-hidden="true" />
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
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(6);
            }}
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
          aria-pressed={!onlySector && !onlyVerified}
          onClick={() => {
            setOnlySector(false);
            setOnlyVerified(false);
            setShown(6);
          }}
        >
          {en ? "All buyers" : "Semua pembeli"}
        </button>
        <button
          type="button"
          className="filter-chip"
          aria-pressed={onlySector}
          onClick={() => {
            setOnlySector((v) => !v);
            setShown(6);
          }}
        >
          {en ? `Same sector (${mySectorLabel})` : `Sektor sama (${mySectorLabel})`}
        </button>
        <button
          type="button"
          className="filter-chip"
          aria-pressed={onlyVerified}
          onClick={() => {
            setOnlyVerified((v) => !v);
            setShown(6);
          }}
        >
          {state.demo
            ? en
              ? "Accepts proposals (Demo)"
              : "Bisa dikirimi penawaran"
            : en
              ? "Registered buyer accounts"
              : "Akun pembeli terdaftar"}
        </button>
        {(onlySector || onlyVerified || query) && (
          <button
            type="button"
            className="filter-chip clear"
            onClick={resetFilters}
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
          action={
            <button type="button" className="btn" onClick={resetFilters}>
              {en ? "Reset filters" : "Reset filter"}
            </button>
          }
        >
          {en
            ? "Adjust your search keyword or clear filters to see all buyer profiles."
            : "Ubah kata kunci pencarian atau longgarkan filter untuk melihat semua profil pembeli."}
        </EmptyState>
      ) : (
        <div className="supplier-grid">
          {visible.map(({ account, total, points, missing, s, b }, idx) => {
            const checked = picked.includes(account.id);
            return (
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
                              ? "DEMO ACCOUNT"
                              : "AKUN DEMO"
                            : en
                              ? "VERIFIED"
                              : "TERVERIFIKASI"}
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
                    size={60}
                    stroke={5.5}
                    suffix=""
                    caption={en ? "score" : "skor"}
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
                      {s.volume.toLocaleString(locale)} {s.unit} →{" "}
                      {b.volume.toLocaleString(locale)} {b.unit}
                    </b>
                  </div>
                  <div className="match-compare-row">
                    <span>{en ? "FOB price" : "Harga FOB"}</span>
                    <b>
                      ${s.price} → ${b.price}-${b.maxPrice}/{b.unit}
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
                  <label className="compare-check">
                    <input
                      name={`compare-buyer-${account.id}`}
                      type="checkbox"
                      checked={checked}
                      disabled={!checked && picked.length >= 3}
                      onChange={() => togglePick(account.id)}
                    />
                    {en ? "Compare" : "Bandingkan"}
                  </label>
                  <div className="cta-row">
                    <button
                      type="button"
                      className="btn ghost"
                      disabled={busy}
                      onClick={() => consult(account.id)}
                    >
                      {en ? "Consult" : "Konsultasi"}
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
                        {en ? "Send proposal" : "Ajukan penawaran"}{" "}
                        <ArrowRight />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {matches.length > 0 && (
        <div className="catalog-foot">
          <p>
            {en
              ? `Showing ${visible.length} of ${matches.length} buyers`
              : `Menampilkan ${visible.length} dari ${matches.length} pembeli`}
          </p>
          {shown < matches.length && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => setShown(shown + 6)}
            >
              {en ? "Load more" : "Muat lebih banyak"}
            </button>
          )}
        </div>
      )}

      {picked.length > 0 && (
        <div
          className="compare-tray"
          role="region"
          aria-label={en ? "Compare buyers" : "Bandingkan pembeli"}
        >
          <div className="tray-chips">
            {chosen.map((r) => (
              <span className="tray-chip" key={r.account.id}>
                {r.account.name}
                <button
                  type="button"
                  aria-label={
                    en ? `Remove ${r.account.name}` : `Hapus ${r.account.name}`
                  }
                  onClick={() => togglePick(r.account.id)}
                >
                  <X aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
          <div className="tray-actions">
            <button
              type="button"
              className="tray-clear"
              onClick={() => setPicked([])}
            >
              {en ? "Clear" : "Bersihkan"}
            </button>
            <button
              type="button"
              className="btn"
              disabled={picked.length < 2}
              onClick={() => compareDialog.current?.showModal()}
            >
              {en
                ? `Compare (${picked.length})`
                : `Bandingkan (${picked.length})`}{" "}
              <ArrowRight />
            </button>
          </div>
        </div>
      )}

      <dialog
        className="compare-dialog"
        ref={compareDialog}
        onClick={(e) => {
          if (e.target === e.currentTarget) compareDialog.current?.close();
        }}
      >
        <div className="between">
          <h2>{en ? "Compare buyers" : "Bandingkan pembeli"}</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label={en ? "Close" : "Tutup"}
            onClick={() => compareDialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">{en ? "Attribute" : "Atribut"}</th>
                {chosen.map((r) => (
                  <th scope="col" key={r.account.id}>
                    {r.account.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {compareRows.map(([label, value]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {chosen.map((r) => (
                    <td key={r.account.id}>{value(r)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </dialog>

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
