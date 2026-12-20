"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  RotateCcw,
  SendHorizontal,
  X,
} from "lucide-react";
import "@/app/(public)/landing-chat.css";

interface AssistantSource {
  id: string;
  title: string;
  checked: string;
  url?: string;
}

interface AssistantAction {
  label: string;
  href: string;
}

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  sources?: AssistantSource[];
  suggestedAction?: AssistantAction;
  scope?: string;
}

type SectionKey = "hero" | "steps" | "sectors" | "galeri" | "faq" | "buyers";

const SECTION_PROMPTS_ID: Record<SectionKey, string[]> = {
  hero: [
    "Bagaimana cara kerja 3 langkah Exportara?",
    "Sektor produk apa saja yang didukung?",
    "Bagaimana cara menghitung harga FOB dalam USD?",
  ],
  steps: [
    "Bagaimana cara menghitung harga FOB dalam USD?",
    "Dokumen apa saja yang disiapkan sebelum kirim penawaran?",
    "Apakah saya bisa mencoba akun demo 1-klik?",
  ],
  sectors: [
    "Apa syarat kesiapan ekspor kopi & rempah?",
    "5 negara tujuan ekspor furnitur kayu terbesar?",
    "Bagaimana jika sektorku tidak ada di daftar?",
  ],
  galeri: [
    "Dokumen apa saja yang disiapkan untuk penawaran?",
    "5 negara tujuan ekspor kopi terbesar?",
    "Apa arti skor kecocokan 0–100?",
  ],
  faq: [
    "Apa arti skor kecocokan 0–100?",
    "Bagaimana aturan kode HS 6 digit di Exportara?",
    "Apakah Exportara memproses pembayaran transaksi?",
  ],
  buyers: [
    "Bagaimana cara buyer internasional membuat brief?",
    "Apa arti skor kecocokan 0–100?",
    "5 negara tujuan ekspor terbesar dari Indonesia?",
  ],
};

const SECTION_PROMPTS_EN: Record<SectionKey, string[]> = {
  hero: [
    "How do Exportara's 3 export steps work?",
    "Which 8 product sectors are supported?",
    "How is the FOB export price calculated in USD?",
  ],
  steps: [
    "How is the FOB export price calculated in USD?",
    "What documents are generated for an offer?",
    "Can I try a 1-click demo account first?",
  ],
  sectors: [
    "What readiness checks apply to coffee & spices?",
    "Top 5 export markets for wooden furniture?",
    "How does 6-digit HS matching work?",
  ],
  galeri: [
    "What export documents does Exportara prepare?",
    "Top 5 export markets for Indonesian coffee?",
    "How does the 0–100 matching score work?",
  ],
  faq: [
    "How does the 0–100 matching score work?",
    "How do 6-digit HS codes affect matching?",
    "Is Exportara a checkout marketplace?",
  ],
  buyers: [
    "How do international buyers create a sourcing brief?",
    "How does the 0–100 matching score work?",
    "Top export destination markets from Indonesia?",
  ],
};

const WORKSPACE_PROMPTS_UMKM_ID: Record<string, string[]> = {
  "": [
    "Bagaimana cara menaikkan skor kesiapan ekspor produk saya?",
    "Bagaimana cara menghitung harga FOB dalam USD?",
    "Apa arti skor kecocokan 0–100 dengan pembeli?",
  ],
  kesiapan: [
    "Bagaimana cara menghitung harga FOB dalam USD?",
    "Bagaimana aturan kode HS 6 digit di Exportara?",
    "Sertifikasi apa saja yang sering diminta pembeli luar negeri?",
  ],
  pembeli: [
    "Apa arti skor kecocokan 0–100?",
    "Bagaimana aturan kode HS 6 digit di Exportara?",
    "Dokumen apa saja yang disiapkan sebelum kirim penawaran?",
  ],
  penawaran: [
    "Apa arti tiap status penawaran di Exportara?",
    "Dokumen apa saja yang disiapkan untuk penawaran?",
    "Bagaimana alur kesepakatan deal di ruang konsultasi?",
  ],
  dokumen: [
    "Apa perbedaan Spec Sheet dan Proforma Invoice?",
    "Bagaimana cara menghitung harga FOB dalam USD?",
    "Dokumen apa saja yang disiapkan sebelum kirim penawaran?",
  ],
  pasar: [
    "5 negara tujuan ekspor kopi terbesar?",
    "5 negara tujuan ekspor furnitur kayu terbesar?",
    "Bagaimana cara membaca data riset pasar HS di halaman Pasar?",
  ],
  chat: [
    "Bagaimana alur konsultasi dan kesepakatan deal dengan pembeli?",
    "Dokumen apa saja yang disiapkan sebelum kirim penawaran?",
    "Apakah Exportara memproses pembayaran transaksi?",
  ],
};

