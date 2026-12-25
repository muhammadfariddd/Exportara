"use client";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Globe,
  RotateCcw,
  Search,
} from "lucide-react";
import exportsData from "@seed/markets/exports.json";
import sectorsData from "@seed/sectors.json";
import { State, english } from "@/model";
import { EmptyState } from "./ui/States";

const labelsId: Record<string, string> = {
  "090111": "Kopi",
  "200899": "Buah olahan",
  "940169": "Kursi",
  "520852": "Kain katun",
  "691200": "Keramik",
  "330129": "Minyak atsiri",
  "121221": "Rumput laut",
  "482010": "Buku catatan",
};
const labelsEn: Record<string, string> = {
  "090111": "Coffee",
  "200899": "Processed fruit",
  "940169": "Wooden chairs",
  "520852": "Cotton fabrics",
  "691200": "Ceramics",
  "330129": "Essential oils",
  "121221": "Seaweed",
  "482010": "Notebooks",
};
const sectorByCode: Record<string, string> = {
  "090111": "agriculture",
  "200899": "food",
  "940169": "furniture",
  "520852": "textiles",
  "691200": "crafts",
  "330129": "personal-care",
  "121221": "seafood",
  "482010": "other",
};

type MarketRow = (typeof exportsData)[number];
type SortKey = "value" | "top" | "name" | "code";

function makeUsdFormatters(locale: string) {
  return {
    usdFull: new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }),
    usdCompact: new Intl.NumberFormat(locale, {
      notation: "compact",
      maximumFractionDigits: 1,
    }),
  };
}

function marketStats(row: MarketRow) {
  const total = row.partners.reduce((s, p) => s + p.usd, 0);
  const top = row.partners[0];
  return {
    total,
    top,
    topShare: total > 0 ? (top.usd / total) * 100 : 0,
  };
}

