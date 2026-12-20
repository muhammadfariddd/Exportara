"use client";

import { ArrowRight } from "lucide-react";
import PublicNav, { useLanguage } from "@/components/ui/PublicNav";
import SiteFooter from "@/components/ui/SiteFooter";
import LandingChatbot from "@/components/LandingChatbot";
import { useDocumentTitle } from "@/components/ui/useDocumentTitle";
import { exportSteps } from "@/exportSteps";
import "../landing-chat.css";
import "./guide.css";

export default function Guide() {
  const { en, changeLang } = useLanguage();
  const { titles, descriptions } = exportSteps(en);
  useDocumentTitle(`${en ? "Export guide" : "Panduan"} | Exportara`);

  return (
    <div className="aboutPage guidePage" id="top">
      <PublicNav en={en} changeLang={changeLang} />
      <a className="aboutHome" href="/" aria-label={en ? "Exportara home" : "Beranda Exportara"}>
        <img src="/images/exportara-mark.svg" width={298} height={239} alt="" /> Exportara
      </a>
      <main>
        <h1>{en ? "Export guide" : "Panduan ekspor"}</h1>
        <div className="guideBody">
          <img
            src="/images/landing/ceramics.webp"
            width={760}
            height={502}
            alt={en ? "A potter packing a vase in a wooden crate" : "Perajin mengemas vas dalam peti kayu"}
          />
          <div>
            <ol>
              {titles.map((title, index) => (
                <li key={title}>
                  <h2>{title}</h2>
                  <p>{descriptions[index]}</p>
                </li>
              ))}
            </ol>
            <a className="textAction" href="/#sectors">
              {en ? "Choose your product sector" : "Pilih sektor produkmu"} <ArrowRight aria-hidden="true" />
            </a>
          </div>
        </div>
      </main>
      <SiteFooter en={en} />
      <LandingChatbot en={en} />
    </div>
  );
}
