import { parse } from "csv-parse/sync";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { Account, empty, sectors } from "@/model";
import { sample } from "./demo";

const BUYER_MARKETS: [string, string, number, number, string][] = [
  ["Singapore", "SG", 0.85, 1.08, "HACCP"],
  ["Australia", "AU", 1.1, 1.16, "ISO 9001"],
  ["Germany", "DE", 1.35, 1.02, "ORGANIC, ISO 9001"],
  ["Canada", "CA", 0.95, 1.12, ""],
];

const SECTOR_SHORT: Record<string, string> = {
  food: "F&B",
  agriculture: "Coffee & Spices",
  furniture: "Furniture",
  textiles: "Textiles",
  crafts: "Ceramics & Crafts",
  "personal-care": "Essential Oils",
  seafood: "Marine & Seaweed",
  other: "Stationery",
};

const SUPPLIER_REGIONS: [string, string, number, number, string][] = [
  ["Central Java", "Tanjung Emas", 1.1, 0.96, "ISO 9001, HACCP"],
  ["East Java", "Tanjung Perak", 0.82, 1.05, "HALAL"],
];

// Clearly labelled simulation used for demo mode, and as the fallback when the
// curated live CSV has no rows yet. Never presented as real company data.
function simulated(): Account[] {
  const checked = "2026-12-11";
  const simulatedBuyers: Account[] = sectors.flatMap(({ id }) => {
    const base = sample(id, true);
    const tag = SECTOR_SHORT[id] ?? id;
    return BUYER_MARKETS.map(([country, code, volMult, maxMult, extraCert], i) => {
      const minP = Math.max(0.5, Math.round(base.price * (0.94 + i * 0.03) * 100) / 100);
      const maxP = Math.max(minP + 0.4, Math.round(base.maxPrice * maxMult * 100) / 100);
      return {
        id: "ref-" + id + i,
        name: `Simulasi Buyer · ${tag} (${code})`,
        role: "buyer" as const,
        updated: checked,
        source: "simulasi",
        profile: {
          ...base,
          country,
          volume: Math.max(20, Math.round(base.volume * volMult)),
          price: minP,
          maxPrice: maxP,
          certifications: extraCert || base.certifications,
        },
      };
    });
  });

  const simulatedSuppliers: Account[] = sectors.flatMap(({ id }) => {
    const base = sample(id, false);
    const tag = SECTOR_SHORT[id] ?? id;
    return SUPPLIER_REGIONS.map(([region, port, volMult, priceMult, certs], i) => {
      const unitPrice = Math.max(0.5, Math.round(base.price * priceMult * 100) / 100);
      return {
        id: "ref-umkm-" + id + i,
        name: `Simulasi UMKM · ${tag} (${region})`,
        role: "umkm" as const,
        updated: checked,
        source: "simulasi",
        profile: {
          ...base,
          country: "Indonesia",
          port,
          volume: Math.max(20, Math.round(base.volume * volMult)),
          price: unitPrice,
          maxPrice: unitPrice,
          certifications: certs,
        },
      };
    });
  });

  return [...simulatedBuyers, ...simulatedSuppliers];
}

const relative = join("data", "seed", "buyers", "profiles.csv");
// Resolve from the repo root regardless of the process cwd (apps/web, the
// monorepo root or a deploy directory). Falls back to the historical path so
// a missing file still produces an informative error.
function csvPath() {
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    const candidate = join(dir, relative);
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return resolve(process.cwd(), "../../", relative);
}
let cache: { key: string; rows: Record<string, string>[] } | null = null;
function csvRows(): Record<string, string>[] {
  const file = csvPath();
  if (!existsSync(file)) return [];
  const stat = statSync(file);
  const key = `${file}:${stat.mtimeMs}:${stat.size}`;
  if (cache?.key === key) return cache.rows;
  const rows: Record<string, string>[] = parse(readFileSync(file), {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    trim: true,
  });
  cache = { key, rows };
  return rows;
}

export function references(demo: boolean): Account[] {
  if (demo) return simulated();
  const rows = csvRows();
  if (!rows.length) return simulated();
  return rows.map((r, i) => {
    const volume = Number(r.volume),
      price = Number(r.price),
      maxPrice = Number(r.maxPrice);
    if (
      !r.name ||
      !r.product ||
      !r.description ||
      !r.country ||
      !r.source?.startsWith("https://") ||
      !/^\d{4}-\d{2}-\d{2}$/.test(r.checked) ||
      !/^\d{6}$/.test(r.hs) ||
      !sectors.some((s) => s.id === r.sector) ||
      !["kg", "m", "pcs", "L"].includes(r.unit) ||
      !Number.isSafeInteger(volume) ||
      volume <= 0 ||
      !(price > 0 && maxPrice >= price && Number.isFinite(maxPrice))
    )
      throw Error("Invalid buyer CSV row " + (i + 2));
    return {
      id: "ref-" + i,
      name: r.name,
      role: "buyer",
      source: r.source,
      updated: r.checked,
      profile: {
        ...empty(r.sector),
        country: r.country,
        product: r.product,
        description: r.description,
        hs: r.hs,
        unit: r.unit,
        volume,
        price,
        maxPrice,
        certifications: r.certifications || "",
      },
    };
  });
}
