import guide from "@seed/corpus/guide.json";
import sectors from "@seed/sectors.json";
import markets from "@seed/markets/exports.json";
import { fob, weights } from "@exportara/matching";
import { details, english } from "@/model";

export type AssistantScope = "guide" | "market" | "matching" | "out_of_scope";

export interface AssistantSource {
  id: string;
  title: string;
  checked: string;
  url?: string;
}

export interface AssistantAction {
  label: string;
  href: string;
}

export interface AssistantResult {
  answer: string;
  sources: AssistantSource[];
  suggestedAction?: AssistantAction;
  followUps: string[];
  scope: AssistantScope;
}

export interface ProfileContext {
  role?: "umkm" | "buyer";
  name?: string;
  sector?: string;
  product?: string;
  hs?: string;
  price?: number;
  maxPrice?: number;
  volume?: number;
  unit?: string;
  certifications?: string;
  checksCount?: number;
}

interface TopicEntry {
  id: string;
  scope: Exclude<AssistantScope, "out_of_scope">;
  titleId: string;
  titleEn: string;
  keywords: string[];
  checked: string;
  sourceUrl?: string;
  actionId: AssistantAction;
  actionEn: AssistantAction;
  followUpsId: string[];
  followUpsEn: string[];
  answerId: () => string;
  answerEn: () => string;
}

const CHECKED_DATE = "2026-12-03";

const UNIVERSAL_CHECKS_ID = [
  "Dokumen usaha & pajak",
  "Kode HS 6 digit",
  "Kapasitas produksi bulanan",
  "Perhitungan harga FOB (USD)",
  "Kemasan standar ekspor",
  "Label produk berbahasa Inggris",
];

const UNIVERSAL_CHECKS_EN = [
  "Business & tax registration documents",
  "6-digit HS code confirmation",
  "Monthly supply capacity",
  "FOB price calculation (USD)",
  "Export-grade packaging",
  "English product labelling",
];

const SECTOR_DETAILS_EN: string[][] = [
  ["Ingredients, allergen list & shelf life", "Distribution permit & destination labelling rules"],
  ["Moisture content & quality grade", "Phytosanitary / quarantine documents"],
  ["Timber or rattan origin (e.g. SVLK)", "Crate volume & ISPM-15 wood packaging treatment"],
  ["Fibre composition & sizing chart", "Care labels & dye safety data"],
  ["Drop / impact packaging test", "Material list & relevant safety test results"],
  ["Full INCI ingredient list & specifications", "Safety dossier & product notification/permit"],
  ["Catch/raw material origin & drying process", "Health certificate & quality lab results"],
  [],
];

const MARKET_META: Record<
  string,
  {
    sectorId: string;
    nameId: string;
    nameEn: string;
    aliases: string[];
  }
> = {
  "090111": {
    sectorId: "agriculture",
    nameId: "Kopi hijau (belum disangrai, HS 090111)",
    nameEn: "Green coffee (unroasted, HS 090111)",
    aliases: ["kopi", "coffee", "arabika", "robusta", "090111", "rempah", "teh", "agriculture", "tani"],
  },
  "200899": {
    sectorId: "food",
    nameId: "Olahan buah & pangan kemasan (HS 200899)",
    nameEn: "Prepared fruit & packaged foods (HS 200899)",
    aliases: ["makanan", "minuman", "pangan", "keripik", "buah", "camilan", "food", "beverage", "snack", "200899", "f&b"],
  },
  "940169": {
    sectorId: "furniture",
    nameId: "Kursi & furnitur rangka kayu/rotan (HS 940169)",
    nameEn: "Wooden & rattan frame seating/furniture (HS 940169)",
    aliases: ["furnitur", "furniture", "kursi", "rotan", "rattan", "kayu", "mebel", "wood", "940169"],
  },
  "520852": {
    sectorId: "textiles",
    nameId: "Kain katun cetak / batik & tekstil (HS 520852)",
    nameEn: "Printed cotton woven fabrics / batik & textiles (HS 520852)",
    aliases: ["batik", "tekstil", "textile", "textiles", "kain", "mode", "fashion", "pakaian", "busana", "katun", "520852"],
  },
  "691200": {
    sectorId: "crafts",
    nameId: "Keramik & peralatan rumah tangga/kriya (HS 691200)",
    nameEn: "Ceramic tableware & home crafts (HS 691200)",
    aliases: ["keramik", "ceramic", "ceramics", "kriya", "craft", "crafts", "dekorasi", "vas", "anyaman", "gerabah", "691200"],
  },
  "330129": {
    sectorId: "personal-care",
    nameId: "Minyak atsiri, kosmetik & herbal (HS 330129)",
    nameEn: "Essential oils, personal care & herbal (HS 330129)",
    aliases: ["kosmetik", "herbal", "atsiri", "essential", "oil", "minyak", "skincare", "perawatan", "sabun", "330129"],
  },
  "121221": {
    sectorId: "seafood",
    nameId: "Rumput laut & olahan hasil laut (HS 121221)",
    nameEn: "Seaweed & dried seafood products (HS 121221)",
    aliases: ["laut", "seafood", "rumput", "seaweed", "ikan", "perikanan", "udang", "algae", "121221"],
  },
  "482010": {
    sectorId: "other",
    nameId: "Produk kertas, buku catatan & barang fisik lainnya (HS 482010)",
    nameEn: "Stationery, paper goods & other physical products (HS 482010)",
    aliases: ["kertas", "buku", "alat tulis", "paper", "stationery", "482010"],
  },
};