const WORKSPACE_PROMPTS_UMKM_EN: Record<string, string[]> = {
  "": [
    "How can I improve my export readiness score?",
    "How is the FOB export price calculated in USD?",
    "How does the 0–100 buyer matching score work?",
  ],
  kesiapan: [
    "How is the FOB export price calculated in USD?",
    "How do 6-digit HS codes work in Exportara?",
    "Which export certifications do international buyers ask for?",
  ],
  pembeli: [
    "How does the 0–100 matching score work?",
    "How do 6-digit HS codes affect matching?",
    "What documents are generated before sending an offer?",
  ],
  penawaran: [
    "What does each proposal status mean?",
    "What documents are attached to an export offer?",
    "How do deal agreements work in consultations?",
  ],
  dokumen: [
    "What is the difference between a Spec Sheet and Proforma Invoice?",
    "How is the FOB export price calculated in USD?",
    "What export documents does Exportara prepare?",
  ],
  pasar: [
    "Top 5 export markets for Indonesian coffee?",
    "Top 5 export markets for wooden furniture?",
    "How do I read the HS market research data?",
  ],
  chat: [
    "How do deal agreements and buyer consultations work?",
    "What documents are prepared for an offer?",
    "Is Exportara a checkout marketplace?",
  ],
};

const WORKSPACE_PROMPTS_BUYER_ID: Record<string, string[]> = {
  "": [
    "Apa arti skor kecocokan 0–100?",
    "Bagaimana aturan kode HS 6 digit di Exportara?",
    "Dokumen apa saja yang disiapkan Exportara?",
  ],
  brief: [
    "Bagaimana cara buyer internasional membuat brief?",
    "Bagaimana aturan kode HS 6 digit di Exportara?",
    "Sektor produk apa saja yang didukung?",
  ],
  suppliers: [
    "Apa arti skor kecocokan 0–100?",
    "Apa perbedaan pemasok Terverifikasi dan Referensi?",
    "5 negara tujuan ekspor terbesar dari Indonesia?",
  ],
  proposals: [
    "Dokumen apa saja yang dilampirkan pada penawaran masuk?",
    "Bagaimana alur permintaan sampel dan revisi penawaran?",
    "Apakah Exportara memproses pembayaran transaksi?",
  ],
  samples: [
    "Bagaimana alur permintaan sampel dan revisi penawaran?",
    "Dokumen apa saja yang disiapkan Exportara?",
    "Bagaimana cara menghitung harga FOB dalam USD?",
  ],
  account: [
    "Bagaimana cara buyer internasional membuat brief?",
    "Apa arti skor kecocokan 0–100?",
    "Apakah Exportara memproses pembayaran transaksi?",
  ],
  chat: [
    "Bagaimana alur kesepakatan deal dan ulasan pembeli?",
    "Apa arti skor kecocokan 0–100?",
    "Apakah Exportara memproses pembayaran transaksi?",
  ],
};

const WORKSPACE_PROMPTS_BUYER_EN: Record<string, string[]> = {
  "": [
    "How does the 0–100 matching score work?",
    "How do 6-digit HS codes affect matching?",
    "What export documents does Exportara prepare?",
  ],
  brief: [
    "How do international buyers create a sourcing brief?",
    "How do 6-digit HS codes affect matching?",
    "Which 8 product sectors are supported?",
  ],
  suppliers: [
    "How does the 0–100 matching score work?",
    "What is the difference between Verified and Reference suppliers?",
    "Top export destination markets from Indonesia?",
  ],
  proposals: [
    "What export documents are attached to incoming proposals?",
    "How do sample requests and proposal revisions work?",
    "Is Exportara a checkout marketplace?",
  ],
  samples: [
    "How do sample requests and proposal revisions work?",
    "What export documents does Exportara prepare?",
    "How is the FOB export price calculated in USD?",
  ],
  account: [
    "How do international buyers create a sourcing brief?",
    "How does the 0–100 matching score work?",
    "Is Exportara a checkout marketplace?",
  ],
  chat: [
    "How do deal agreements and buyer reviews work in consultations?",
    "How does the 0–100 matching score work?",
    "Is Exportara a checkout marketplace?",
  ],
};

