export function exportSteps(en: boolean) {
  const titles = en
    ? [
        "Check your export\nreadiness.",
        "Find buyers\nwho fit.",
        "Send an offer.\nTrack the reply.",
      ]
    : [
        "Cek kesiapan\nusahamu.",
        "Temukan pembeli\nyang cocok.",
        "Kirim penawaran.\nLihat balasannya.",
      ];
  const descriptions = en
    ? [
        "Choose a sector, answer questions about your product and estimate your export price in US dollars.",
        "Compare the buyer’s requirements with your product, supply capacity and price.",
        "Send your specification and draft proforma invoice in English. Buyers reply in EXPORTARA.",
      ]
    : [
        "Pilih sektor, jawab pertanyaan tentang produkmu, lalu hitung harga ekspor dalam dolar AS.",
        "Bandingkan kebutuhan pembeli dengan spesifikasi produk, kapasitas, dan hargamu.",
        "Kirim spesifikasi dan draf faktur proforma berbahasa Inggris. Pembeli bisa membalas di EXPORTARA.",
      ];
  return { titles, descriptions };
}
