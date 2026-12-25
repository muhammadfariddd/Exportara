"use client";
import { ArrowRight, Inbox, MessagesSquare, Package } from "lucide-react";
import Documents from "./Documents";
import { State } from "@/model";
import { EmptyState } from "./ui/States";

const statusID: Record<string, string> = {
  Sent: "Terkirim",
  Reviewed: "Ditinjau",
  "Sample requested": "Sampel diminta",
  "Revision requested": "Revisi diminta",
  Declined: "Ditolak",
};

function statusTone(status: string) {
  if (status === "Sample requested") return "sage";
  if (status === "Reviewed") return "blue";
  if (status === "Revision requested") return "amber";
  if (status === "Declined") return "rose";
  return "neutral";
}

export default function Offers({
  state,
  samples,
  reply,
  consult,
  busy,
  en,
}: {
  state: State;
  samples: boolean;
  reply: (d: object) => void;
  consult: (id: string) => void;
  busy: boolean;
  en: boolean;
}) {
  const isBuyer = state.me.role === "buyer";
  const items = state.offers.filter(
    (o) => !samples || o.status === "Sample requested",
  );
  if (!items.length)
    return (
      <EmptyState
        icon={
          samples ? <Package aria-hidden="true" /> : <Inbox aria-hidden="true" />
        }
        title={
          isBuyer
            ? samples
              ? en
                ? "No samples requested yet"
                : "Belum ada permintaan sampel"
              : en
                ? "No incoming proposals yet"
                : "Belum ada penawaran masuk"
            : en
              ? "No proposals sent yet"
              : "Belum ada penawaran terkirim"
        }
        action={
          !isBuyer ? (
            <a className="btn" href="/dashboard/pembeli">
              {en ? "Find buyers" : "Temukan pembeli"} <ArrowRight />
            </a>
          ) : samples ? (
            <a className="btn" href="/buyer/proposals">
              {en ? "View incoming proposals" : "Lihat penawaran masuk"}{" "}
              <ArrowRight />
            </a>
          ) : (
            <a className="btn" href="/buyer/suppliers">
              {en ? "Browse suppliers" : "Jelajahi pemasok"} <ArrowRight />
            </a>
          )
        }
      >
        {isBuyer
          ? samples
            ? en
              ? "When you request a sample on an incoming proposal, it will appear here for tracking."
              : "Saat Anda meminta sampel pada penawaran masuk, daftarnya akan muncul di sini."
            : en
              ? "Suppliers matching your brief can send formal FOB proposals here."
              : "Pemasok yang cocok dengan brief Anda dapat mengirimkan penawaran FOB resmi di sini."
          : en
            ? "Select a matched buyer to send an export proposal along with spec sheet and proforma invoice."
            : "Pilih pembeli yang cocok dengan profil produkmu untuk mengirim penawaran beserta spec sheet dan proforma invoice."}
      </EmptyState>
    );

  const locale = en ? "en-US" : "id-ID";
  return (
    <div className="offers-stack">
      {items.map((o) => {
        const totalUsd = o.snapshot.price * o.quantity;
        return (
          <article className="panel offer-card" key={o.id}>
            <div className="offer-card-head">
              <div>
                <span className="eyebrow">
                  {o.created.slice(0, 10)} · Ref #{o.id.slice(0, 8)}
                </span>
                <h2>{isBuyer ? o.fromName : o.toName}</h2>
              </div>
              <span className={"status-pill tone-" + statusTone(o.status)}>
                {en ? o.status : statusID[o.status] ?? o.status}
              </span>
            </div>

            <div className="offer-metrics">
              <div>
                <span>{en ? "Product & HS" : "Produk & HS"}</span>
                <strong>{o.snapshot.product}</strong>
                <small>HS {o.snapshot.hs}</small>
              </div>
              <div>
                <span>{en ? "Quantity & unit FOB" : "Kuantitas & FOB"}</span>
                <strong>
                  {o.quantity.toLocaleString(locale)} {o.snapshot.unit}
                </strong>
                <small>
                  USD {o.snapshot.price.toFixed(2)}/{o.snapshot.unit} · FOB{" "}
                  {o.snapshot.port || "Indonesia"}
                </small>
              </div>
              <div>
                <span>{en ? "Total FOB value" : "Total nilai FOB"}</span>
                <strong>
                  USD{" "}
                  {totalUsd.toLocaleString(locale, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </strong>
                <small>{en ? "Draft proforma value" : "Estimasi faktur"}</small>
              </div>
            </div>

            <p className="offer-message">{o.message}</p>

            {o.feedback && (
              <div className="offer-feedback">
                <strong>
                  {isBuyer
                    ? en
                      ? "Your response"
                      : "Balasan Anda"
                    : en
                      ? "Buyer notes"
                      : "Catatan pembeli"}
                </strong>
                <p>{o.feedback}</p>
              </div>
            )}

            <div className="offer-foot">
              <details className="offer-docs">
                <summary>
                  {en
                    ? "View spec sheet & proforma invoice"
                    : "Lihat lembar spesifikasi & proforma invoice"}
                </summary>
                <div className="offer-docs-body">
                  <Documents
                    p={o.snapshot}
                    offer={o}
                    company={o.fromName}
                    en={en}
                  />
                </div>
              </details>

              <div className="cta-row">
                <button
                  type="button"
                  className="btn ghost"
                  disabled={busy}
                  onClick={() => consult(isBuyer ? o.seller : o.buyer)}
                >
                  <MessagesSquare aria-hidden="true" />
                  {en ? "Open consultation" : "Buka konsultasi"}
                </button>
                {!isBuyer && o.status === "Revision requested" && (
                  <a className="btn" href="/dashboard/pembeli">
                    {en ? "Send revised proposal" : "Ajukan penawaran revisi"}{" "}
                    <ArrowRight />
                  </a>
                )}
              </div>
            </div>

            {isBuyer && ["Sent", "Reviewed"].includes(o.status) && (
              <form
                className="offer-reply-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  reply({
                    action: "reply",
                    id: o.id,
                    ...Object.fromEntries(new FormData(e.currentTarget)),
                  });
                }}
              >
                <div className="formgrid">
                  <label className="field">
                    <span>{en ? "Decision" : "Keputusan"}</span>
                    <select name="status" defaultValue="Reviewed">
                      {[
                        "Reviewed",
                        "Sample requested",
                        "Revision requested",
                        "Declined",
                      ].map((x) => (
                        <option key={x} value={x}>
                          {en ? x : statusID[x] ?? x}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>
                      {en
                        ? "Notes to supplier (required for revision)"
                        : "Catatan untuk pemasok (wajib untuk revisi)"}
                    </span>
                    <input
                      name="feedback"
                      maxLength={1200}
                      defaultValue={o.feedback}
                      placeholder={
                        en
                          ? "Add shipping, packaging, or sample instructions…"
                          : "Tambahkan instruksi pengiriman, kemasan, atau sampel…"
                      }
                    />
                  </label>
                </div>
                <button className="btn dark" disabled={busy}>
                  {en ? "Send response" : "Kirim balasan"} <ArrowRight />
                </button>
              </form>
            )}
          </article>
        );
      })}
    </div>
  );
}