function resolveActionForWorkspace(
  action: AssistantAction | undefined,
  workspaceRole: "umkm" | "buyer" | undefined,
  en: boolean,
): AssistantAction | undefined {
  if (!action || !workspaceRole) return action;
  const { href } = action;
  if (href === "#steps") {
    return workspaceRole === "buyer"
      ? { label: en ? "Open Buyer Brief" : "Buka Brief Pembeli", href: "/buyer/brief" }
      : { label: en ? "Open Readiness & FOB" : "Buka Kesiapan & FOB", href: "/dashboard/kesiapan" };
  }
  if (href === "#sectors") {
    return workspaceRole === "buyer"
      ? { label: en ? "Browse Suppliers" : "Lihat Pemasok", href: "/buyer/suppliers" }
      : { label: en ? "Set Product Sector" : "Atur Sektor Produk", href: "/dashboard/kesiapan" };
  }
  if (href === "#faq") {
    return {
      label: en ? "Open Export Guide" : "Buka Panduan Ekspor",
      href: "/panduan",
    };
  }
  if (href.startsWith("/login")) {
    const query = href.includes("?") ? href.split("?")[1] : "";
    const params = new URLSearchParams(query);
    const sec = params.get("sector");
    if (workspaceRole === "umkm") {
      return {
        label: en ? "Open Readiness & FOB" : "Buka Kesiapan & FOB",
        href: sec ? `/dashboard/kesiapan?sector=${sec}` : "/dashboard/kesiapan",
      };
    }
    return {
      label: en ? "Open Buyer Brief" : "Buka Brief Pembeli",
      href: "/buyer/brief",
    };
  }
  return action;
}