export default function Markets({
  state,
  en = false,
}: {
  state: State;
  en?: boolean;
}) {
  const labels = en ? labelsEn : labelsId;
  const locale = en ? "en-US" : "id-ID";
  const { usdFull, usdCompact } = useMemo(
    () => makeUsdFormatters(locale),
    [locale],
  );
  const profileHs = state.me.profile?.hs ?? "";
  const maxTotal = useMemo(
    () => Math.max(...exportsData.map((r) => marketStats(r).total)),
    [],
  );
  const destinations = useMemo(
    () =>
      [...new Set(exportsData.flatMap((r) => r.partners.map((p) => p.name)))].sort(
        (a, b) => a.localeCompare(b, locale),
      ),
    [locale],
  );
  const groups = useMemo(
    () =>
      sectorsData
        .map((s, idx) => ({ id: s.id, label: en ? english[idx] : s.label_id }))
        .filter((s) => Object.values(sectorByCode).includes(s.id)),
    [en],
  );

  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [destination, setDestination] = useState("");
  const [sort, setSort] = useState<SortKey>("value");
  const [onlyMine, setOnlyMine] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(
    () =>
      new Set(
        profileHs && exportsData.some((r) => r.code === profileHs)
          ? [profileHs]
          : [],
      ),
  );

  const members = useMemo(
    () =>
      state.members.filter(
        (a) =>
          !a.source &&
          a.role === "buyer" &&
          (!state.me.profile || state.me.profile.sector === a.profile!.sector),
      ),
    [state],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = exportsData.filter((row) => {
      if (onlyMine && row.code !== profileHs) return false;
      if (group && sectorByCode[row.code] !== group) return false;
      if (
        destination &&
        !row.partners.some((p) => p.name === destination)
      )
        return false;
      if (!q) return true;
      const hay = [
        row.code,
        labels[row.code] ?? "",
        row.description,
        ...row.partners.map((p) => p.name),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
    return [...rows].sort((a, b) => {
      if (sort === "name")
        return (labels[a.code] ?? a.code).localeCompare(
          labels[b.code] ?? b.code,
          locale,
        );
      if (sort === "code") return a.code.localeCompare(b.code);
      if (sort === "top")
        return (
          marketStats(b).top.usd - marketStats(a).top.usd ||
          a.code.localeCompare(b.code)
        );
      return (
        marketStats(b).total - marketStats(a).total ||
        a.code.localeCompare(b.code)
      );
    });
  }, [query, group, destination, sort, onlyMine, profileHs, labels, locale]);

  const hasFilters = Boolean(query || group || destination || onlyMine);
  function reset() {
    setQuery("");
    setGroup("");
    setDestination("");
    setSort("value");
    setOnlyMine(false);
  }
  function toggle(code: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }

  return (
    <div className="markets-stack">
      <section className="surface markets-panel" aria-labelledby="markets-title">
        <p className="eyebrow">
          {en
            ? `Market research · Indonesia exports ${exportsData[0].year}`
            : `Riset pasar · ekspor Indonesia ${exportsData[0].year}`}
        </p>
        <h2 id="markets-title">
          {en ? "Export markets by HS code" : "Pasar berdasarkan kode HS"}
        </h2>
        <p>
          {en
            ? `Export values to the top five destinations per HS code from UN Comtrade (cached dataset, verified ${exportsData[0].checked}). Value index compares each total against the largest product in this dataset (0-100), not a demand forecast.`
            : `Nilai ekspor ke lima tujuan teratas per kode HS dari UN Comtrade (data tersimpan, diperiksa ${exportsData[0].checked}). Indeks nilai membandingkan total lima tujuan dengan produk terbesar di dataset ini (0-100), bukan prediksi permintaan.`}
        </p>
        {profileHs && !exportsData.some((r) => r.code === profileHs) && (
          <p role="note">
            {en
              ? `Your profile code ${profileHs} is not in this market dataset yet. Search another code or see buyer demand below.`
              : `Kode profilmu ${profileHs} belum ada di dataset pasar ini. Cari kode lain atau lihat kebutuhan pembeli di bawah.`}
          </p>
        )}

        <form
          className="markets-filters"
          role="search"
          aria-label={en ? "Filter market research" : "Saring riset pasar"}
          onSubmit={(e) => e.preventDefault()}
        >
          <div className="market-search">
            <label htmlFor="market-q">
              {en
                ? "Search product, HS code, or country"
                : "Cari produk, kode HS, atau negara"}
            </label>
            <div className="market-search-input">
              <Search aria-hidden="true" />
              <input
                id="market-q"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={en ? "e.g. coffee, 0901, USA…" : "mis. kopi, 0901, USA…"}
                autoComplete="off"
              />
            </div>
          </div>
          <div>
            <label htmlFor="market-group">
              {en ? "Product group" : "Kelompok produk"}
            </label>
            <select
              id="market-group"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
            >
              <option value="">{en ? "All groups" : "Semua kelompok"}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="market-dest">
              {en ? "Destination country" : "Negara tujuan"}
            </label>
            <select
              id="market-dest"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            >
              <option value="">{en ? "All destinations" : "Semua tujuan"}</option>
              {destinations.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="market-sort">{en ? "Sort by" : "Urutkan"}</label>
            <select
              id="market-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
            >
              <option value="value">
                {en ? "Top 5 total value (highest)" : "Nilai 5 tujuan (terbesar)"}
              </option>
              <option value="top">
                {en ? "Top destination (highest)" : "Tujuan teratas (terbesar)"}
              </option>
              <option value="name">{en ? "Product name A–Z" : "Nama produk A–Z"}</option>
              <option value="code">{en ? "HS code" : "Kode HS"}</option>
            </select>
          </div>
          <label className="market-mine">
            <input
              type="checkbox"
              checked={onlyMine}
              disabled={!profileHs}
              onChange={(e) => setOnlyMine(e.target.checked)}
            />
            {en
              ? `Only my profile code${profileHs ? ` (${profileHs})` : ""}`
              : `Hanya kode profilku${profileHs ? ` (${profileHs})` : ""}`}
          </label>
          {hasFilters && (
            <button type="button" className="btn ghost" onClick={reset}>
              <RotateCcw aria-hidden="true" />{" "}
              {en ? "Reset filters" : "Atur ulang saringan"}
            </button>
          )}
        </form>

        <p className="markets-count" aria-live="polite">
          {en
            ? `Showing ${filtered.length} of ${exportsData.length} HS codes${
                destination ? ` exporting to ${destination}` : ""
              }${group ? ` · ${groups.find((g) => g.id === group)?.label ?? group}` : ""}.`
            : `Menampilkan ${filtered.length} dari ${exportsData.length} kode HS${
                destination ? ` yang mengekspor ke ${destination}` : ""
              }${group ? ` · ${groups.find((g) => g.id === group)?.label ?? group}` : ""}.`}
        </p>

        {!filtered.length && (
          <EmptyState
            icon={<Globe aria-hidden="true" />}
            title={en ? "No matching markets" : "Tidak ada pasar yang cocok"}
            action={
              <button type="button" className="btn" onClick={reset}>
                {en ? "Reset filters" : "Atur ulang saringan"}
              </button>
            }
          >
            {en
              ? "Try a different keyword or clear the destination and product group filters."
              : "Coba kata kunci lain, atau kosongkan saringan negara dan kelompok produk."}
          </EmptyState>
        )}

        <div className="market-grid">
          {filtered.map((row) => {
            const { total, top, topShare } = marketStats(row);
            const index = maxTotal > 0 ? Math.round((total / maxTotal) * 100) : 0;
            const label = labels[row.code] ?? row.description;
            const sectorId = sectorByCode[row.code];
            const sectorIdx = sectorsData.findIndex((s) => s.id === sectorId);
            const sectorLabel =
              sectorIdx >= 0
                ? en
                  ? english[sectorIdx]
                  : sectorsData[sectorIdx].label_id
                : "";
            const isOpen = expanded.has(row.code);
            const maxPartner = row.partners[0].usd;
            return (
              <article className="market-card" key={row.code}>
                <div className="market-card-top">
                  <div>
                    <p className="eyebrow">
                      HS {row.code}
                      {row.code === profileHs && (
                        <span className="chip market-mine-chip">
                          {en ? "Your profile code" : "Kode profilmu"}
                        </span>
                      )}
                    </p>
                    <h3>{label}</h3>
                    <p lang="en" className="market-desc">
                      {row.description}
                    </p>
                  </div>
                  <div
                    className="market-index"
                    aria-label={
                      en
                        ? `Value index ${index} of 100`
                        : `Indeks nilai ${index} dari 100`
                    }
                  >
                    <b>{index}</b>
                    <small>{en ? "value index" : "indeks nilai"}</small>
                  </div>
                </div>

                <dl className="market-metrics">
                  <div>
                    <dt>
                      {en
                        ? `Top 5 total (${row.year})`
                        : `Total 5 tujuan (${row.year})`}
                    </dt>
                    <dd>
                      USD {usdCompact.format(total)}
                      <small> ({usdFull.format(total)})</small>
                    </dd>
                  </div>
                  <div>
                    <dt>{en ? "Top destination" : "Tujuan teratas"}</dt>
                    <dd>
                      {top.name}{" "}
                      <small>
                        · {topShare.toLocaleString(locale, { maximumFractionDigits: 1 })}%{" "}
                        {en ? "of top 5 total" : "dari total 5 tujuan"}
                      </small>
                    </dd>
                  </div>
                  {sectorLabel && (
                    <div>
                      <dt>{en ? "Group" : "Kelompok"}</dt>
                      <dd>{sectorLabel}</dd>
                    </div>
                  )}
                </dl>

                <div className="market-bars" aria-hidden="true">
                  {row.partners.map((p) => (
                    <span
                      key={p.name}
                      className="market-bar"
                      style={{ width: `${Math.max(3, (p.usd / maxPartner) * 100)}%` }}
                      title={`${p.name} · ${usdFull.format(p.usd)}`}
                    />
                  ))}
                </div>
                <p className="market-bar-caption">
                  {row.partners.map((p) => p.name).join(" · ")}
                </p>

                <div className="market-actions">
                  <button
                    type="button"
                    className="btn ghost"
                    aria-expanded={isOpen}
                    aria-controls={`market-detail-${row.code}`}
                    onClick={() => toggle(row.code)}
                  >
                    {isOpen
                      ? en
                        ? "Hide details"
                        : "Tutup rincian"
                      : en
                        ? "View details"
                        : "Lihat rincian"}{" "}
                    <ChevronDown aria-hidden="true" />
                  </button>
                  {sectorId && (
                    <a
                      className="btn"
                      href={`/dashboard/kesiapan?sector=${sectorId}`}
                    >
                      {en ? "Use for profile" : "Pakai untuk profil"}{" "}
                      <ArrowRight aria-hidden="true" />
                    </a>
                  )}
                  <a className="text-link" href="/dashboard/pembeli">
                    <span>
                      {en ? "View related buyers" : "Lihat pembeli terkait"}
                    </span>
                    <ArrowRight aria-hidden="true" />
                  </a>
                </div>

                {isOpen && (
                  <div className="market-detail" id={`market-detail-${row.code}`}>
                    <h4>
                      {en
                        ? `Top five destinations · ${row.year}`
                        : `Lima tujuan teratas · ${row.year}`}
                    </h4>
                    <div className="table-scroll">
                      <table>
                        <caption className="sr-only">
                          {en
                            ? `Indonesia export values for HS ${row.code} to top five destinations`
                            : `Nilai ekspor Indonesia untuk HS ${row.code} ke lima tujuan teratas`}
                        </caption>
                        <thead>
                          <tr>
                            <th scope="col">
                              {en ? "Destination" : "Negara tujuan"}
                            </th>
                            <th scope="col">
                              {en ? "Export value" : "Nilai ekspor"}
                            </th>
                            <th scope="col">
                              {en ? "Share of top 5" : "Bagian dari 5 tujuan"}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {row.partners.map((p) => (
                            <tr key={p.name}>
                              <th scope="row">{p.name}</th>
                              <td>{usdFull.format(p.usd)}</td>
                              <td>
                                {total > 0
                                  ? ((p.usd / total) * 100).toLocaleString(
                                      locale,
                                      { maximumFractionDigits: 1 },
                                    )
                                  : "0"}
                                %
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="market-source">
                      {en ? "Source: " : "Sumber: "}
                      <a href={row.source} target="_blank" rel="noreferrer">
                        UN Comtrade · {en ? "checked" : "diperiksa"} {row.checked}{" "}
                        <ExternalLink aria-hidden="true" />
                      </a>
                      {profileHs && row.code !== profileHs && (
                        <>
                          {" "}
                          ·{" "}
                          {en
                            ? `Your profile code ${profileHs} is not shown here.`
                            : `Kode profilmu ${profileHs} tidak ditampilkan di sini.`}
                        </>
                      )}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <div className="surface">
        <h2>
          {en
            ? "Buyer demand by destination country"
            : "Kebutuhan menurut negara tujuan"}
        </h2>
        <p>
          {en
            ? `Source · ${state.demo ? "simulation" : "buyer profiles on EXPORTARA"}. Prices and volumes come from each buyer.`
            : `Sumber · ${state.demo ? "simulasi" : "profil pembeli di EXPORTARA"}. Harga dan volume berasal dari masing-masing pembeli.`}
        </p>
        {!members.length && (
          <p>
            {en
              ? "No demand listed in this sector yet."
              : "Belum ada permintaan di sektor ini."}
          </p>
        )}
        <div className="demand-list">
          {[...members]
            .sort((a, b) => a.profile!.country.localeCompare(b.profile!.country))
            .map((m) => (
              <div className="demand-item" key={m.id}>
                <div className="demand-item-head">
                  <h3>
                    {m.profile!.country} · {m.name}
                  </h3>
                  <small>
                    {en ? "Updated" : "Diperbarui"} {m.updated.slice(0, 10)}
                  </small>
                </div>
                <p>
                  {m.profile!.product} · {en ? "min" : "minimal"}{" "}
                  {m.profile!.volume.toLocaleString(locale)} {m.profile!.unit} ·
                  USD {m.profile!.price}-{m.profile!.maxPrice}/{m.profile!.unit}
                </p>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
