"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X, LogIn } from "lucide-react";

export function useLanguage() {
  const [en, setEn] = useState(false);
  useEffect(() => {
    try {
      setEn(localStorage.getItem("lang") === "en");
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "id";
  }, [en]);
  function changeLang(value: boolean) {
    setEn(value);
    try {
      localStorage.setItem("lang", value ? "en" : "id");
    } catch {}
  }
  return { en, changeLang };
}

export default function PublicNav({
  en,
  changeLang,
  about = false,
}: {
  en: boolean;
  changeLang: (en: boolean) => void;
  about?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const home = about ? "/" : "";
  const links = [
    [home + "#top", en ? "Home" : "Beranda"],
    [about ? "#top" : "/tentang", en ? "About Exportara" : "Tentang Exportara"],
    [home + "#steps", en ? "Export steps" : "Langkah ekspor"],
    [home + "#sectors", en ? "Product sectors" : "Sektor produk"],
    [home + "#faq", en ? "FAQ" : "Pertanyaan umum"],
    [
      (about ? "" : "/tentang") + "#filosofi-logo",
      en ? "Our logo" : "Makna logo",
    ],
  ];
  useEffect(() => {
    if (!expanded) return;
    function outside(e: Event) {
      if (!header.current?.contains(e.target as Node)) setExpanded(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setExpanded(false);
        toggle.current?.focus({ preventScroll: true });
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [expanded]);
  return (
    <header ref={header} className="floating">
      <nav aria-label={en ? "Main navigation" : "Navigasi utama"}>
        <a href={"/login" + (en ? "?lang=en" : "")}>
          <LogIn />
          {en ? "Log in" : "Masuk"}
        </a>
        <button
          ref={toggle}
          aria-expanded={expanded}
          aria-controls="site-links"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <X /> : <Menu />} Menu
        </button>
      </nav>
      <div hidden={!expanded} id="site-links" className="navpanel">
        {links.map(([href, label]) => (
          <a
            key={label}
            className="navlink"
            href={href}
            onClick={() => setExpanded(false)}
          >
            {label}
            <ArrowUpRight />
          </a>
        ))}
        <div
          className="languages"
          role="group"
          aria-label={en ? "Language" : "Bahasa"}
        >
          <button
            aria-pressed={!en}
            lang="id"
            onClick={() => changeLang(false)}
          >
            Indonesia
          </button>
          <button aria-pressed={en} lang="en" onClick={() => changeLang(true)}>
            English
          </button>
        </div>
      </div>
    </header>
  );
}