export default function LandingChatbot({
  en,
  workspaceRole,
  workspaceTab = "",
}: {
  en: boolean;
  workspaceRole?: "umkm" | "buyer";
  workspaceTab?: string;
}) {
  const [open, setOpen] = useState(false);
  const [onDark, setOnDark] = useState(false);
  const [section, setSection] = useState<SectionKey>("hero");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [quota, setQuota] = useState<{ limit: number; remaining: number }>({
    limit: 6,
    remaining: 6,
  });

  const rootRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Sync trigger contrast (.onDark) and contextual quick questions on the landing page
  useEffect(() => {
    if (workspaceRole) {
      setOnDark(false);
      return;
    }
    let frame = 0;
    function inspectScroll() {
      frame = 0;
      const triggerY = window.innerHeight - 44;
      const triggerX = window.innerWidth - 48;

      const darkZones = [
        document.getElementById("steps"),
        document.querySelector<HTMLElement>(".galleryPaper"),
        document.querySelector<HTMLElement>(".siteFooter"),
      ];

      let darkHit = false;
      for (const el of darkZones) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= triggerY && r.bottom >= triggerY) {
          if (el.classList.contains("galleryPaper")) {
            const hit = document.elementFromPoint(triggerX, triggerY);
            if (hit && !el.contains(hit) && !rootRef.current?.contains(hit)) {
              continue;
            }
          }
          darkHit = true;
          break;
        }
      }
      setOnDark(darkHit);

      const mid = window.innerHeight * 0.5;
      const ordered: [SectionKey, HTMLElement | null][] = [
        ["buyers", document.getElementById("buyers")],
        ["faq", document.getElementById("faq")],
        ["galeri", document.getElementById("galeri")],
        ["sectors", document.getElementById("sectors")],
        ["steps", document.getElementById("steps")],
      ];
      let activeSection: SectionKey = "hero";
      for (const [key, el] of ordered) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= 120) {
          activeSection = key;
          break;
        }
      }
      setSection(activeSection);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(inspectScroll);
    }

    inspectScroll();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [workspaceRole]);

  useEffect(() => {
    if (!open) return;
    const node = bodyRef.current;
    if (node) {
      node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
    }
  }, [turns, busy, open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/assistant", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (typeof data.limit === "number" && typeof data.remaining === "number") {
          setQuota({ limit: data.limit, remaining: Math.max(0, data.remaining) });
        }
      })
      .catch(() => { });

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 60);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus({ preventScroll: true });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      active = false;
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const limitReached = quota.remaining <= 0;

  async function askQuestion(raw: string) {
    const q = raw.trim();
    if (!q || busy || limitReached) return;

    const userTurn: ChatTurn = {
      id: "u-" + Date.now(),
      role: "user",
      text: q,
    };
    setTurns((prev) => [...prev, userTurn]);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q, lang: en ? "en" : "id" }),
      });
      const data = await res.json();
      if (typeof data?.limit === "number" && typeof data?.remaining === "number") {
        setQuota({ limit: data.limit, remaining: Math.max(0, data.remaining) });
      }
      const botTurn: ChatTurn = {
        id: "a-" + Date.now(),
        role: "assistant",
        text:
          typeof data?.answer === "string" && data.answer
            ? data.answer
            : en
              ? "Sorry, the export guide could not respond right now."
              : "Maaf, asisten belum dapat memuat jawaban saat ini.",
        sources: Array.isArray(data?.sources) ? data.sources : [],
        suggestedAction: resolveActionForWorkspace(
          data?.suggestedAction,
          workspaceRole,
          en,
        ),
        scope: data?.scope,
      };
      setTurns((prev) => [...prev, botTurn]);
      if (Array.isArray(data?.followUps) && data.followUps.length > 0) {
        setFollowUps(data.followUps.slice(0, 3));
      }
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: "err-" + Date.now(),
          role: "assistant",
          text: en
            ? "Connection error. Please try your question again."
            : "Koneksi terganggu. Silakan coba kirim ulang pertanyaanmu.",
          scope: "out_of_scope",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function resetChat() {
    setTurns([]);
    setFollowUps([]);
    setInput("");
    inputRef.current?.focus({ preventScroll: true });
  }

  function handleActionClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) {
    if (href.startsWith("#")) {
      const target = document.getElementById(href.slice(1));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth" });
        if (window.innerWidth <= 900) setOpen(false);
      }
      return;
    }
    if (
      workspaceRole &&
      (href.startsWith("/dashboard") || href.startsWith("/buyer")) &&
      window.innerWidth <= 900
    ) {
      setOpen(false);
    }
  }

  const contextualPrompts = workspaceRole
    ? workspaceRole === "buyer"
      ? (en ? WORKSPACE_PROMPTS_BUYER_EN : WORKSPACE_PROMPTS_BUYER_ID)[
          workspaceTab
        ] ??
        (en ? WORKSPACE_PROMPTS_BUYER_EN : WORKSPACE_PROMPTS_BUYER_ID)[""]
      : (en ? WORKSPACE_PROMPTS_UMKM_EN : WORKSPACE_PROMPTS_UMKM_ID)[
          workspaceTab
        ] ?? (en ? WORKSPACE_PROMPTS_UMKM_EN : WORKSPACE_PROMPTS_UMKM_ID)[""]
    : (en ? SECTION_PROMPTS_EN : SECTION_PROMPTS_ID)[section];

  const activePrompts =
    turns.length > 0 && followUps.length > 0 ? followUps : contextualPrompts;

  return (
    <aside
      ref={rootRef}
      className={
        "landingChat" +
        (workspaceRole ? " landingChat--workspace" : "") +
        (onDark ? " onDark" : "")
      }
      aria-label={en ? "Exportara Assistant" : "Asisten Exportara"}
      onClick={(e) => {
        if (e.target === rootRef.current && open) setOpen(false);
      }}
    >
      <div
        id="exportara-chat-panel"
        className="chatPanel"
        role="dialog"
        aria-modal="false"
        aria-labelledby="exportara-chat-title"
        hidden={!open}
      >
        <div className="chatHeader">
          <div className="chatHeaderBrand">
            <span className="chatBrandTile" aria-hidden="true">
              <i />
            </span>
            <div className="chatHeaderTitles">
              <strong id="exportara-chat-title" className="chatHeaderTitle">
                {en ? "Exportara Assistant" : "Asisten Exportara"}
              </strong>
              <p>
                {en
                  ? "Readiness, FOB, markets & B2B matching"
                  : "Kesiapan, FOB, pasar & pencocokan B2B"}
              </p>
            </div>
          </div>
          <div className="chatHeaderActions">
            <span
              className={"chatQuotaBadge" + (limitReached ? " empty" : "")}
              title={
                en
                  ? `${quota.remaining} of ${quota.limit} questions remaining`
                  : `Sisa ${quota.remaining} dari ${quota.limit} pertanyaan`
              }
            >
              {quota.remaining}/{quota.limit}
            </span>
            {turns.length > 0 && (
              <button
                type="button"
                className="chatIconBtn"
                onClick={resetChat}
                aria-label={en ? "Reset conversation" : "Ulangi percakapan"}
                title={en ? "Reset conversation" : "Ulangi percakapan"}
              >
                <RotateCcw aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="chatIconBtn"
              onClick={() => setOpen(false)}
              aria-label={en ? "Close assistant" : "Tutup asisten"}
              title={en ? "Close" : "Tutup"}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          ref={bodyRef}
          className="chatBody"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
        >
          {turns.map((turn) => (
            <div
              key={turn.id}
              className={
                "chatBubble " +
                turn.role +
                (turn.scope === "out_of_scope" ? " outOfScope" : "")
              }
            >
              <p className="chatBubbleText">{turn.text}</p>

              {turn.role === "assistant" && turn.suggestedAction && (
                <a
                  className="chatActionLink"
                  href={turn.suggestedAction.href}
                  onClick={(e) =>
                    handleActionClick(e, turn.suggestedAction!.href)
                  }
                >
                  {turn.suggestedAction.label}
                  {turn.suggestedAction.href.startsWith("#") ||
                  turn.suggestedAction.href.startsWith("/dashboard") ||
                  turn.suggestedAction.href.startsWith("/buyer") ? (
                    <ArrowRight aria-hidden="true" />
                  ) : (
                    <ArrowUpRight aria-hidden="true" />
                  )}
                </a>
              )}

              {turn.role === "assistant" &&
                turn.sources &&
                turn.sources.length > 0 && (
                  <div className="chatSources">
                    {turn.sources.map((src) =>
                      src.url ? (
                        <a
                          key={src.id}
                          className="chatSourceTag"
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {src.title} · {src.checked}
                          <ArrowUpRight aria-hidden="true" />
                        </a>
                      ) : (
                        <span key={src.id} className="chatSourceTag">
                          {src.title} · {src.checked}
                        </span>
                      ),
                    )}
                  </div>
                )}
            </div>
          ))}

          {busy && (
            <div
              className="chatTyping"
              aria-label={en ? "Assistant is replying" : "Asisten sedang menjawab"}
            >
              <i />
              <i />
              <i />
            </div>
          )}

          {!busy && !limitReached && activePrompts.length > 0 && (
            <div className="chatPrompts">
              <span className="chatPromptsLabel">
                {turns.length > 0
                  ? en
                    ? "Suggested follow-ups"
                    : "Pertanyaan lanjutan"
                  : en
                    ? "Quick questions"
                    : "Pertanyaan cepat"}
              </span>
              <div className="chatPromptList">
                {activePrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="chatPromptChip"
                    disabled={busy}
                    onClick={() => askQuestion(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}
          {!busy && limitReached && (
            <div className="chatLimitNotice">
              <span>
                {en
                  ? `Limit of ${quota.limit} questions per account reached.`
                  : `Batas ${quota.limit} pertanyaan per akun telah tercapai.`}
              </span>
              <a className="chatActionLink" href="/panduan">
                {en ? "Export Guide" : "Panduan Ekspor"}
                <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

        <form
          className="chatComposer"
          onSubmit={(e) => {
            e.preventDefault();
            void askQuestion(input);
          }}
        >
          <input
            id="exportara-chat-input"
            name="question"
            ref={inputRef}
            type="text"
            className="chatInput"
            maxLength={400}
            disabled={limitReached}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              limitReached
                ? en
                  ? `Limit reached (${quota.limit}/${quota.limit} used)`
                  : `Kuota habis (${quota.limit}/${quota.limit} terpakai)`
                : en
                  ? "Ask about readiness, FOB, HS, markets..."
                  : "Tanya kesiapan, FOB, kode HS, pasar..."
            }
            aria-label={
              en ? "Question for Exportara assistant" : "Pertanyaan untuk asisten Exportara"
            }
          />
          <button
            type="submit"
            className="chatSendBtn"
            disabled={busy || limitReached || !input.trim()}
            aria-label={en ? "Send question" : "Kirim pertanyaan"}
          >
            <SendHorizontal aria-hidden="true" />
          </button>
        </form>
      </div>

      <button
        ref={triggerRef}
        type="button"
        className="chatTrigger"
        aria-expanded={open}
        aria-controls="exportara-chat-panel"
        aria-label={
          open
            ? en
              ? "Close Exportara Assistant"
              : "Tutup Asisten Exportara"
            : en
              ? "Ask Exportara"
              : "Tanya Exportara"
        }
        title={
          open
            ? en
              ? "Close assistant"
              : "Tutup asisten"
            : en
              ? "Ask Exportara"
              : "Tanya Exportara"
        }
        onClick={() => setOpen((v) => !v)}
      >
        <span className="chatTriggerBadge" aria-hidden="true">
          {open ? (
            <X width={18} height={18} />
          ) : (
            <span className="chatTriggerMark" />
          )}
        </span>
        <span className="chatTriggerLabel">
          {open
            ? en
              ? "Close assistant"
              : "Tutup asisten"
            : en
              ? "Ask Exportara"
              : "Tanya Exportara"}
        </span>
      </button>
    </aside>
  );
}
