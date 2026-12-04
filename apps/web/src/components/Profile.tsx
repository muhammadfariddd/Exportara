"use client";
import { useState } from "react";
import { fob, readiness } from "@exportara/matching";
import { Listing, State, questions, sectors, english, empty } from "@/model";
import { ArrowRight } from "lucide-react";
function Calculator({ apply }: { apply: (n: number) => void }) {
  const [costs, setCosts] = useState(["", "0", "0", "1", "0", ""]);
  const [a, b, c, d, e, f] = costs.map(Number);
  const total = (a + b + c / d) / (1 - e / 100);
  const slices = [a, b, c / d, (total * e) / 100];
  const result = costs.includes("") ? null : fob(a, b, c, d, e, f);
  return (
    <details className="calc">
      <summary>Hitung estimasi FOB per unit</summary>
      <div className="formgrid">
        {[
          "HPP per unit (Rp)",
          "Kemasan per unit (Rp)",
          "Biaya sampai muat kapal per kiriman (Rp)",
          "Jumlah unit per kiriman",
          "Margin penjualan (%)",
          "Kurs (Rp per USD)",
        ].map((s, i) => (
          <label key={s}>
            {s}
            <input
              type="number"
              step="any"
              value={costs[i]}
              onChange={(v) =>
                setCosts(costs.map((x, j) => (j === i ? v.target.value : x)))
              }
            />
          </label>
        ))}
      </div>
      <p>
        Jumlahkan HPP, kemasan dan biaya kiriman per unit. Bagi dengan (1 −
        margin) dan kurs. Hasil dibulatkan ke atas ke sen terdekat.
      </p>
      {result !== null ? (
        <>
          <div className="flex items-center gap-5 flex-wrap">
            <svg
              width="110"
              height="110"
              viewBox="0 0 100 100"
              aria-hidden="true"
            >
              {slices.map((n, i) => (
                <circle
                  key={i}
                  cx="50"
                  cy="50"
                  r="37"
                  strokeWidth="16"
                  fill="none"
                  pathLength="100"
                  stroke={["#16324f", "#7899b6", "#b9cfdf", "#ffc16b"][i]}
                  strokeDasharray={(100 * n) / total + " 100"}
                  strokeDashoffset={
                    (-100 * slices.slice(0, i).reduce((sum, x) => sum + x, 0)) /
                    total
                  }
                  transform="rotate(-90 50 50)"
                />
              ))}
            </svg>
            <ul>
              {slices.map((n, i) => (
                <li key={i}>
                  {["HPP", "Kemasan", "Pengiriman", "Margin"][i]} ·{" "}
                  {((100 * n) / total).toFixed(1)}%
                </li>
              ))}
            </ul>
          </div>
          <button type="button" className="btn" onClick={() => apply(result)}>
            Gunakan USD {result.toFixed(2)}
          </button>
        </>
      ) : (
        <p>Isi biaya, jumlah, dan kurs. Margin harus di bawah 100%.</p>
      )}
    </details>
  );
}
export default function Profile({
  state,
  sector,
  save,
  busy,
}: {
  state: State;
  sector?: string;
  save: (data: object) => void;
  busy: boolean;
}) {
  const buyer = state.me.role === "buyer";
  const old = state.me.profile;
  const [draft, set] = useState(
    old && (!sector || old.sector === sector) ? old : empty(sector),
  );
  const [numeric, setNumeric] = useState({
    price: String(draft.price || ""),
    maxPrice: String(draft.maxPrice || ""),
    volume: String(draft.volume || ""),
  });
  function amount(key: keyof typeof numeric, value: string) {
    setNumeric({ ...numeric, [key]: value });
    field(key, Number(value));
  }
  const [version] = useState(state.me.updated);
  const field = (key: keyof Listing, value: string | number | string[]) =>
    set({ ...draft, [key]: value });
  const number = (key: "volume" | "price" | "maxPrice", label: string) => (
    <label>
      {label}
      <input
        type="number"
        step={key === "volume" ? 1 : "0.01"}
        min={key === "volume" ? 1 : 0.01}
        max={1e8}
        required
        value={numeric[key]}
        onChange={(e) => amount(key, e.target.value)}
      />
    </label>
  );
  const list = questions(draft.sector);
  return (
    <form
      className="surface"
      onSubmit={(e) => {
        e.preventDefault();
        if (
          old &&
          old.sector !== draft.sector &&
          !confirm(
            buyer
              ? "Replace your existing brief?"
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
      }}
    >
      <p>
        {buyer
          ? "Your company name and sourcing brief are visible to other accounts."
          : "Nama usaha dan spesifikasi produk terlihat oleh akun lain. Daftar kesiapan bersifat pribadi."}
      </p>
      <div className="formgrid">
        <label>
          {buyer ? "Sector" : "Sektor"}
          <select
            value={draft.sector}
            onChange={(e) =>
              set({ ...draft, sector: e.target.value, checks: [] })
            }
          >
            {sectors.map((s, i) => (
              <option key={s.id} value={s.id}>
                {buyer ? english[i] : s.name_id}
              </option>
            ))}
          </select>
        </label>
        <label>
          {buyer ? "Product" : "Produk (bahasa Inggris)"}
          <input
            required
            maxLength={120}
            value={draft.product}
            onChange={(e) => field("product", e.target.value)}
          />
        </label>
        <label>
          {buyer ? "HS code (6 digits)" : "Kode HS (6 digit)"}
          <input
            required
            pattern="[0-9]{6}"
            inputMode="numeric"
            maxLength={6}
            value={draft.hs}
            onChange={(e) => field("hs", e.target.value)}
          />
        </label>
        <label>
          {buyer ? "Destination country" : "Pelabuhan muat"}
          <input
            required
            maxLength={120}
            value={buyer ? draft.country : draft.port}
            onChange={(e) => field(buyer ? "country" : "port", e.target.value)}
          />
        </label>
        {number(
          "volume",
          buyer ? "Minimum order (units)" : "Kapasitas per bulan (unit)",
        )}
        <label>
          {buyer ? "Unit" : "Satuan"}
          <select
            value={draft.unit}
            onChange={(e) => field("unit", e.target.value)}
          >
            {["kg", "pcs", "m", "L"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        {number("price", buyer ? "Min FOB (USD/unit)" : "Harga FOB (USD/unit)")}
        {buyer && number("maxPrice", "Max FOB (USD/unit)")}
      </div>
      {!buyer && <Calculator apply={(v) => amount("price", v.toFixed(2))} />}
      <label>
        {buyer
          ? "Required certificates (comma separated)"
          : "Sertifikat yang dimiliki (pisahkan dengan koma)"}
        <input
          maxLength={400}
          value={draft.certifications}
          onChange={(e) => field("certifications", e.target.value)}
        />
      </label>
      <label>
        {buyer ? "Product requirements" : "Deskripsi produk (bahasa Inggris)"}
        <textarea
          required
          maxLength={1200}
          value={draft.description}
          onChange={(e) => field("description", e.target.value)}
        />
      </label>
      {!buyer && (
        <fieldset>
          <legend>Kesiapan · {readiness(list, draft.checks).total}%</legend>
          <p>
            Centang langkah yang sudah selesai. Setiap langkah berbobot sama.
            Sesuaikan persyaratan dengan produk dan negara tujuan.
          </p>
          {list.map((q) => (
            <label className="check" key={q}>
              <input
                type="checkbox"
                checked={draft.checks.includes(q)}
                onChange={(e) =>
                  field(
                    "checks",
                    e.target.checked
                      ? [...draft.checks, q]
                      : draft.checks.filter((s) => s !== q),
                  )
                }
              />
              {q}
            </label>
          ))}
        </fieldset>
      )}
      <button disabled={busy} className="btn">
        {buyer ? "Save brief" : "Simpan profil"} <ArrowRight />
      </button>
    </form>
  );
}
