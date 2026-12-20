"use client";
import { ArrowDown } from "lucide-react";
import PublicNav, { useLanguage } from "@/components/ui/PublicNav";
import SiteFooter from "@/components/ui/SiteFooter";
import LandingChatbot from "@/components/LandingChatbot";
import { useDocumentTitle } from "@/components/ui/useDocumentTitle";
import "../landing-chat.css";

function LogoMap() {
  return (
    <svg viewBox="-45 292 630 300" className="logoMap" aria-hidden="true">
      <image
        href="/images/exportara-mark.svg"
        x="121"
        y="329"
        width="298"
        height="239"
      />
      {[
        {
          x: 343,
          y: 359,
          path: "M343 359 H465 L494 336",
          endX: 511,
          endY: 325,
        },
        { x: 223, y: 535, path: "M223 535 H73 L45 552", endX: 26, endY: 561 },
        {
          x: 265,
          y: 408,
          path: "M265 408 H459 L494 435",
          endX: 511,
          endY: 447,
        },
      ].map(({ path, x, y, endX, endY }, i) => (
        <g key={i}>
          <path d={path} fill="none" stroke="var(--paper)" strokeWidth="3.8" />
          <path d={path} fill="none" stroke="currentColor" strokeWidth="1.4" />
          <circle
            cx={x}
            cy={y}
            r="5.2"
            stroke="currentColor"
            fill="var(--yellow)"
          />
          <circle
            cx={endX}
            cy={endY}
            r="22"
            stroke="currentColor"
            fill="var(--paper)"
          />
          <text
            x={endX}
            y={endY + 8}
            textAnchor="middle"
            fontSize="23"
            fontWeight="600"
            fill="currentColor"
          >
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}
export default function About() {
  const { en, changeLang } = useLanguage();
  useDocumentTitle(`${en ? "About" : "Tentang"} | Exportara`);
  const parts = en
    ? [
        [
          "The rising stroke",
          "The line climbs from the left and levels out to form the top of the E.",
        ],
        [
          "The lower curve",
          "One continuous shape forms the middle and bottom strokes. Together they make the initial of Exportara.",
        ],
        [
          "The open space",
          "The gap between the shapes keeps the two strokes distinct, even in a small icon.",
        ],
      ]
    : [
        [
          "Garis yang menanjak",
          "Garis berawal dari kiri, menanjak, lalu mendatar membentuk bagian atas huruf E.",
        ],
        [
          "Lengkung di bawah",
          "Satu bidang menyambungkan garis tengah dan bawah. Bersama garis atas, bentuknya terbaca sebagai inisial Exportara.",
        ],
        [
          "Celah yang terbuka",
          "Ruang di antara kedua bidang menjaga garis tetap terpisah saat simbol diperkecil menjadi ikon.",
        ],
      ];
  return (
    <div className="aboutPage" id="top">
      <PublicNav en={en} changeLang={changeLang} />
      <main>
        <a
          className="aboutHome"
          href="/"
          aria-label={en ? "Exportara home" : "Beranda Exportara"}
        >
          <img src="/images/exportara-mark.svg" width={298} height={239} alt="" />
          Exportara
        </a>
        <h1>{en ? "About Exportara" : "Tentang Exportara"}</h1>
        <section className="brandStory">
          <div>
            <p>
              {en
                ? "Exportara helps Indonesian businesses prepare their products for export, find buyers and send offers. Buyers can compare specifications and reply to suppliers in the same place."
                : "Exportara membantu UMKM Indonesia menyiapkan produk untuk ekspor, mencari pembeli, dan mengirim penawaran. Pembeli bisa membandingkan spesifikasi dan membalas penawaran di tempat yang sama."}
            </p>
            <a href="#filosofi-logo" className="textAction">
              {en ? "Explore our logo" : "Lihat makna logo"}
              <ArrowDown />
            </a>
          </div>
          <img
            src="/images/landing/ceramics.webp"
            width={760}
            height={502}
            alt={
              en
                ? "A potter packing a glazed vase in a wooden crate"
                : "Perajin mengemas vas keramik dalam peti kayu"
            }
          />
        </section>
        <section id="filosofi-logo">
          <h2>{en ? "The Exportara logo" : "Makna logo Exportara"}</h2>
          <LogoMap />
          <ol>
            {parts.map(([name, description], i) => (
              <li key={i}>
                <h3>
                  <span>{i + 1}</span>
                  {name}
                </h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <SiteFooter en={en} />
      <LandingChatbot en={en} />
    </div>
  );
}
