import { empty, Listing, questions, sectors } from "@/model";

interface SampleSpec {
  product: string;
  hs: string;
  unit: "kg" | "pcs" | "m" | "L";
  umkmDesc: string;
  buyerDesc: string;
  umkmPrice: number;
  buyerMin: number;
  buyerMax: number;
  umkmVol: number;
  buyerVol: number;
  port: string;
  buyerCountry: string;
  umkmCerts: string;
  buyerCerts: string;
}

const specs: SampleSpec[] = [
  {
    product: "Crispy banana chips",
    hs: "200899",
    unit: "kg",
    umkmDesc:
      "Vacuum-fried cavendish banana chips in moisture-barrier export pouches with English nutrition facts and batch coding.",
    buyerDesc:
      "Looking for vacuum-fried tropical banana chips in retail pouches with Halal and HACCP food safety certification.",
    umkmPrice: 5.4,
    buyerMin: 4.8,
    buyerMax: 6.5,
    umkmVol: 1200,
    buyerVol: 1000,
    port: "Tanjung Perak",
    buyerCountry: "Singapore",
    umkmCerts: "HACCP, HALAL",
    buyerCerts: "HACCP, HALAL",
  },
  {
    product: "Arabica green coffee beans",
    hs: "090111",
    unit: "kg",
    umkmDesc:
      "Specialty Grade 1 washed Arabica green coffee beans, 12% moisture content, packed in 60 kg GrainPro-lined jute bags.",
    buyerDesc:
      "Sourcing specialty washed Arabica green coffee beans from Indonesia, 11-12.5% moisture, GrainPro export sacks.",
    umkmPrice: 6.2,
    buyerMin: 5.5,
    buyerMax: 7.5,
    umkmVol: 3000,
    buyerVol: 2400,
    port: "Tanjung Emas",
    buyerCountry: "Japan",
    umkmCerts: "ORGANIC, PHYTOSANITARY",
    buyerCerts: "ORGANIC, PHYTOSANITARY",
  },
  {
    product: "Woven rattan & teak lounge chair",
    hs: "940169",
    unit: "pcs",
    umkmDesc:
      "Kiln-dried legal teak lounge chair with handwoven natural rattan seat, knock-down export carton packaging.",
    buyerDesc:
      "Seeking sustainable kiln-dried teak dining and lounge chairs with natural rattan weave for hospitality interiors.",
    umkmPrice: 78,
    buyerMin: 70,
    buyerMax: 95,
    umkmVol: 180,
    buyerVol: 150,
    port: "Tanjung Emas",
    buyerCountry: "Germany",
    umkmCerts: "ISO 9001",
    buyerCerts: "ISO 9001",
  },
  {
    product: "Hand-stamped indigo cotton batik",
    hs: "520852",
    unit: "m",
    umkmDesc:
      "100% combed cotton hand-stamped natural indigo batik fabric, colorfast washed, 115 cm width rolls for apparel.",
    buyerDesc:
      "Artisanal hand-stamped cotton batik fabric rolls in natural indigo dyes with fiber composition and care documentation.",
    umkmPrice: 9.5,
    buyerMin: 8.5,
    buyerMax: 12,
    umkmVol: 1500,
    buyerVol: 1200,
    port: "Tanjung Emas",
    buyerCountry: "Australia",
    umkmCerts: "ISO 9001",
    buyerCerts: "ISO 9001",
  },
  {
    product: "Glazed stoneware dinnerware bowl",
    hs: "691200",
    unit: "pcs",
    umkmDesc:
      "Lead-free high-fired glazed stoneware serving bowls, drop-tested corrugated dividers and ISPM-15 wooden crates.",
    buyerDesc:
      "Handcrafted food-safe glazed stoneware bowls and tableware packed for ocean freight to home decor boutiques.",
    umkmPrice: 4.8,
    buyerMin: 4.2,
    buyerMax: 6,
    umkmVol: 2500,
    buyerVol: 2000,
    port: "Tanjung Perak",
    buyerCountry: "Netherlands",
    umkmCerts: "ISO 9001",
    buyerCerts: "ISO 9001",
  },
  {
    product: "Distilled patchouli essential oil",
    hs: "330129",
    unit: "kg",
    umkmDesc:
      "Steam-distilled pure Indonesian patchouli essential oil (32% patchoulol), packed in fluorinated aluminum export drums with COA & MSDS.",
    buyerDesc:
      "Pure steam-distilled patchouli and botanical essential oils with full INCI dossier, COA, and MSDS safety sheets.",
    umkmPrice: 46,
    buyerMin: 42,
    buyerMax: 54,
    umkmVol: 400,
    buyerVol: 300,
    port: "Belawan",
    buyerCountry: "France",
    umkmCerts: "ISO 9001, HALAL",
    buyerCerts: "ISO 9001",
  },
  {
    product: "Sun-dried Eucheuma cottonii seaweed",
    hs: "121221",
    unit: "kg",
    umkmDesc:
      "Cleaned sun-dried Eucheuma cottonii seaweed, <= 35% moisture, hydraulic-baled in 100 kg polypropylene sacks.",
    buyerDesc:
      "Food-grade dried Eucheuma cottonii seaweed bales for carrageenan extraction with health certificate and moisture lab report.",
    umkmPrice: 1.85,
    buyerMin: 1.6,
    buyerMax: 2.2,
    umkmVol: 12000,
    buyerVol: 10000,
    port: "Makassar",
    buyerCountry: "South Korea",
    umkmCerts: "HACCP",
    buyerCerts: "HACCP",
  },
  {
    product: "Recycled kraft hardcover notebooks",
    hs: "482010",
    unit: "pcs",
    umkmDesc:
      "A5 lay-flat thread-sewn notebooks with recycled kraft cover and 100 gsm acid-free paper, shrink-wrapped in master cartons.",
    buyerDesc:
      "Eco-friendly A5 hardcover stationery notebooks with acid-free paper and retail barcode sleeves.",
    umkmPrice: 2.4,
    buyerMin: 2.1,
    buyerMax: 3.2,
    umkmVol: 4000,
    buyerVol: 3000,
    port: "Tanjung Priok",
    buyerCountry: "Canada",
    umkmCerts: "ISO 9001",
    buyerCerts: "ISO 9001",
  },
];

export function sample(sector: string, buyer: boolean): Listing {
  const idx = Math.max(
    0,
    sectors.findIndex((s) => s.id === sector),
  );
  const spec = specs[idx] ?? specs[1];
  return {
    ...empty(spec ? sectors[idx]?.id ?? "agriculture" : "agriculture"),
    product: spec.product,
    description: buyer ? spec.buyerDesc : spec.umkmDesc,
    hs: spec.hs,
    unit: spec.unit,
    price: buyer ? spec.buyerMin : spec.umkmPrice,
    maxPrice: buyer ? spec.buyerMax : spec.umkmPrice,
    volume: buyer ? spec.buyerVol : spec.umkmVol,
    country: buyer ? spec.buyerCountry : "Indonesia",
    port: buyer ? "" : spec.port,
    certifications: buyer ? spec.buyerCerts : spec.umkmCerts,
    checks: buyer ? [] : questions(sector).slice(0, 5),
  };
}
