"use client";
import { useRef, useState } from "react";
import { Listing, Proposal } from "@/model";
import { FileCheck2, FileSpreadsheet, Printer } from "lucide-react";

export default function Documents({
  p,
  company,
  offer,
  en = false,
}: {
  p: Listing;
  company: string;
  offer?: Proposal;
  en?: boolean;
}) {
  const [invoice, setInvoice] = useState(false),
    [quantity, setQuantity] = useState(offer?.quantity || p.volume),
    [to, setTo] = useState(offer?.toName || "");
  const sheet = useRef<HTMLElement>(null);
  const valid =
    !invoice ||
    (Number.isInteger(quantity) &&
      quantity > 0 &&
      quantity <= 1e8 &&
      !!to.trim());
  return (
    <div className="docs-wrap">
      <div className="docs-toolbar">
        <div
          className="seg-pills"
          data-second={invoice ? "true" : "false"}
          role="tablist"
          aria-label={en ? "Document type" : "Jenis dokumen"}
        >
          <button
            type="button"
            role="tab"
            aria-selected={!invoice}
            onClick={() => setInvoice(false)}
            className={"seg-pill" + (!invoice ? " active" : "")}
          >
            <FileCheck2 aria-hidden="true" />
            <span>{en ? "Spec sheet" : "Lembar spesifikasi"}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={invoice}
            onClick={() => setInvoice(true)}
            className={"seg-pill" + (invoice ? " active" : "")}
          >
            <FileSpreadsheet aria-hidden="true" />
            <span>{en ? "Proforma invoice" : "Proforma invoice"}</span>
          </button>
        </div>
        <button
          type="button"
          disabled={!valid}
          className="btn ghost docs-print-btn"
          onClick={() => {
            const panel = sheet.current;
            if (!panel) return;
            const copy = panel.cloneNode(true) as HTMLElement;
            copy.id = "paper";
            document.body.append(copy);
            let timer: ReturnType<typeof setTimeout> | undefined;
            const cleanup = () => {
              clearTimeout(timer);
              copy.remove();
              window.removeEventListener("afterprint", cleanup);
            };
            window.addEventListener("afterprint", cleanup, { once: true });
            window.print();
            timer = setTimeout(cleanup, 60_000);
          }}
        >
          <Printer aria-hidden="true" />
          {en ? "Print / Save PDF" : "Cetak / Simpan PDF"}
        </button>
      </div>

      {invoice && !offer && (
        <div className="panel formgrid docs-inputs">
          <label className="field">
            <span>{en ? "Buyer company name" : "Nama perusahaan pembeli"}</span>
            <input
              name="consignee"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              maxLength={120}
              placeholder={en ? "e.g. Nordic Roasters AB" : "Contoh: Nordic Roasters AB"}
            />
          </label>
          <label className="field">
            <span>{en ? `Quantity (${p.unit})` : `Jumlah pesanan (${p.unit})`}</span>
            <input
              name="order-quantity"
              type="number"
              min="1"
              max="100000000"
              value={quantity || ""}
              onChange={(e) => setQuantity(+e.target.value)}
            />
          </label>
        </div>
      )}

      <article
        key={invoice ? "proforma" : "spec"}
        className="sheet doc-sheet ws-doc-stage"
        lang="en"
        ref={sheet}
      >
        <div className="doc-sheet-head">
          <div>
            <div className="eyebrow">{company} · Indonesia</div>
            <h2>
              {invoice ? "Proforma invoice · Draft" : "Product specification"}
            </h2>
          </div>
          <div className="doc-sheet-meta">
            <span suppressHydrationWarning>
              Date: {(offer?.created || new Date().toISOString()).slice(0, 10)}
            </span>
            {offer && <span>Ref: #{offer.id.slice(0, 8)}</span>}
          </div>
        </div>
        {invoice && (
          <p className="doc-buyer-line">
            <strong>Consignee / Buyer:</strong> {to || "-"}
          </p>
        )}
        <h3>{p.product}</h3>
        <p>{p.description}</p>
        <dl>
          {[
            ["HS code", p.hs],
            ["Monthly capacity", p.volume.toLocaleString("en-US") + " " + p.unit],
            ["Certificates (self-reported)", p.certifications || "None listed"],
            ["Unit FOB price", "USD " + p.price.toFixed(2) + " / " + p.unit],
            ["Delivery term", "FOB " + (p.port || "Indonesia")],
            ...(invoice
              ? [
                  ["Order quantity", quantity.toLocaleString("en-US") + " " + p.unit],
                  [
                    "Total amount (USD)",
                    "USD " +
                      (quantity * p.price).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }),
                  ],
                ]
              : []),
          ].map(([l, v]) => (
            <div key={l}>
              <dt>{l}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {invoice && (
          <p className="doc-terms">
            Payment terms, shipment lead time, and proforma validity to be
            confirmed in consultation.
          </p>
        )}
      </article>
    </div>
  );
}
