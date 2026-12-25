"use client";
import { useRef, useState } from "react";
import { matcher, weights } from "@exportara/matching";
import { Account, State, sectors, english } from "@/model";
import {
  ArrowRight,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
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

function sectorName(id: string, en: boolean) {
  const i = sectors.findIndex((s) => s.id === id);
  if (i === -1) return id;
  return en ? english[i] : sectors[i].label_id;
}

type Row = {
  account: Account;
  total: number;
  points: number[];
  missing: string[];
};

export default function SupplierCatalog({
  state,
  consult,
  busy,
  en = true,
}: {
  state: State;
  consult: (id: string) => void;
  busy: boolean;
  en?: boolean;
}) {
  const p = state.me.profile!;
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"score" | "name" | "price">("score");
  const [filters, setFilters] = useState<string[]>([]);
  const [shown, setShown] = useState(6);
  const [picked, setPicked] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);

  const LABELS = en
    ? ["HS code", "Description", "Capacity", "Certificates", "FOB price"]
    : ["Kode HS", "Deskripsi", "Kapasitas", "Sertifikasi", "Harga FOB"];

  const compare = matcher(
    state.members.filter((x) => x.profile).map((x) => x.profile!),
  );
  const rows: Row[] = state.members
    .filter((x) => x.role !== state.me.role && x.profile)
    .map((account) => ({ account, ...compare(account.profile!, p) }));

  const chips = [
    {
      id: "verified",
      label: state.demo
        ? en
          ? "Interactive demo account"
          : "Akun demo interaktif"
        : en
          ? "Verified accounts"
          : "Akun terverifikasi",
    },
    { id: "sector", label: en ? "Same sector" : "Sektor sama" },
    { id: "price", label: `FOB ≤ $${p.maxPrice}` },
    { id: "certs", label: en ? "Has certificates" : "Punya sertifikat" },
  ];

  function toggleFilter(id: string) {
    setShown(6);
    setFilters((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  const filtered = rows
    .filter(({ account }) => {
      const q = account.profile!;
      if (filters.includes("verified") && account.source) return false;
      if (filters.includes("sector") && q.sector !== p.sector) return false;
      if (filters.includes("price") && q.price > p.maxPrice) return false;
      if (filters.includes("certs") && !q.certifications.trim()) return false;
      if (query.trim()) {
        const hay = [account.name, q.product, q.hs, q.country]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(query.trim().toLowerCase())) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sort === "name") return a.account.name.localeCompare(b.account.name);
      if (sort === "price")
        return a.account.profile!.price - b.account.profile!.price;
      return (
        b.total - a.total || a.account.name.localeCompare(b.account.name)
      );
    });
  const visible = filtered.slice(0, shown);
  const chosen = picked
    .map((id) => rows.find((r) => r.account.id === id))
    .filter((r): r is Row => Boolean(r));
  const best = chosen.length ? Math.max(...chosen.map((r) => r.total)) : 0;
  const compareRows: [string, (r: Row) => string][] = [
    [en ? "HS code" : "Kode HS", (r) => r.account.profile!.hs],
    [en ? "Location" : "Lokasi", (r) => r.account.profile!.country],
    [
      en ? "Capacity" : "Kapasitas",
      (r) => `${r.account.profile!.volume} ${r.account.profile!.unit}`,
    ],
    [
      "FOB",
      (r) => `USD ${r.account.profile!.price}/${r.account.profile!.unit}`,
    ],
    [
      en ? "Certificates" : "Sertifikat",
      (r) =>
        r.account.profile!.certifications ||
        (en ? "None listed" : "Belum tercantum"),
    ],
    [
      en ? "Match score" : "Skor kecocokan",
      (r) =>
        `${r.total}${
          r.total === best
            ? en
              ? " · best"
              : " · terbaik"
            : ` (−${(best - r.total).toFixed(1)})`
        }`,
    ],
  ];

  function clear() {
    setFilters([]);
    setQuery("");
    setShown(6);
  }

  function togglePick(id: string) {
    setPicked((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
          ? prev
          : [...prev, id],
    );
  }

  function sourceBadge(account: Account) {
    if (!account.source)
      return (
        <span className="source-badge verified">
          {state.demo
            ? en
              ? "DEMO ACCOUNT"
              : "AKUN DEMO"
            : en
              ? "VERIFIED"
              : "TERVERIFIKASI"}
        </span>
      );
    if (account.source === "simulasi")
      return (
        <span className="source-badge simulation">
          {en ? "SIMULATION" : "SIMULASI"}
        </span>
      );
    return (
      <span className="source-badge reference">
        {en ? "REFERENCE" : "REFERENSI"}
      </span>
    );
  }

  const simulated =
    !state.demo && rows.some((r) => r.account.source === "simulasi");

  return (
    <div className="catalog">
      <div className="brief-strip">
        <span className="eyebrow">{en ? "Your brief" : "Brief Anda"}</span>
        <div className="brief-items">
          <span>
            <b>HS</b> {p.hs}
          </span>
          <span>
            <b>{en ? "Need" : "Kebutuhan"}</b> {p.volume} {p.unit}
          </span>
          <span>
            <b>{en ? "Budget" : "Anggaran"}</b> USD {p.price}–{p.maxPrice}/
            {p.unit}
          </span>
          <span>
            <b>{en ? "Ship to" : "Tujuan"}</b> {p.country}
          </span>
        </div>
        <a href="/buyer/brief" className="text-link">
          <span>{en ? "Edit brief" : "Ubah brief"}</span>
          <ArrowRight aria-hidden="true" />
        </a>
      </div>

      {simulated && (
        <div className="panel status-banner" role="note">
          {en
            ? "Showing registered suppliers alongside clearly labelled simulation reference profiles for comparison."
            : "Menampilkan pemasok terdaftar bersama profil referensi simulasi berlabel jelas untuk perbandingan."}
        </div>
      )}

      <div className="catalog-toolbar">
        <div className="search">
          <Search aria-hidden="true" />
          <input
            name="supplier-search"
            aria-label={en ? "Search suppliers" : "Cari pemasok"}
            placeholder={
              en
                ? "Search supplier, product or HS…"
                : "Cari pemasok, produk, atau HS…"
            }
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(6);
            }}
          />
        </div>
        <label className="sort" htmlFor="supplier-sort">
          <SlidersHorizontal aria-hidden="true" />
          <span className="sr-only">
            {en ? "Sort suppliers" : "Urutkan pemasok"}
          </span>
          <select
            id="supplier-sort"
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as "score" | "name" | "price")
            }
          >
            <option value="score">
              {en ? "Best match" : "Skor tertinggi"}
            </option>
            <option value="name">{en ? "Name A–Z" : "Nama A–Z"}</option>
            <option value="price">
              {en ? "Lowest FOB" : "FOB terendah"}
            </option>
          </select>
        </label>
      </div>

      <div
        className="filter-chips"
        role="group"
        aria-label={en ? "Supplier filters" : "Filter pemasok"}
      >
        <button
          type="button"
          className="filter-chip"
          aria-pressed={!filters.length}
          onClick={() => {
            setFilters([]);
            setShown(6);
          }}
        >
          {en ? "All suppliers" : "Semua pemasok"}
        </button>
        {chips.map((c) => (
          <button
            type="button"
            key={c.id}
            className="filter-chip"
            aria-pressed={filters.includes(c.id)}
            onClick={() => toggleFilter(c.id)}
          >
            {c.label}
          </button>
        ))}
        {(filters.length > 0 || query) && (
          <button type="button" className="filter-chip clear" onClick={clear}>
            {en ? "Clear all" : "Hapus filter"}
          </button>
        )}
      </div>

      {!rows.length && (
        <EmptyState
          icon={<Search />}
          title={
            en
              ? "No supplier has listed a product yet"
              : "Belum ada pemasok yang mencantumkan produk"
          }
          action={
            <a className="btn" href="/buyer/brief">
              {en ? "Update brief" : "Perbarui brief"} <ArrowRight />
            </a>
          }
        >
          {en
            ? "Your brief is saved. Suppliers appear here as soon as they publish a product."
            : "Brief Anda tersimpan. Pemasok akan muncul di sini segera setelah mereka memublikasikan produk."}
        </EmptyState>
      )}

      {rows.length > 0 && !filtered.length && (
        <EmptyState
          icon={<Search />}
          title={
            en
              ? "No supplier matches these filters"
              : "Tidak ada pemasok yang sesuai filter"
          }
          action={
            <button type="button" className="btn" onClick={clear}>
              {en ? "Clear filters" : "Hapus filter"}
            </button>
          }
        >
          {en
            ? "Try removing a filter or searching for a different HS code."
            : "Coba hapus salah satu filter atau cari dengan kode HS lain."}
        </EmptyState>
      )}

      <div className="supplier-grid">
        {visible.map(({ account, total, points }, i) => {
          const q = account.profile!;
          const checked = picked.includes(account.id);
          const rating = state.ratings?.find((x) => x.id === account.id);
          return (
            <article className="supplier-card" key={account.id}>
              <div className="supplier-top">
                <span
                  className={"mono " + (i % 2 ? "mono-b" : "mono-a")}
                  aria-hidden="true"
                >
                  {initials(account.name)}
                </span>
                <div className="supplier-id">
                  <div className="supplier-name">
                    <h3>{account.name}</h3>
                    {sourceBadge(account)}
                  </div>
                  <p>
                    {q.country} · {sectorName(q.sector, en)}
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
              <h4 className="supplier-product">{q.product}</h4>
              <p className="supplier-desc">{q.description}</p>
              <p
                className="supplier-rating"
                aria-label={
                  rating
                    ? en
                      ? `Rated ${rating.average} of 5 from ${rating.count} reviews`
                      : `Rating ${rating.average} dari 5 berdasarkan ${rating.count} ulasan`
                    : en
                      ? "No reviews yet"
                      : "Belum ada ulasan"
                }
              >
                <Star aria-hidden="true" />
                {rating ? (
                  <>
                    <b>{rating.average.toFixed(1)}</b>
                    <span>
                      ({rating.count}{" "}
                      {en
                        ? rating.count === 1
                          ? "review"
                          : "reviews"
                        : "ulasan"}
                      )
                    </span>
                  </>
                ) : (
                  <span>{en ? "No reviews yet" : "Belum ada ulasan"}</span>
                )}
              </p>
              <div className="component-bars">
                {points.map((x, j) => (
                  <div key={LABELS[j]}>
                    <span className="bar-label">{LABELS[j]}</span>
                    <span className="bar-track" aria-hidden="true">
                      <i style={{ width: `${(x / weights[j]) * 100}%` }} />
                    </span>
                    <b>
                      {x}/{weights[j]}
                    </b>
                  </div>
                ))}
              </div>
              <div className="supplier-foot">
                <span>
                  <b>FOB</b> USD {q.price}/{q.unit}
                </span>
                <span>
                  <b>{en ? "Capacity" : "Kapasitas"}</b> {q.volume} {q.unit}
                </span>
              </div>
              <div className="supplier-actions">
                <label className="compare-check">
                  <input
                    name={`compare-${account.id}`}
                    type="checkbox"
                    checked={checked}
                    disabled={!checked && picked.length >= 3}
                    onChange={() => togglePick(account.id)}
                  />
                  {en ? "Compare" : "Bandingkan"}
                </label>
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => consult(account.id)}
                >
                  {en ? "Consult" : "Konsultasi"} <ArrowRight />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length > 0 && (
        <div className="catalog-foot">
          <p>
            {en
              ? `Showing ${visible.length} of ${filtered.length} suppliers`
              : `Menampilkan ${visible.length} dari ${filtered.length} pemasok`}
          </p>
          {shown < filtered.length && (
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
          aria-label={en ? "Compare suppliers" : "Bandingkan pemasok"}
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
              onClick={() => dialog.current?.showModal()}
            >
              {en ? `Compare (${picked.length})` : `Bandingkan (${picked.length})`}{" "}
              <ArrowRight />
            </button>
          </div>
        </div>
      )}

      <dialog
        className="compare-dialog"
        ref={dialog}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="between">
          <h2>{en ? "Compare suppliers" : "Bandingkan pemasok"}</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label={en ? "Close" : "Tutup"}
            onClick={() => dialog.current?.close()}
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
    </div>
  );
}
