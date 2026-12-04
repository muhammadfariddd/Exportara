export interface Listing {
  sector: string;
  product: string;
  description: string;
  hs: string;
  volume: number;
  unit: string;
  price: number;
  maxPrice: number;
  certifications: string;
  country: string;
  port: string;
  checks: string[];
}
export const weights = [30, 20, 20, 20, 10];
const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const certs = (s: string) =>
  new Set(
    s
      .split(/[,;]/)
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean),
  );
// Use the same document frequencies in both directions.
export function matcher(corpus: Listing[]) {
  const df = new Map<string, number>();
  for (const row of corpus)
    for (const word of new Set(words(row.description)))
      df.set(word, (df.get(word) || 0) + 1);
  function vector(s: string) {
    const v = new Map<string, number>();
    for (const w of words(s))
      v.set(
        w,
        (v.get(w) || 0) +
          1 +
          Math.log((corpus.length + 1) / ((df.get(w) || 0) + 1)),
      );
    return v;
  }
  return (s: Listing, b: Listing) => {
    const a = vector(s.description),
      z = vector(b.description);
    let dot = 0;
    for (const [word, value] of a) dot += value * (z.get(word) || 0);
    const sim =
      dot / (Math.hypot(...a.values()) * Math.hypot(...z.values()) || 1);
    const required = certs(b.certifications),
      owned = certs(s.certifications);
    const missing = [...required].filter((x) => !owned.has(x));
    const same = s.unit === b.unit;
    const gap = Math.max(0, b.price - s.price, s.price - b.maxPrice);
    const ratios = [
      s.hs === b.hs ? 1 : s.hs.slice(0, 4) === b.hs.slice(0, 4) ? 0.6 : 0,
      sim,
      same ? Math.min(1, s.volume / b.volume) : 0,
      1 - missing.length / (required.size || 1),
      same ? Math.max(0, 1 - gap / b.maxPrice) : 0,
    ];
    const points = ratios.map((v, i) => Math.round(weights[i] * v * 10) / 10);
    return {
      points,
      missing,
      total: Math.round(points.reduce((sum, v) => sum + v, 0) * 10) / 10,
    };
  };
}
export function readiness(questions: string[], answers: string[]) {
  const missing = questions.filter((q) => !answers.includes(q));
  return {
    missing,
    total: Math.round(100 * (1 - missing.length / questions.length)),
  };
}
export function fob(
  cost: number,
  packing: number,
  shipment: number,
  quantity: number,
  margin: number,
  rate: number,
) {
  if (
    cost <= 0 ||
    packing < 0 ||
    shipment < 0 ||
    quantity <= 0 ||
    margin < 0 ||
    margin >= 100 ||
    rate <= 0
  )
    return null;
  const usd =
    (cost + packing + shipment / quantity) / (1 - margin / 100) / rate;
  return Number.isFinite(usd) ? Math.ceil(usd * 100) / 100 : null;
}
export function precisionAt3(ranked: string[], relevant: Set<string>) {
  return (
    [...new Set(ranked.slice(0, 3))].filter((id) => relevant.has(id)).length / 3
  );
}
