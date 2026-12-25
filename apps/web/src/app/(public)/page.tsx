"use client";
import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  ArrowDown,
  Plus,
  Minus,
} from "lucide-react";
import Brand from "@/components/ui/Brand";
import PublicNav, { useLanguage } from "@/components/ui/PublicNav";
import SiteFooter from "@/components/ui/SiteFooter";
import { sectors, english } from "@/model";

import { exportSteps } from "@/exportSteps";
import ExportGallery from "@/components/ExportGallery";
import LandingGlass from "@/components/LandingGlass";
import "./landing-glass.css";
import "./landing-chat.css";

const LandingChatbot = dynamic(() => import("@/components/LandingChatbot"));

const stages = ["coffee", "batik", "ceramics"];
const desktop = "(min-width:901px) and (min-height:630px)";
const clamp = (n: number) => Math.min(1, Math.max(0, n));
function seek(id: string, part: number) {
  const el = document.getElementById(id)!;
  window.scrollTo({
    top:
      el.getBoundingClientRect().top +
      scrollY +
      (el.offsetHeight - innerHeight) * part,
    behavior: "smooth",
  });
}
function useNearScreen(id: string, margin = 480) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: margin + "px 0px" },
    );
    observer.observe(document.getElementById(id)!);
    return () => observer.disconnect();
  }, [id, margin]);
  return ready;
}
export default function Home() {
  const loadIntro = useNearScreen("how", -10);
  const loadStages = useNearScreen("steps");
  const loadSectors = useNearScreen("sectors");
  const loadBuyers = useNearScreen("buyers");
  const { en, changeLang } = useLanguage();
  const [active, setActive] = useState(0),
    [open, setOpen] = useState(0);
  const [motion, setMotion] = useState(false);
  const [animated, setAnimated] = useState(false);

  const [pinned, setPinned] = useState(false);
  const touch = useRef({ x: 0, y: 0 });

  function selectStep(index: number) {
    if (pinned) seek("steps", (index + 0.35) / 3);
    else setActive(index);
  }

  const t = (id: string, enText: string) => (en ? enText : id);
  const langQuery = en ? "?lang=en" : "";
  const entry = "/login" + langQuery;
  const umkm = "/login?role=umkm" + (en ? "&lang=en" : ""),
    buyer = "/login?role=buyer" + (en ? "&lang=en" : "");
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setAnimated(!reduce.matches);
    sync();
    reduce.addEventListener("change", sync);
    return () => reduce.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (!animated) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.classList.add("arrived");
          else if (entry.boundingClientRect.top > 0)
            entry.target.classList.remove("arrived");
        }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    document
      .querySelectorAll(
        ".question, .stepLayout, .buyerText, .logoPreview, #faq > div, .gallery > .between",
      )
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [animated, en]);
  useEffect(() => {
    const info = document.querySelector<HTMLElement>(".chapters")!;
    function measure() {
      setPinned(
        animated &&
          matchMedia("(min-width:901px)").matches &&
          info.offsetHeight + 192 <= innerHeight,
      );
      setMotion(animated && matchMedia(desktop).matches);
    }
    const size = new ResizeObserver(measure);
    size.observe(info);
    measure();
    addEventListener("resize", measure);
    return () => {
      size.disconnect();
      removeEventListener("resize", measure);
    };
  }, [animated]);
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".floating")!;
    const hero = document.querySelector<HTMLElement>(".hero")!;
    const steps = document.getElementById("steps")!;
    const gallery = document.getElementById("sectors")!;
    const footer = document.querySelector(".siteFooter")!;
    const questions = document.querySelectorAll<HTMLElement>(".question");
    let frame = 0;
    function update() {
      frame = 0;
      const center = header.getBoundingClientRect().bottom - 24;
      const r = steps.getBoundingClientRect();
      const dark =
        footer.getBoundingClientRect().top <= center ||
        (r.top <= center && r.bottom >= center);
      header.classList.toggle("onDark", dark);
      if (!animated) return;
      const progress = (el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        return clamp(-r.top / (r.height - innerHeight));
      };
      const pos = pinned ? progress(steps) * 3 : 0;
      const slide = motion ? clamp((progress(gallery) - 0.1) / 0.8) : 0;
      const reveal = Array.from(questions, (q) =>
        clamp(
          (innerHeight * 0.94 - q.getBoundingClientRect().top) /
            (innerHeight * 0.24),
        ),
      );
      hero.style.setProperty("--travel", String(clamp(scrollY / innerHeight)));
      steps.style.setProperty("--stage", String(pos));
      if (pinned) setActive(Math.min(2, Math.floor(pos)));
      gallery.style.setProperty("--slide", String(slide));
      questions.forEach((q, i) =>
        q.style.setProperty("--reveal", reveal[i] * 100 + "%"),
      );
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("resize", scroll);

    return () => {
      removeEventListener("scroll", scroll);
      removeEventListener("resize", scroll);

      cancelAnimationFrame(frame);
    };
  }, [en, animated, pinned, motion]);
  // The initial hash jump can happen before the sticky sections gain height.
  const initialSection = useRef<string | null>(null);
  useEffect(() => {
    const nav = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    if (nav?.type === "back_forward") return;
    initialSection.current = location.hash.slice(1);
    function cancel() {
      initialSection.current = null;
    }
    addEventListener("pointerdown", cancel);
    addEventListener("wheel", cancel, { passive: true });
    addEventListener("keydown", cancel);
    return () => {
      removeEventListener("pointerdown", cancel);
      removeEventListener("wheel", cancel);
      removeEventListener("keydown", cancel);
    };
  }, []);
  useEffect(() => {
    if (!initialSection.current) return;
    let canceled = false;
    document.fonts.ready.then(() => {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const id = initialSection.current;
          if (!canceled && id && location.hash === "#" + id) {
            document
              .getElementById(id)
              ?.scrollIntoView({ behavior: "instant" });
            initialSection.current = null;
          }
        }),
      );
    });
    return () => {
      canceled = true;
    };
  }, [pinned, motion, en, animated]);
  const labels = en
    ? ["Check readiness", "Find buyers", "Send proposal"]
    : ["Cek kesiapan", "Pilih pembeli", "Ajukan penawaran"];
  const prompts = en
    ? [
        "What should you prepare?",
        "Who needs your product?",
        "How do you send an offer?",
      ]
    : [
        "Apa yang harus disiapkan?",
        "Siapa yang butuh produkmu?",
        "Bagaimana mengirim penawaran?",
      ];
  const { titles, descriptions } = exportSteps(en);
  const faq = en
    ? [
        [
          "What if my sector is missing?",
          "Choose Other products for the general checklist.",
        ],
        [
          "What does the score mean?",
          "It compares HS codes, descriptions, capacity, certificates and FOB prices.",
        ],
        [
          "Who can reply to offers?",
          "Registered buyers can respond in the app. Example profiles are for reference only.",
        ],
        [
          "Can I try it first?",
          "You can explore the export steps and sectors here. Sign in to save a product profile or send an offer.",
        ],
      ]
    : [
        [
          "Bagaimana jika sektorku tidak ada?",
          "Pilih Produk lainnya untuk memakai daftar periksa umum, termasuk kemasan, kapasitas, dan harga ekspor.",
        ],
        [
          "Apa arti skor kecocokan?",
          "Skor membandingkan kode HS, deskripsi, kapasitas, sertifikasi, dan harga FOB dengan kebutuhan pembeli.",
        ],
        [
          "Siapa yang bisa membalas penawaran?",
          "Akun pembeli terdaftar bisa membalas di aplikasi. Profil contoh hanya menjadi referensi.",
        ],
        [
          "Bisakah saya mencoba tanpa mendaftar?",
          "Ya. Kamu bisa melihat langkah ekspor dan sektor produk di sini. Masuk untuk menyimpan profil produk atau mengirim penawaran.",
        ],
      ];
  return (
    <div className="landing" data-animate={animated} id="top">
      <LandingGlass />
      <PublicNav en={en} changeLang={changeLang} />
      <main>
        <section className="hero" data-lens-zone>
          <Brand showName />
          <img
            className="scene"
            src="/images/landing/hero.webp"
            srcSet="/images/landing/hero-800.webp 800w, /images/landing/hero-1200.webp 1200w, /images/landing/hero.webp 1586w"
            sizes="(max-width: 900px) 100vw, 85vw"
            width={1586}
            height={992}
            fetchPriority="high"
            decoding="async"
            alt={t(
              "Batik, kopi, rempah, anyaman dan minyak perawatan",
              "Batik, coffee, spices, a woven basket and body oil",
            )}
          />
          <div className="herotext">
            <h1>{t("Siap ekspor?", "Ready to export?")}</h1>
            <p>
              {t(
                "Cek kesiapan usahamu dan temukan pembeli yang mencari produkmu.",
                "Check your export readiness and find buyers looking for your product.",
              )}
            </p>
            <a className="btn" href={entry}>
              {labels[0]} <ArrowRight />
            </a>
          </div>
          <div className="wordmark">
            E<span>xpor</span>tara
          </div>
        </section>
        <section id="how" className="intro">
          <div className="eyebrow">{t("Cara kerja", "How it works")}</div>
          {prompts.map((q, j) => (
            <div className="question" key={q}>
              <img
                loading="lazy"
                width={376}
                height={502}
                src={loadIntro ? sectors[[1, 3, 4][j]].image : undefined}
                alt=""
              />
              <h2>{q}</h2>
            </div>
          ))}
          <div className="introLinks">
            <a className="textAction" href="/tentang">
              {t("Tentang Exportara", "About Exportara")} <ArrowUpRight />
            </a>
            <a href="#steps">
              <ArrowDown />
              {t("Ikuti tiga langkah ekspor", "Explore the three steps")}
            </a>
          </div>
        </section>
        <section
          id="steps"
          data-pinned={pinned}
          aria-label={t("Tiga langkah ekspor", "Three export steps")}
        >
          <div className="stepFrame">
            <div
              className="stepLayout" data-lens-zone
              onTouchStart={(e) => {
                touch.current = {
                  x: e.touches.length === 1 ? e.touches[0].clientX : NaN,
                  y: e.touches[0].clientY,
                };
              }}
              onTouchEnd={(e) => {
                const dx = e.changedTouches[0].clientX - touch.current.x;
                const dy = e.changedTouches[0].clientY - touch.current.y;
                if (Math.abs(dx) > 48 && Math.abs(dx) > 2 * Math.abs(dy))
                  selectStep(Math.max(0, Math.min(2, active - Math.sign(dx))));
              }}
            >
              <div className="stagePhoto" aria-hidden="true">
                {stages.map((s, i) => (
                  <img
                    key={s}
                    width={760}
                    height={502}
                    data-current={i === active}
                    src={
                      loadStages ? "/images/landing/" + s + ".webp" : undefined
                    }
                    alt=""
                  />
                ))}
              </div>
              <div className="stepCaption">
                {t("Langkah ekspor", "Export steps")}
              </div>
              <div className="chapters" aria-live={pinned ? "off" : "polite"}>
                {stages.map((s, i) => (
                  <article
                    key={s}
                    id={"step-" + i}
                    className={"storyText " + (i === active ? "current" : "")}
                    inert={i !== active}
                  >
                    <h2>{titles[i]}</h2>
                    <p>{descriptions[i]}</p>
                  </article>
                ))}
              </div>
              <div
                className="progressNav"
                role="group"
                aria-label={t("Pilih langkah", "Choose step")}
              >
                {labels.map((l, i) => (
                  <button
                    key={i}
                    aria-current={i === active ? "step" : undefined}
                    aria-controls={"step-" + i}
                    aria-label={"0" + (i + 1) + " · " + l}
                    onClick={() => selectStep(i)}
                    onTouchEnd={(e) => {
                      // A browser may suppress the click immediately after a swipe.
                      const point = e.changedTouches[0];
                      if (
                        !pinned &&
                        Math.hypot(
                          point.clientX - touch.current.x,
                          point.clientY - touch.current.y,
                        ) < 10
                      )
                        setActive(i);
                    }}
                  >
                    0{i + 1}
                    <span aria-hidden="true">
                      <i
                        style={{
                          transform: pinned
                            ? "scaleX(clamp(0,calc(var(--stage,0) - " +
                              i +
                              "),1))"
                            : "scaleX(" + (active >= i ? 1 : 0) + ")",
                        }}
                      />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
        <section id="sectors" data-scroll={motion}>
          <div className="stickyFrame gallery">
            <div className="between">
              <div>
                <h2>{t("Pilih sektor produkmu.", "Select your sector.")}</h2>
                <p>
                  {t(
                    "Pertanyaan kesiapan menyesuaikan jenis produk yang kamu pilih.",
                    "Your checklist adapts to your product category.",
                  )}
                </p>
              </div>
              <div className="controls">
                {[ArrowLeft, ArrowRight].map((Icon, i) => (
                  <button
                    aria-label={
                      i
                        ? t("Sektor berikutnya", "Next sectors")
                        : t("Sektor sebelumnya", "Previous sectors")
                    }
                    key={i}
                    onClick={() => seek("sectors", i ? 0.95 : 0.05)}
                  >
                    <Icon />
                  </button>
                ))}
              </div>
            </div>
            <div className="clip">
              <div className="strip">
                {sectors.map((s, i) => (
                  <a
                    href={
                      "/login?sector=" + s.id + (en ? "&lang=en" : "")
                    }
                    onFocus={(e) => {
                      if (motion && e.target.matches(":focus-visible"))
                        seek("sectors", i < 4 ? 0.05 : 0.95);
                    }}
                    key={s.id}
                  >
                    {s.id === "other" ? (
                      <span className="otherSectorTile">
                        <strong>{t(s.label_id, english[i])}</strong>
                        <small>{t("Gunakan daftar periksa umum", "Use the general checklist")}</small>
                        <ArrowUpRight aria-hidden="true" />
                      </span>
                    ) : (
                      <>
                        <img loading="lazy" width={376} height={502} src={loadSectors ? s.image : undefined} alt="" />
                        <span className="between">
                          {t(s.label_id, english[i])}
                          <ArrowUpRight aria-hidden="true" />
                        </span>
                      </>
                    )}
                  </a>
                ))}
              </div>
            </div>
            <div className="track" />
          </div>
        </section>
        <ExportGallery en={en} />
        <section id="faq">
          <div>
            <h2>{t("Pertanyaan\nseputar ekspor", "Export questions")}</h2>
          </div>
          <div>
            {faq.map(([q, a], i) => (
              <div className={"qa " + (open === i ? "show" : "")} key={q}>
                <button
                  aria-expanded={open === i}
                  onClick={() => setOpen(open === i ? -1 : i)}
                >
                  {q}
                  {open === i ? <Minus /> : <Plus />}
                </button>
                <div aria-hidden={open !== i}>
                  <p>{a}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="logoPreview">
          <img src="/images/exportara-mark.svg" width={298} height={239} alt="" />
          <div>
            <h2>{t("Di balik huruf E", "Behind the E")}</h2>
            <p>
              {t(
                "Dua bidang membentuk inisial Exportara. Perhatikan celah di antaranya.",
                "Two shapes form the first letter of Exportara. Look at the space between them.",
              )}
            </p>
            <a className="textAction" href="/tentang#filosofi-logo">
              {t("Lihat makna logo", "Explore our logo")} <ArrowUpRight />
            </a>
          </div>
        </section>
      </main>
      <footer className="siteFooter">
        <section id="buyers" lang="en" data-lens-zone>
          <img
            className="back"
            src={loadBuyers ? "/images/landing/buyer.webp" : undefined}
            width={760}
            height={502}
            loading="lazy"
            alt=""
          />
          <div className="buyerText">
            <div className="footerName" aria-hidden="true">
              E<span>xpor</span>tara
            </div>
            <h2>Source products from Indonesia.</h2>
            <a className="btn" href={"/login?lang=en"}>
              Create a buyer brief <ArrowRight />
            </a>
          </div>
        </section>
        <div className="footerGrid">
          <div className="footerBrand">
            <Brand />
            <strong>Exportara</strong>
          </div>
          <nav aria-label={t("Jelajahi", "Explore")}>
            <strong>{t("Jelajahi", "Explore")}</strong>
            <a href="#how">{t("Cara kerja", "How it works")}</a>
            <a href="#sectors">{t("Sektor produk", "Product sectors")}</a>
            <a href="#faq">{t("Pertanyaan umum", "FAQ")}</a>
          </nav>
          <div className="about">
            <strong>{t("Tentang kami", "About us")}</strong>{" "}
            <p>
              {t(
                "Ruang kerja ekspor untuk UMKM Indonesia dan pembeli internasional.",
                "An export workspace for Indonesian businesses and international buyers.",
              )}
            </p>
            <a className="aboutLink" href="/tentang">
              {t("Tentang Exportara", "About Exportara")} <ArrowUpRight />
            </a>
          </div>
          <nav aria-label={t("Akses", "Access")}>
            <strong>{t("Akses", "Access")}</strong>
            <a href={umkm}>
              {t("Masuk UMKM", "Supplier login")} <ArrowUpRight />
            </a>
            <a href={buyer} lang="en">
              Buyer login <ArrowUpRight />
            </a>
            <a href="#buyers" lang="en">
              For buyers
            </a>
          </nav>
        </div>
        <SiteFooter en={en} tone="dark" embedded />
      </footer>
      <LandingChatbot en={en} />
    </div>
  );
}