function formatUsd(usd: number, en: boolean): string {
  const millions = usd / 1_000_000;
  if (millions >= 1) {
    const num = millions.toLocaleString(en ? "en-US" : "id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return en ? `USD ${num}M` : `USD ${num} juta`;
  }
  const thousands = usd / 1_000;
  const num = thousands.toLocaleString(en ? "en-US" : "id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return en ? `USD ${num}K` : `USD ${num} ribu`;
}

function tokenize(input: string): string[] {
  return (
    input
      .toLowerCase()
      .normalize("NFKD")
      .match(/[\p{L}\p{N}&]+/gu) ?? []
  );
}

function detectEnglishQuery(q: string, uiEn: boolean): boolean {
  const tokens = new Set(tokenize(q));
  const enSignals = [
    "what",
    "how",
    "who",
    "where",
    "which",
    "can",
    "does",
    "export",
    "readiness",
    "buyers",
    "supplier",
    "suppliers",
    "price",
    "pricing",
    "score",
    "matching",
    "documents",
    "invoice",
    "sector",
    "sectors",
    "source",
    "sourcing",
    "brief",
  ];
  const idSignals = [
    "apa",
    "bagaimana",
    "siapa",
    "dimana",
    "berapa",
    "cara",
    "apakah",
    "bisa",
    "kesiapan",
    "pembeli",
    "penawaran",
    "harga",
    "sektor",
    "dokumen",
    "langkah",
    "ekspor",
    "syarat",
    "negara",
    "tujuan",
    "daftar",
    "masuk",
  ];
  let enCount = 0;
  let idCount = 0;
  for (const w of enSignals) if (tokens.has(w)) enCount++;
  for (const w of idSignals) if (tokens.has(w)) idCount++;
  if (enCount >= idCount + 2) return true;
  if (idCount >= enCount + 1) return false;
  return uiEn;
}

const TOPICS: TopicEntry[] = [
  {
    id: "guide-overview",
    scope: "guide",
    titleId: "Gambaran & Tiga Langkah Exportara",
    titleEn: "Exportara Overview & Three Steps",
    keywords: [
      "exportara",
      "tentang",
      "fungsi",
      "cara",
      "kerja",
      "langkah",
      "mulai",
      "alur",
      "fitur",
      "platform",
      "aplikasi",
      "website",
      "umkm",
      "about",
      "works",
      "steps",
      "start",
      "overview",
      "what",
      "platform",
    ],
    checked: CHECKED_DATE,
    actionId: { label: "Lihat 3 langkah ekspor", href: "#steps" },
    actionEn: { label: "Explore the 3 steps", href: "#steps" },
    followUpsId: [
      "Sektor produk apa saja yang didukung?",
      "Bagaimana cara menghitung harga FOB?",
      "Apa arti skor kecocokan 0–100?",
    ],
    followUpsEn: [
      "Which product sectors are supported?",
      "How is the FOB export price calculated?",
      "How does the 0–100 matching score work?",
    ],
    answerId: () =>
      "Exportara adalah ruang kerja ekspor dua arah yang menghubungkan UMKM Indonesia (8 sektor produk fisik) dengan pembeli internasional melalui 3 langkah utama:\n" +
      "1. Cek kesiapan & harga FOB — pilih sektor produk, lengkapi daftar periksa kesiapan ekspor, dan hitung estimasi harga FOB dalam USD.\n" +
      "2. Pilih pembeli yang cocok — bandingkan profil produkmu dengan kebutuhan buyer melalui skor kecocokan deterministik (0–100) beserta data pasar ekspor.\n" +
      "3. Ajukan penawaran — susun Specification Sheet serta draf Proforma Invoice berbahasa Inggris, kirim penawaran, dan pantau balasan atau ruang konsultasi buyer di satu tempat.",
    answerEn: () =>
      "Exportara is a two-sided export workspace connecting Indonesian SMEs (across 8 physical product sectors) with international buyers in 3 core steps:\n" +
      "1. Check readiness & FOB price — choose a sector, complete an adaptive readiness checklist, and estimate your FOB unit price in US dollars.\n" +
      "2. Find matching buyers — compare your product against buyer briefs using a transparent 0–100 deterministic score and verified trade data.\n" +
      "3. Send an offer — generate an English Specification Sheet and draft Proforma Invoice, submit a snapshot proposal, and track buyer replies or consultation chats directly in Exportara.",
  },
  {
    id: "guide-readiness",
    scope: "guide",
    titleId: "Kesiapan Ekspor & 8 Sektor Produk",
    titleEn: "Export Readiness & 8 Product Sectors",
    keywords: [
      "kesiapan",
      "siap",
      "sektor",
      "kategori",
      "jenis",
      "produk",
      "daftar",
      "periksa",
      "checklist",
      "syarat",
      "persiapan",
      "readiness",
      "ready",
      "sector",
      "sectors",
      "category",
      "categories",
      "prepare",
    ],
    checked: CHECKED_DATE,
    actionId: { label: "Pilih sektor produkmu", href: "#sectors" },
    actionEn: { label: "Select your product sector", href: "#sectors" },
    followUpsId: [
      "Apa syarat kesiapan ekspor kopi & rempah?",
      "Bagaimana jika sektorku tidak ada di daftar?",
      "Bagaimana cara menghitung harga FOB?",
    ],
    followUpsEn: [
      "What is checked for coffee & spices?",
      "How is the FOB export price calculated?",
      "Can I try a demo account first?",
    ],
    answerId: () => {
      const list = sectors.map((s) => s.label_id).join(", ");
      return (
        `Exportara mendukung 8 sektor produk: ${list}.\n\n` +
        `Setiap UMKM memeriksa 6 kesiapan dasar (${UNIVERSAL_CHECKS_ID.join(", ")}) ditambah 2 pemeriksaan khusus sesuai sektor yang dipilih. Skor kesiapan dihitung langsung dari persentase langkah yang sudah terpenuhi dan menampilkan daftar kekurangan yang perlu dilengkapi. Jika produkmu belum masuk 7 sektor spesifik, pilih "Produk lainnya" untuk memakai daftar periksa umum.`
      );
    },
    answerEn: () => {
      const list = english.join(", ");
      return (
        `Exportara covers 8 physical product sectors: ${list}.\n\n` +
        `Every supplier completes 6 core readiness checks (${UNIVERSAL_CHECKS_EN.join(", ")}) plus sector-specific checks tailored to the category. Your readiness score reflects the proportion of completed steps and highlights exact gaps. If your product falls outside the 7 named sectors, choose "Other products" for the general export checklist.`
      );
    },
  },
  {
    id: "guide-fob",
    scope: "guide",
    titleId: "Perhitungan Harga FOB (USD)",
    titleEn: "FOB Export Price Calculation (USD)",
    keywords: [
      "fob",
      "harga",
      "kalkulator",
      "hitung",
      "biaya",
      "hpp",
      "margin",
      "kurs",
      "usd",
      "dolar",
      "dollar",
      "ongkos",
      "kemasan",
      "price",
      "pricing",
      "cost",
      "calculator",
      "calculate",
      "exchange",
    ],
    checked: CHECKED_DATE,
    actionId: { label: "Mulai cek kesiapan & FOB", href: "/login?role=umkm" },
    actionEn: { label: "Open FOB calculator", href: "/login?role=umkm&lang=en" },
    followUpsId: [
      "Dokumen apa saja yang disiapkan untuk penawaran?",
      "Apa arti skor kecocokan 0–100?",
      "Negara tujuan ekspor terbesar untuk produk Indonesia?",
    ],
    followUpsEn: [
      "What documents are generated for an offer?",
      "How does the 0–100 matching score work?",
      "Top export destination markets from Indonesia?",
    ],
    answerId: () => {
      const sample = fob(45000, 3000, 1200000, 500, 20, 16000);
      return (
        "Harga FOB (Free on Board) adalah harga barang per unit dalam dolar AS (USD) sampai barang dimuat ke kapal di pelabuhan muat asal (mis. Tanjung Priok atau Tanjung Perak).\n\n" +
        "Di modul Kesiapan & FOB Exportara, rumusnya menghitung:\n" +
        "FOB (USD/unit) = (HPP per unit + kemasan ekspor per unit + biaya angkut pelabuhan ÷ jumlah unit) ÷ (1 − margin%) ÷ kurs IDR/USD.\n" +
        `Contoh: HPP Rp45.000, kemasan Rp3.000, angkut Rp1.200.000 untuk 500 unit, margin 20%, kurs Rp16.000 → estimasi FOB sekitar USD ${sample?.toFixed(2)}/unit.`
      );
    },
    answerEn: () => {
      const sample = fob(45000, 3000, 1200000, 500, 20, 16000);
      return (
        "FOB (Free on Board) represents your export price per unit in US dollars up until the goods are loaded onto the vessel at the port of loading.\n\n" +
        "Exportara's mini FOB calculator uses:\n" +
        "FOB (USD/unit) = (Unit production cost + export packaging + local port delivery ÷ quantity) ÷ (1 − margin%) ÷ IDR-to-USD rate.\n" +
        `Example: IDR 45,000 cost + IDR 3,000 packaging + IDR 1,200,000 transport across 500 units at 20% margin and 16,000 IDR/USD → ~USD ${sample?.toFixed(2)}/unit.`
      );
    },
  },
  {
    id: "matching-score",
    scope: "matching",
    titleId: "Skor Pencocokan B2B (5 Komponen Deterministik)",
    titleEn: "B2B Matching Score (5 Deterministic Components)",
    keywords: [
      "skor",
      "kecocokan",
      "cocok",
      "matching",
      "automatching",
      "bobot",
      "poin",
      "rumus",
      "komponen",
      "tfidf",
      "tf-idf",
      "peringkat",
      "rekomendasi",
      "score",
      "match",
      "weights",
      "points",
      "ranking",
      "algorithm",
    ],
    checked: CHECKED_DATE,
    actionId: { label: "Lihat FAQ skor kecocokan", href: "#faq" },
    actionEn: { label: "See matching FAQ", href: "#faq" },
    followUpsId: [
      "Bagaimana aturan kode HS 6 digit di Exportara?",
      "Apa yang terjadi jika satuan kapasitas berbeda?",
      "Bagaimana cara mencoba akun demo UMKM?",
    ],
    followUpsEn: [
      "How do 6-digit HS codes affect matching?",
      "How do international buyers create a brief?",
      "Can I test with a 1-click demo account?",
    ],
    answerId: () =>
      "Skor kecocokan di Exportara (0–100 poin) dihitung secara deterministik—bukan dikarang oleh AI—agar setiap angka transparan dan bisa diaudit dari 5 komponen:\n" +
      `• Kode HS (${weights[0]} poin): 6 digit sama mendapat ${weights[0]} poin penuh; 4 digit pertama sama mendapat 18 poin.\n` +
      `• Deskripsi Produk (${weights[1]} poin): kemiripan teks TF-IDF antara spesifikasi produk dan kebutuhan buyer (disarankan memakai bahasa Inggris).\n` +
      `• Kapasitas vs MOQ (${weights[2]} poin): penuh jika kapasitas bulanan ≥ volume minimum buyer pada satuan yang sama (kg, pcs, m, atau L).\n` +
      `• Sertifikasi (${weights[3]} poin): proporsi sertifikat yang diminta buyer yang sudah dimiliki UMKM (beserta daftar sertifikat yang masih kurang).\n` +
      `• Harga FOB (${weights[4]} poin): penuh jika harga masuk rentang anggaran buyer pada satuan yang sama.`,
    answerEn: () =>
      "Exportara's 0–100 matching score is 100% deterministic—never guessed by AI—summing five explainable components:\n" +
      `• HS Code (${weights[0]} pts): exact 6-digit match earns ${weights[0]} pts; matching first 4 digits earns 18 pts.\n` +
      `• Product Description (${weights[1]} pts): symmetric TF-IDF cosine similarity between supplier specs and buyer brief (English recommended).\n` +
      `• Supply Capacity vs MOQ (${weights[2]} pts): full points when monthly capacity meets or exceeds buyer MOQ in the same unit (kg, pcs, m, or L).\n` +
      `• Certifications (${weights[3]} pts): share of buyer-requested certificates held by the supplier, explicitly listing any missing ones.\n` +
      `• FOB Price (${weights[4]} pts): full points when supplier price overlaps the buyer's target range in matching units.`,
  },
  {
    id: "guide-hs",
    scope: "guide",
    titleId: "Kode HS 6 Digit",
    titleEn: "6-Digit HS Classification",
    keywords: [
      "hs",
      "kode",
      "klasifikasi",
      "digit",
      "btki",
      "harmonized",
      "code",
      "codes",
      "classification",
    ],
    checked: CHECKED_DATE,
    actionId: { label: "Buka Panduan Ekspor", href: "/panduan" },
    actionEn: { label: "Open Export Guide", href: "/panduan" },
    followUpsId: [
      "Negara tujuan ekspor terbesar berdasarkan kode HS?",
      "Apa arti skor kecocokan 0–100?",
      "Dokumen apa saja yang disiapkan di Exportara?",
    ],
    followUpsEn: [
      "Top export markets by HS code?",
      "How does the 0–100 matching score work?",
      "What export documents does Exportara prepare?",
    ],
    answerId: () =>
      "Di Exportara, profil produk dan kebutuhan buyer menggunakan kode HS 6 digit (Harmonized System internasional) sebagai acuan utama pencocokan (bobot terbesar: 30 dari 100 poin) serta data Intelijen Pasar.\n\n" +
      "Jika 6 digit sama persis dengan kebutuhan buyer, kamu mendapat 30 poin; jika 4 digit pertama (pos/heading) sama, mendapat 18 poin. Contoh kode HS di data pasar Exportara: 090111 (kopi hijau), 940169 (kursi rangka kayu), 520852 (kain katun cetak/batik), 691200 (keramik), 330129 (minyak atsiri), dan 121221 (rumput laut). Catatan: Exportara adalah alat persiapan; penetapan klasifikasi kepabeanan resmi tetap mengacu pada BTKI / Bea Cukai.",
    answerEn: () =>
      "Exportara uses international 6-digit HS (Harmonized System) codes to anchor both B2B matching (worth 30 out of 100 points) and Market Intelligence data.\n\n" +
      "An exact 6-digit match earns 30 points, while a 4-digit heading match earns 18 points. Examples included in Exportara's market dataset include 090111 (green coffee), 940169 (wooden seating), 520852 (printed cotton/batik), 691200 (ceramics), 330129 (essential oils), and 121221 (seaweed). Note: Exportara provides readiness guidance and does not issue binding customs tariff rulings.",
  },
  {
    id: "guide-documents",
    scope: "guide",
    titleId: "Pusat Dokumen & Pengiriman Penawaran",
    titleEn: "Document Center & Closed-Loop Offers",
    keywords: [
      "dokumen",
      "spec",
      "sheet",
      "spesifikasi",
      "proforma",
      "invoice",
      "faktur",
      "pdf",
      "cetak",
      "penawaran",
      "proposal",
      "kirim",
      "sampel",
      "konsultasi",
      "document",
      "documents",
      "offer",
      "offers",
      "quotation",
      "sample",
    ],
    checked: CHECKED_DATE,
    actionId: { label: "Pelajari alur penawaran", href: "/panduan" },
    actionEn: { label: "Read the export guide", href: "/panduan" },
    followUpsId: [
      "Siapa saja yang bisa membalas penawaran saya?",
      "Bagaimana cara menghitung harga FOB?",
      "Bagaimana cara mencoba akun demo?",
    ],
    followUpsEn: [
      "Who can reply to submitted offers?",
      "How is the FOB export price calculated?",
      "How do buyers review incoming proposals?",
    ],
    answerId: () =>
      "Sebelum mengirim penawaran ke buyer, Pusat Dokumen di Exportara membantu UMKM menyusun dua dokumen standar berbahasa Inggris dari profil produk:\n" +
      "• Specification Sheet — merangkum kode HS, deskripsi, kapasitas, satuan, sertifikasi, kemasan, dan pelabuhan muat.\n" +
      "• Draf Proforma Invoice — mencantumkan penerima (buyer), kuantitas pesanan, harga satuan FOB (USD), serta nilai total, siap dicetak atau disimpan sebagai PDF.\n\n" +
      "Saat penawaran dikirim, sistem menyimpan snapshot spesifikasi sehingga data yang ditinjau buyer tetap konsisten, lalu kamu dapat berdiskusi lewat ruang Konsultasi (chat) dan memantau status balasan atau permintaan sampel.",
    answerEn: () =>
      "Exportara's Document Center generates two standard English trade documents directly from your product profile:\n" +
      "• Specification Sheet — detailing HS code, product specs, monthly capacity, certifications, and loading port.\n" +
      "• Draft Proforma Invoice — populated with buyer details, order quantity, FOB unit price (USD), and total amount, ready to print or save as PDF.\n\n" +
      "When you submit an offer, Exportara locks a specification snapshot so the buyer reviews the exact terms sent, and both sides can follow up via built-in B2B Consultation chat and status updates.",
  },
  {
    id: "guide-certification-capacity",
    scope: "guide",
    titleId: "Sertifikasi, Kapasitas & MOQ",
    titleEn: "Certifications, Supply Capacity & MOQ",
    keywords: [
      "sertifikat",
      "sertifikasi",
      "halal",
      "svlk",
      "bpom",
      "haccp",
      "iso",
      "organik",
      "kapasitas",
      "moq",
      "volume",
      "satuan",
      "minimum",
      "certificate",
      "certification",
      "certifications",
      "capacity",
      "unit",
      "units",
    ],
    checked: CHECKED_DATE,
    actionId: { label: "Cek kesiapan produkmu", href: "/login?role=umkm" },
    actionEn: { label: "Check product readiness", href: "/login?role=umkm&lang=en" },
    followUpsId: [
      "Apa arti skor kecocokan 0–100?",
      "Apa syarat kesiapan ekspor furnitur & kerajinan?",
      "Bagaimana cara menghitung harga FOB?",
    ],
    followUpsEn: [
      "How does the 0–100 matching score work?",
      "What sectors are supported?",
      "How is FOB price calculated?",
    ],
    answerId: () =>
      "Kapasitas & Sertifikasi masing-masing menyumbang 20 poin pada skor kecocokan Exportara:\n" +
      "• Kapasitas vs MOQ: Masukkan kapasitas pasok bulanan dengan satuan standar (`kg`, `pcs`, `m`, atau `L`). Pastikan satuannya sama dengan permintaan buyer agar kapasitas dan harga dapat dibandingkan secara akurat.\n" +
      "• Sertifikasi: Cantumkan sertifikat yang sudah dimiliki (mis. Halal, HACCP, ISO 22000, SVLK untuk kayu, COA/MSDS, dll. dipisahkan koma). Sistem otomatis menandai sertifikat mana yang masih kurang untuk tiap buyer. Pastikan syarat akhir selalu dikonfirmasi ke buyer dan otoritas negara tujuan.",
    answerEn: () =>
      "Supply Capacity and Certifications each account for 20 points in Exportara's matching score:\n" +
      "• Capacity vs MOQ: Record monthly supply capacity using a standard unit (`kg`, `pcs`, `m`, or `L`). Units must match the buyer brief so capacity and FOB price comparisons remain accurate.\n" +
      "• Certifications: List held certificates separated by commas (e.g. HACCP, Halal, ISO, SVLK for timber,Organic). Exportara highlights any missing certificates per buyer so you know what to prepare before pitching.",
  },
  {
    id: "guide-buyers",
    scope: "guide",
    titleId: "Portal Pembeli Internasional (For Buyers)",
    titleEn: "International Buyer Portal & Sourcing Briefs",
    keywords: [
      "buyer",
      "buyers",
      "pembeli",
      "importir",
      "importer",
      "sourcing",
      "source",
      "brief",
      "internasional",
      "international",
      "balasan",
      "referensi",
      "simulasi",
      "registered",
    ],
    checked: CHECKED_DATE,
    actionId: { label: "Create a buyer brief", href: "/login?role=buyer" },
    actionEn: { label: "Create a buyer brief", href: "/login?role=buyer&lang=en" },
    followUpsId: [
      "Bagaimana sistem mencocokkan UMKM dengan buyer?",
      "Apakah saya bisa mencoba akun demo terlebih dahulu?",
      "Negara mana saja tujuan ekspor terbesar?",
    ],
    followUpsEn: [
      "How does the 0–100 matching score work?",
      "Can I try a 1-click buyer demo first?",
      "Which Indonesian sectors can I source?",
    ],
    answerId: () =>
      "Untuk pembeli internasional (importir), Exportara menyediakan Portal Buyer khusus berbahasa Inggris (`/buyer`):\n" +
      "• Buat Buyer Brief — tentukan sektor komoditas, kode HS 6 digit, MOQ & satuan, rentang harga target FOB (USD), serta sertifikasi yang dibutuhkan.\n" +
      "• Rekomendasi Pemasok & Katalog UMKM — lihat peringkat kecocokan pemasok Indonesia secara transparan beserta rincian 5 komponen.\n" +
      "• Kelola Penawaran & Konsultasi — terima penawaran masuk (lengkap dengan snapshot spesifikasi), buka ruang chat konsultasi, minta sampel, atau setujui kesepakatan.\n" +
      "Catatan transparansi: Akun buyer terdaftar membalas langsung di aplikasi, sedangkan profil buyer referensi dari dataset ditandai jelas sebagai referensi/simulasi.",
    answerEn: () =>
      "International buyers have a dedicated English workspace in Exportara (`/buyer`):\n" +
      "• Create a Buyer Brief — specify your target product, 6-digit HS code, required volume (MOQ & unit), target FOB USD price range, and mandatory certifications.\n" +
      "• Ranked Indonesian Suppliers — review matched Indonesian SMEs with a transparent 5-part 0–100 score breakdown.\n" +
      "• Incoming Proposals & Consultation Chat — inspect immutable offer snapshots, message suppliers in B2B consultation rooms, request samples, and confirm deals. Registered accounts reply live, while curated reference profiles are transparently labelled.",
  },
  {
    id: "guide-demo-access",
    scope: "guide",
    titleId: "Akses Gratis & Mode Demo 1-Klik",
    titleEn: "Free Exploration & 1-Click Demo Mode",
    keywords: [
      "daftar",
      "masuk",
      "login",
      "akun",
      "demo",
      "coba",
      "gratis",
      "biaya",
      "registrasi",
      "register",
      "try",
      "free",
      "account",
      "sign",
    ],
    checked: CHECKED_DATE,
    actionId: { label: "Masuk / Coba Mode Demo", href: "/login?role=umkm" },
    actionEn: { label: "Log in / Try 1-Click Demo", href: "/login?role=umkm&lang=en" },
    followUpsId: [
      "Apa saja 3 langkah utama di dalam dashboard UMKM?",
      "Apakah Exportara memungut komisi transaksi?",
      "Sektor produk apa saja yang tersedia?",
    ],
    followUpsEn: [
      "What are the 3 core steps inside Exportara?",
      "Is Exportara a checkout marketplace?",
      "Which product sectors are available?",
    ],
    answerId: () =>
      "Kamu bisa menjelajahi langkah ekspor, 8 sektor produk, panduan, dan galeri kegiatan secara langsung tanpa mendaftar.\n\n" +
      "Untuk mencoba fitur penuh (simpan profil produk, kalkulator FOB, rekomendasi buyer, cetak draf Proforma Invoice, dan ruang chat konsultasi), klik tombol Masuk lalu buat akun gratis atau gunakan fitur Demo 1-Klik (tersedia untuk peran UMKM maupun Buyer per sektor) agar langsung masuk ke ruang kerja dengan contoh data siap pakai.",
    answerEn: () =>
      "You can explore the export steps, 8 product sectors, export guide, and activity gallery right here without signing up.\n\n" +
      "To test the full workspace (readiness checklist, FOB calculator, B2B matching, English spec sheet & proforma invoice PDF, and consultation chat), open Log in and either create an account or launch the 1-Click Demo for either Supplier (UMKM) or Buyer roles.",
  },
  {
    id: "guide-boundaries",
    scope: "guide",
    titleId: "Batasan Layanan Exportara (Non-Marketplace)",
    titleEn: "Platform Scope & Honest Boundaries",
    keywords: [
      "marketplace",
      "bayar",
      "pembayaran",
      "checkout",
      "keranjang",
      "komisi",
      "rekening",
      "pajak",
      "bea",
      "cukai",
      "hukum",
      "pengiriman",
      "logistik",
      "kontainer",
      "payment",
      "customs",
      "legal",
      "tax",
      "checkout",
      "shipping",
      "freight",
    ],
    checked: CHECKED_DATE,
    actionId: { label: "Baca Tentang Exportara", href: "/tentang" },
    actionEn: { label: "About Exportara", href: "/tentang" },
    followUpsId: [
      "Bagaimana alur kirim penawaran di Exportara?",
      "Dokumen apa yang bisa dibuat di Exportara?",
      "Bagaimana cara menghitung harga FOB?",
    ],
    followUpsEn: [
      "What documents does Exportara generate?",
      "How does B2B matching work?",
      "How is FOB price calculated?",
    ],
    answerId: () =>
      "Exportara dirancang sebagai ruang kerja persiapan dan pencocokan ekspor B2B, bukan marketplace ritel:\n" +
      "• Tidak ada keranjang belanja, checkout, atau pemrosesan pembayaran di dalam aplikasi—transaksi pembayaran dan pengapalan disepakati langsung antara UMKM dan buyer setelah penawaran cocok.\n" +
      "• Panduan kesiapan, kode HS, dan draf dokumen (Spec Sheet & Proforma Invoice) merupakan alat bantu persiapan awal, bukan nasihat hukum, pajak, atau jaminan kelulusan bea cukai resmi.",
    answerEn: () =>
      "Exportara is a B2B export readiness and matching workspace, not a transactional marketplace:\n" +
      "• There is no shopping cart, checkout, or payment gateway—payment terms and freight bookings are finalized directly between supplier and buyer once an offer aligns.\n" +
      "• Readiness checklists, HS references, and draft documents (Spec Sheet & Proforma Invoice) serve as preparation tools, not formal legal, tax, or customs brokerage guarantees.",
  },
];

function matchSectorChecklist(tokens: Set<string>, en: boolean): AssistantResult | null {
  const sectorSignals = [
    "syarat",
    "kesiapan",
    "cek",
    "periksa",
    "checklist",
    "persiapan",
    "kemasan",
    "sertifikat",
    "dokumen",
    "readiness",
    "check",
    "checks",
    "requirements",
    "prepare",
    "packaging",
  ];
  const wantsMarket =
    tokens.has("negara") ||
    tokens.has("pasar") ||
    tokens.has("tujuan") ||
    tokens.has("comtrade") ||
    tokens.has("nilai") ||
    tokens.has("market") ||
    tokens.has("markets") ||
    tokens.has("destination") ||
    tokens.has("destinations") ||
    tokens.has("country") ||
    tokens.has("countries");
  if (wantsMarket) return null;

  const hasChecklistSignal = sectorSignals.some((w) => tokens.has(w));
  if (!hasChecklistSignal) return null;

  for (const [, meta] of Object.entries(MARKET_META)) {
    if (meta.aliases.some((a) => tokens.has(a))) {
      const idx = sectors.findIndex((s) => s.id === meta.sectorId);
      if (idx < 0) continue;
      const sector = sectors[idx];
      const extraId = details[idx] ?? [];
      const extraEn = SECTOR_DETAILS_EN[idx] ?? [];
      const answer = en
        ? `For ${english[idx]}, Exportara checks the 6 universal readiness items (${UNIVERSAL_CHECKS_EN.join(", ")})` +
          (extraEn.length
            ? ` plus sector-specific requirements:\n• ${extraEn.join("\n• ")}`
            : " using the general physical-product checklist.")
        : `Untuk sektor ${sector.name_id}, Exportara memeriksa 6 langkah kesiapan dasar (${UNIVERSAL_CHECKS_ID.join(", ")})` +
          (extraId.length
            ? ` ditambah pemeriksaan khusus sektor ini:\n• ${extraId.join("\n• ")}`
            : " menggunakan daftar periksa umum produk fisik.");
      return {
        answer,
        sources: [
          {
            id: `sector-${sector.id}`,
            title: en ? `Readiness Checklist · ${english[idx]}` : `Daftar Kesiapan · ${sector.label_id}`,
            checked: CHECKED_DATE,
          },
        ],
        suggestedAction: {
          label: en ? `Start with ${english[idx]}` : `Cek kesiapan ${sector.label_id}`,
          href: `/login?role=umkm&sector=${sector.id}`,
        },
        followUps: en
          ? [
              `Top export markets for ${english[idx]}?`,
              "How is the FOB export price calculated?",
              "How does the 0–100 matching score work?",
            ]
          : [
              `Negara tujuan ekspor terbesar untuk ${sector.label_id}?`,
              "Bagaimana cara menghitung harga FOB?",
              "Apa arti skor kecocokan 0–100?",
            ],
        scope: "guide",
      };
    }
  }
  return null;
}

function matchMarketIntelligence(q: string, tokens: Set<string>, en: boolean): AssistantResult | null {
  const marketKeywords = [
    "pasar",
    "negara",
    "tujuan",
    "intelijen",
    "statistik",
    "nilai",
    "comtrade",
    "ekspor",
    "terbesar",
    "utama",
    "market",
    "markets",
    "country",
    "countries",
    "destination",
    "destinations",
    "trade",
    "top",
    "demand",
  ];
  const specificMarketSignal = [
    "pasar",
    "negara",
    "tujuan",
    "intelijen",
    "statistik",
    "comtrade",
    "terbesar",
    "market",
    "markets",
    "country",
    "countries",
    "destination",
    "destinations",
  ].some((w) => tokens.has(w));

  let matchedCode: string | null = null;
  for (const [code, meta] of Object.entries(MARKET_META)) {
    if (q.includes(code) || meta.aliases.some((a) => tokens.has(a))) {
      matchedCode = code;
      break;
    }
  }

  // Trigger market answer either when asking explicitly about markets/destinations,
  // or when querying a specific 6-digit HS code from the market dataset.
  if (!specificMarketSignal && !(matchedCode && q.includes(matchedCode))) {
    // Also check if user just typed a commodity name + general market words
    if (!(matchedCode && marketKeywords.filter((w) => tokens.has(w)).length >= 2)) {
      return null;
    }
  }

  if (matchedCode) {
    const row = markets.find((m) => m.code === matchedCode);
    const meta = MARKET_META[matchedCode];
    if (row && meta) {
      const topList = row.partners
        .map((p, i) => `${i + 1}. ${p.name} (${formatUsd(p.usd, en)})`)
        .join("\n");
      const answer = en
        ? `Based on Exportara's Market Intelligence dataset (UN Comtrade ${row.year}) for ${meta.nameEn}, Indonesia's top 5 export destinations are:\n${topList}\n\nInside the workspace, you can compare these destination markets alongside buyer briefs using HS ${row.code}.`
        : `Berdasarkan modul Intelijen Pasar Exportara (data UN Comtrade ${row.year}) untuk ${meta.nameId}, 5 negara tujuan ekspor terbesar dari Indonesia adalah:\n${topList}\n\nDi ruang kerja Exportara, data pasar HS ${row.code} ini membantu menentukan negara tujuan sebelum memilih pembeli.`;
      return {
        answer,
        sources: [
          {
            id: `market-${row.code}`,
            title: `UN Comtrade ${row.year} · HS ${row.code}`,
            checked: row.checked,
            url: row.source,
          },
        ],
        suggestedAction: {
          label: en ? "Explore sector & markets" : "Coba di ruang kerja UMKM",
          href: `/login?role=umkm&sector=${meta.sectorId}`,
        },
        followUps: en
          ? [
              "What readiness checks apply to this sector?",
              "How does the 0–100 matching score work?",
              "How is the FOB export price calculated?",
            ]
          : [
              "Apa syarat kesiapan ekspor untuk sektor ini?",
              "Apa arti skor kecocokan 0–100?",
              "Bagaimana cara menghitung harga FOB?",
            ],
        scope: "market",
      };
    }
  }

  if (specificMarketSignal) {
    const highlights = ["090111", "940169", "121221", "330129"]
      .map((code) => {
        const row = markets.find((m) => m.code === code)!;
        const meta = MARKET_META[code];
        const top = row.partners[0];
        return en
          ? `• ${meta.nameEn}: #1 ${top.name} (${formatUsd(top.usd, true)})`
          : `• ${meta.nameId}: #1 ${top.name} (${formatUsd(top.usd, false)})`;
      })
      .join("\n");

    return {
      answer: en
        ? `Exportara's Market Intelligence module includes verified UN Comtrade (2024) trade figures across 8 representative 6-digit HS codes, showing the top 5 destination countries for each sector. Highlights:\n${highlights}\n\nAsk me about a specific product (coffee, furniture, batik, ceramics, food, essential oils, or seaweed) to see its top 5 markets.`
        : `Modul Intelijen Pasar Exportara memuat data ekspor Indonesia terverifikasi dari UN Comtrade (2024) untuk 8 kode HS unggulan lengkap dengan 5 negara tujuan terbesarnya. Contoh pasar utama:\n${highlights}\n\nSebutkan komoditas tertentu (mis. kopi, furnitur, batik, keramik, makanan, minyak atsiri, atau rumput laut) untuk melihat rincian 5 negara tujuannya.`,
      sources: [
        {
          id: "market-comtrade-2024",
          title: "UN Comtrade 2024 · Intelijen Pasar Exportara",
          checked: CHECKED_DATE,
        },
      ],
      suggestedAction: {
        label: en ? "Select a product sector" : "Lihat 8 sektor produk",
        href: "#sectors",
      },
      followUps: en
        ? [
            "Top 5 export markets for Indonesian coffee?",
            "Top 5 export markets for wooden furniture?",
            "How does 6-digit HS matching work?",
          ]
        : [
            "5 negara tujuan ekspor kopi terbesar?",
            "5 negara tujuan ekspor furnitur kayu?",
            "Bagaimana aturan kode HS 6 digit?",
          ],
      scope: "market",
    };
  }

  return null;
}

function matchGreeting(tokens: Set<string>, en: boolean): AssistantResult | null {
  const greetings = ["halo", "hai", "hi", "hello", "hey", "pagi", "siang", "sore", "malam", "assalamualaikum", "permisi", "bantu", "help"];
  if (tokens.size <= 4 && [...tokens].some((t) => greetings.includes(t))) {
    return {
      answer: en
        ? "Hello! I'm the Exportara Assistant. I can explain how our 3 export steps work, readiness checklists across 8 SME sectors, FOB USD price calculation, the 0–100 B2B matching score, UN Comtrade 2024 destination markets, or how international buyers submit sourcing briefs."
        : "Halo! Saya Asisten Ekspor Exportara. Saya siap membantu menjelaskan 3 langkah ekspor UMKM, daftar kesiapan di 8 sektor produk, cara hitung harga FOB (USD), rincian skor kecocokan 0–100, data negara tujuan ekspor (UN Comtrade 2024), hingga panduan buyer internasional.",
      sources: [
        {
          id: "guide-welcome",
          title: en ? "Exportara Export Guide" : "Panduan Ekspor Exportara",
          checked: CHECKED_DATE,
        },
      ],
      suggestedAction: {
        label: en ? "Explore the 3 steps" : "Pelajari 3 langkah ekspor",
        href: "#steps",
      },
      followUps: en
        ? [
            "How do the 3 export steps work?",
            "Which 8 sectors are supported?",
            "How is the FOB export price calculated?",
          ]
        : [
            "Bagaimana cara kerja 3 langkah Exportara?",
            "Sektor produk apa saja yang didukung?",
            "Bagaimana cara menghitung harga FOB?",
          ],
      scope: "guide",
    };
  }
  return null;
}

function buildSystemRules(en: boolean, sourceTitle: string, baseFacts: string): string {
  return en
    ? `You are the official Exportara Assistant on the Exportara website (a two-sided B2B export readiness & matching workspace for Indonesian SMEs across 8 physical product sectors and international buyers).
Rules:
1. Answer concisely and clearly in English (max 4 short sentences or clean bullet points) strictly grounded in the verified Exportara facts below.
2. Never invent HS codes, trade statistics, buyer names, or legal/tax/customs guarantees.
3. Never claim the 0-100 matching score is generated by AI (it is deterministic: HS 30, TF-IDF description 20, capacity 20, certifications 20, FOB price 10).
4. Exportara is NOT a checkout/payment marketplace.

Verified Facts (${sourceTitle}):
${baseFacts}`
    : `Kamu adalah Asisten Exportara resmi di website Exportara (ruang kerja kesiapan & pencocokan ekspor B2B dua arah untuk UMKM Indonesia di 8 sektor produk fisik dan pembeli internasional).
Aturan wajib:
1. Jawab secara ringkas, ramah, dan akurat dalam Bahasa Indonesia (maksimal 4 kalimat pendek atau poin ringkas) HANYA berdasarkan fakta terverifikasi di bawah.
2. Jangan pernah mengarang kode HS, angka statistik, nama buyer, atau memberi jaminan hukum/pajak/bea cukai.
3. Jangan menyebut skor kecocokan 0-100 sebagai skor AI (skor dihitung deterministik: Kode HS 30, Deskripsi TF-IDF 20, Kapasitas 20, Sertifikasi 20, Harga FOB 10).
4. Exportara BUKAN marketplace pembayaran/checkout.

Fakta Terverifikasi (${sourceTitle}):
${baseFacts}`;
}

async function maybeRefineWithAI(
  question: string,
  en: boolean,
  baseAnswer: string,
  sourceTitle: string,
): Promise<string> {
  const provider = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  const geminiKey = (
    process.env.GEMINI_API_KEY ||
    (provider === "gemini" ? process.env.AI_API_KEY : "") ||
    ""
  ).trim();
  const groqKey = (process.env.GROQ_API_KEY || "").trim();
  const openaiKey = (
    process.env.OPENAI_API_KEY ||
    (provider !== "gemini" ? process.env.AI_API_KEY : "") ||
    groqKey ||
    ""
  ).trim();
  const ollamaModel = (process.env.OLLAMA_MODEL || "").trim();

  const systemPrompt = buildSystemRules(en, sourceTitle, baseAnswer);

  // 1. Google Gemini API (.env: GEMINI_API_KEY, GEMINI_MODEL)
  if (geminiKey) {
    try {
      const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(7500),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: question }] }],
          generationConfig: { temperature: 0.25, maxOutputTokens: 360 },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p?.text || "")
          .join("")
          .trim();
        if (text && text.length >= 20 && text.length <= 1100) return text;
      }
    } catch {
      /* Fall back cleanly to deterministic verified answer */
    }
  }

  // 2. OpenAI / Groq / OpenRouter compatible API (.env: AI_API_KEY / GROQ_API_KEY, AI_BASE_URL, AI_MODEL)
  if (openaiKey) {
    try {
      const baseUrl = (
        process.env.AI_BASE_URL ||
        (groqKey && !process.env.OPENAI_API_KEY
          ? "https://api.groq.com/openai/v1"
          : "https://api.openai.com/v1")
      )
        .trim()
        .replace(/\/$/, "");
      const model = (
        process.env.AI_MODEL ||
        (groqKey && !process.env.OPENAI_API_KEY ? "llama-3.3-70b-versatile" : "gpt-4o-mini")
      ).trim();
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: AbortSignal.timeout(7500),
        body: JSON.stringify({
          model,
          temperature: 0.25,
          max_tokens: 360,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: question },
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text && text.length >= 20 && text.length <= 1100) return text;
      }
    } catch {
      /* Fall back cleanly to deterministic verified answer */
    }
  }

  // 3. Local Ollama (.env: OLLAMA_MODEL)
  if (ollamaModel) {
    try {
      const response = await fetch("http://127.0.0.1:11434/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(5500),
        body: JSON.stringify({
          model: ollamaModel,
          stream: false,
          prompt: `${systemPrompt}\n\nQuestion: ${question}`,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        const text = typeof data?.response === "string" ? data.response.trim() : "";
        if (text.length >= 20 && text.length <= 1100) return text;
      }
    } catch {
      /* Deterministic verified corpus remains active offline. */
    }
  }

  return baseAnswer;
}

export async function answerExportQuestion(
  rawQuestion: string,
  options: { uiEn?: boolean; profile?: ProfileContext | null } = {},
): Promise<AssistantResult> {
  const q = rawQuestion.trim();
  const en = detectEnglishQuery(q, Boolean(options.uiEn));
  const tokenList = tokenize(q);
  const tokens = new Set(tokenList);

  // 1. Friendly greeting / onboarding
  const greeted = matchGreeting(tokens, en);
  if (greeted) return greeted;

  // 2. Market intelligence (UN Comtrade 2024 verified trade data)
  const marketHit = matchMarketIntelligence(q.toLowerCase(), tokens, en);
  if (marketHit) {
    marketHit.answer = await maybeRefineWithAI(
      q,
      en,
      marketHit.answer,
      marketHit.sources[0]?.title || "UN Comtrade 2024",
    );
    return marketHit;
  }

  // 3. Sector-specific readiness checklist
  const sectorHit = matchSectorChecklist(tokens, en);
  if (sectorHit) {
    sectorHit.answer = await maybeRefineWithAI(
      q,
      en,
      sectorHit.answer,
      sectorHit.sources[0]?.title || "Sector Readiness",
    );
    return sectorHit;
  }

  // 4. Score against curated Exportara topics + seed corpus (guide.json)
  const scoredTopics = TOPICS.map((topic) => {
    let score = 0;
    for (const kw of topic.keywords) {
      if (tokens.has(kw)) score += 2;
      else if (kw.length >= 5 && q.toLowerCase().includes(kw)) score += 1;
    }
    return { topic, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  // Also check seed/corpus/guide.json direct keyword hits
  const corpusCandidates = guide
    .map(([title, terms, text]) => ({
      title,
      text,
      score: terms.split(" ").filter((x) => tokens.has(x)).length,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scoredTopics.length > 0) {
    const best = scoredTopics[0].topic;
    let answer = en ? best.answerEn() : best.answerId();

    // Enrich slightly if user has an active workspace profile session
    if (options.profile?.product && !en && best.id === "guide-readiness") {
      answer += `\n\nProfil aktifmu saat ini tercatat untuk produk "${options.profile.product}"${options.profile.hs ? ` (HS ${options.profile.hs})` : ""}.`;
    }

    const title = en ? best.titleEn : best.titleId;
    answer = await maybeRefineWithAI(q, en, answer, title);

    return {
      answer,
      sources: [
        {
          id: best.id,
          title: (en ? "Exportara Guide · " : "Panduan Exportara · ") + title,
          checked: best.checked,
          ...(best.sourceUrl ? { url: best.sourceUrl } : {}),
        },
      ],
      suggestedAction: en ? best.actionEn : best.actionId,
      followUps: en ? best.followUpsEn : best.followUpsId,
      scope: best.scope,
    };
  }

  if (corpusCandidates.length > 0) {
    const c = corpusCandidates[0];
    return {
      answer: c.text,
      sources: [
        {
          id: "corpus-" + c.title.toLowerCase().replace(/\s+/g, "-"),
          title: "Panduan Exportara · " + c.title,
          checked: CHECKED_DATE,
        },
      ],
      suggestedAction: {
        label: en ? "Open Export Guide" : "Buka Panduan Ekspor",
        href: "/panduan",
      },
      followUps: en
        ? [
            "How do the 3 export steps work?",
            "How is the FOB export price calculated?",
            "How does the 0–100 matching score work?",
          ]
        : [
            "Bagaimana cara kerja 3 langkah Exportara?",
            "Bagaimana cara menghitung harga FOB?",
            "Apa arti skor kecocokan 0–100?",
          ],
      scope: "guide",
    };
  }

  // 5. Out-of-scope response (strict adherence to product-overview.md & technical.md §5.1)
  return {
    answer: en
      ? "That topic is outside Exportara's export guide. I strictly assist with Exportara's features and export preparation: SME readiness across 8 sectors, 6-digit HS codes, FOB USD pricing, the 0–100 B2B matching score, UN Comtrade 2024 destination markets, and export documents (Spec Sheet & Proforma Invoice)."
      : "Topik tersebut berada di luar cakupan panduan Exportara. Saya khusus membantu seputar fungsi Exportara dan persiapan ekspor: cek kesiapan UMKM di 8 sektor produk, kode HS 6 digit, perhitungan harga FOB (USD), skor kecocokan B2B (0–100), data pasar UN Comtrade 2024, serta dokumen Spec Sheet & Proforma Invoice.",
    sources: [
      {
        id: "guide-scope",
        title: en ? "Exportara Assistant Scope" : "Cakupan Asisten Exportara",
        checked: CHECKED_DATE,
      },
    ],
    suggestedAction: {
      label: en ? "View Export Guide" : "Lihat Panduan Ekspor",
      href: "/panduan",
    },
    followUps: en
      ? [
          "How do the 3 export steps work?",
          "Top export markets for Indonesian coffee?",
          "How does the 0–100 matching score work?",
        ]
      : [
          "Bagaimana cara kerja 3 langkah Exportara?",
          "5 negara tujuan ekspor kopi terbesar?",
          "Apa arti skor kecocokan 0–100?",
        ],
    scope: "out_of_scope",
  };
}
