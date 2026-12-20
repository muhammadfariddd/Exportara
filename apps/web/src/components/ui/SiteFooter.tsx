"use client";

import { ArrowUp } from "lucide-react";

const pages = [
  { href: "/", id: "Beranda", en: "Home" },
  { href: "/tentang", id: "Tentang", en: "About" },
  { href: "/panduan", id: "Panduan ekspor", en: "Export guide" },
  { href: "/galeri", id: "Galeri", en: "Gallery" },
];

export default function SiteFooter({
  en,
  tone = "light",
  embedded = false,
}: {
  en: boolean;
  tone?: "light" | "dark";
  embedded?: boolean;
}) {
  const Tag = embedded ? "div" : "footer";
  return (
    <Tag className={tone === "dark" ? "pageFooter onDark" : "pageFooter"}>
      {!embedded && (
        <a className="footerHome" href="/" aria-label="Exportara">
          <span className="footerMark" aria-hidden="true" />
          Exportara
        </a>
      )}
      <nav aria-label={en ? "Footer" : "Navigasi footer"}>
        {pages.map(({ href, id, en: label }) => (
          <a key={href} href={href}>
            {en ? label : id}
          </a>
        ))}
      </nav>
      <div className="footerLegal">
        <span>© {new Date().getFullYear()} EXPORTARA · WarasByte</span>
        <a href="#top">
          {en ? "Back to top" : "Kembali ke atas"} <ArrowUp aria-hidden="true" />
        </a>
      </div>
    </Tag>
  );
}
