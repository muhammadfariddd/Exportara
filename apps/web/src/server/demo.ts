import { empty, Listing, questions, sectors } from "@/model";
const samples = [
  ["Banana chips", "200899", "kg"],
  ["Arabica green coffee beans", "090111", "kg"],
  ["Woven teak chair", "940169", "pcs"],
  ["Indigo cotton batik", "520852", "m"],
  ["Glazed stoneware bowl", "691200", "pcs"],
  ["Essential oil", "330129", "kg"],
  ["Dried seaweed", "121221", "kg"],
  ["Paper notebooks", "482010", "pcs"],
];
export function sample(sector: string, buyer: boolean): Listing {
  const [product, hs, unit] =
    samples[sectors.findIndex((s) => s.id === sector)];
  return {
    ...empty(sector),
    product,
    description: product + ", individually packed for export",
    hs,
    unit,
    price: buyer ? 5 : 6,
    maxPrice: buyer ? 8 : 6,
    volume: buyer ? 100 : 80,
    country: buyer ? "Japan" : "Indonesia",
    port: buyer ? "" : "Tanjung Emas",
    checks: buyer ? [] : questions(sector).slice(0, 5),
  };
}
