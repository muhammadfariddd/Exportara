export const activities = [
  {
    slug: "penyortiran-kopi", image: "/images/landing/coffee.webp", width: 760, height: 502,
    id: { title: "Penyortiran kopi", alt: "Tangan memeriksa biji kopi di atas karung.", description: "Sebelum dikemas, biji kopi diperiksa untuk memisahkan biji yang rusak. Hasil sortasi membantu pemasok menjelaskan mutu kopi yang ditawarkan kepada pembeli." },
    en: { title: "Sorting coffee", alt: "Hands inspecting coffee beans over a sack.", description: "Before packing, the beans are inspected and damaged ones are set aside. Sorting helps suppliers describe the quality of the coffee they offer to buyers." },
  },
  {
    slug: "pengerjaan-batik", image: "/images/landing/batik.webp", width: 760, height: 502,
    id: { title: "Pengerjaan batik", alt: "Tangan perajin mengerjakan pola pada kain batik biru.", description: "Perajin mengikuti garis motif pada kain. Foto jarak dekat membantu pembeli melihat detail pola dan pengerjaan yang sulit dinilai dari ukuran kain saja." },
    en: { title: "Making batik", alt: "An artisan working on the pattern of a blue batik cloth.", description: "The artisan follows the lines of the motif across the cloth. A close-up lets buyers see details in the pattern and workmanship that fabric dimensions alone cannot convey." },
  },
  {
    slug: "pengemasan-keramik", image: "/images/landing/ceramics.webp", width: 760, height: 502,
    id: { title: "Pengemasan keramik", alt: "Vas keramik diberi bantalan serutan kayu di dalam peti.", description: "Serutan kayu mengisi ruang di sekitar vas agar keramik tidak bergeser di dalam peti. Cara pengemasan dapat disertakan dalam lembar spesifikasi saat membahas pengiriman dengan pembeli." },
    en: { title: "Packing ceramics", alt: "A ceramic vase cushioned with wood shavings in a crate.", description: "Wood shavings fill the space around the vase to keep it from shifting inside the crate. Suppliers can include the packing method in their specification sheet when discussing shipment with buyers." },
  },
  {
    slug: "pengiriman-laut", image: "/images/landing/buyer.webp", width: 760, height: 502,
    id: { title: "Pengiriman laut", alt: "Kapal kontainer melintas di laut terbuka.", description: "Setelah barang siap dikirim, pemasok dan pembeli menyepakati pelabuhan dan jadwal. Nama pelabuhan muat juga menjadi acuan ketika pemasok menyusun penawaran harga FOB." },
    en: { title: "Ocean freight", alt: "A container ship crossing the open sea.", description: "Once the goods are ready, supplier and buyer agree on the ports and schedule. The loading port also serves as a reference when the supplier prepares an FOB quotation." },
  },
  {
    slug: "sampel-produk-pangan", image: "/images/sectors/food.webp", width: 376, height: 502,
    id: { title: "Menyiapkan sampel pangan", alt: "Keripik berwarna kuning dalam stoples bening.", description: "Sampel dalam wadah bening memperlihatkan warna, ukuran potongan, dan bentuk keripik. Sertakan berat bersih dan daftar bahan saat mengirimkan informasi sampel kepada pembeli." },
    en: { title: "Preparing food samples", alt: "Golden chips in a clear jar.", description: "A clear container shows the colour, cut and shape of the chips. Include the net weight and ingredients when sharing sample details with a buyer." },
  },
  {
    slug: "detail-anyaman-kursi", image: "/images/sectors/furniture.webp", width: 376, height: 502,
    id: { title: "Memotret detail kursi", alt: "Kursi kayu dengan dudukan dan sandaran anyaman.", description: "Sudut tiga perempat memperlihatkan rangka kursi dan pola anyaman sekaligus. Foto ini dapat melengkapi ukuran dudukan dalam katalog furnitur." },
    en: { title: "Photographing furniture", alt: "A wooden chair with a woven seat and back.", description: "A three-quarter view shows the frame and weave together. Pair this view with the seat dimensions in a furniture catalogue." },
  },
  {
    slug: "pilihan-kemasan-botol", image: "/images/sectors/personal-care.webp", width: 376, height: 502,
    id: { title: "Memilih kemasan botol", alt: "Dua botol kaca berwarna amber dengan penutup pipet.", description: "Contoh kemasan membantu pembeli membandingkan ukuran botol dan jenis penutup. Volume isi dan bahan botol dapat dicatat dalam lembar spesifikasi." },
    en: { title: "Choosing bottle packaging", alt: "Two amber glass bottles with dropper caps.", description: "Packaging samples help buyers compare bottle sizes and closures. The specification sheet can list the fill volume and bottle material." },
  },
  {
    slug: "katalog-motif-batik", image: "/images/sectors/textiles.webp", width: 376, height: 502,
    id: { title: "Menyusun katalog motif", alt: "Kain batik biru terlipat dengan motif bunga jingga.", description: "Lipat kain sehingga satu motif terlihat utuh. Pembeli dapat mencocokkan foto dengan kode motif, bahan, dan lebar kain pada katalog." },
    en: { title: "Cataloguing batik patterns", alt: "Folded blue batik fabric with an orange floral motif.", description: "Fold the cloth to show a complete motif. Buyers can match the photograph to a pattern code, fabric type and width in the catalogue." },
  },
  {
    slug: "kemasan-sampel", image: "/images/sectors/other.webp", width: 376, height: 502,
    id: { title: "Menyiapkan paket sampel", alt: "Kotak berbungkus kertas cokelat dan diikat tali.", description: "Ukuran paket sampel menjadi salah satu acuan perkiraan ongkos kirim. Catat dimensi dan berat setelah barang selesai dikemas." },
    en: { title: "Preparing a sample parcel", alt: "A paper-wrapped parcel tied with string.", description: "Parcel size helps estimate the shipping cost. Record the dimensions and weight after packing the sample." },
  },
];
export type Activity = (typeof activities)[number];
