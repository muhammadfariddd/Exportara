"use client";
import Documents from "./Documents";
import { State } from "@/model";
const statusID: Record<string, string> = {
  Sent: "Terkirim",
  Reviewed: "Ditinjau",
  "Sample requested": "Sampel diminta",
  "Revision requested": "Revisi diminta",
  Declined: "Ditolak",
};
export default function Offers({
  state,
  samples,
  reply,
  busy,
}: {
  state: State;
  samples: boolean;
  reply: (d: object) => void;
  busy: boolean;
}) {
  const en = state.me.role === "buyer";
  const items = state.offers.filter(
    (o) => !samples || o.status === "Sample requested",
  );
  if (!items.length)
    return (
      <div className="surface">
        {en
          ? samples
            ? "No samples requested yet."
            : "No incoming proposals yet."
          : "Belum ada penawaran."}{" "}
        {!en && (
          <a className="underline" href="/dashboard/pembeli">
            Pilih pembeli
          </a>
        )}
      </div>
    );
  return items.map((o) => (
    <article className="surface" key={o.id}>
      <div className="between flex-wrap">
        <span className="eyebrow">
          {o.created.slice(0, 10)} · {o.id.slice(0, 8)}
        </span>
        <b className="badge">{en ? o.status : statusID[o.status]}</b>
      </div>
      <h2>{en ? o.fromName : o.toName}</h2>
      <h3>
        {o.snapshot.product} · {o.quantity} {o.snapshot.unit} · USD{" "}
        {(o.snapshot.price * o.quantity).toFixed(2)}
      </h3>
      <p>{o.message}</p>
      {o.feedback && (
        <blockquote>
          {en ? "Your reply" : "Balasan pembeli"} · {o.feedback}
        </blockquote>
      )}
      <details>
        <summary>{en ? "View documents" : "Lihat dokumen"}</summary>
        <Documents p={o.snapshot} offer={o} company={o.fromName} en={en} />
      </details>
      {!en && o.status === "Revision requested" && (
        <a className="underline" href="/dashboard/pembeli">
          Ajukan penawaran baru
        </a>
      )}
      {en && ["Sent", "Reviewed"].includes(o.status) && (
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            reply({
              action: "reply",
              id: o.id,
              ...Object.fromEntries(new FormData(e.currentTarget)),
            });
          }}
        >
          <label>
            Response
            <select name="status">
              {[
                "Reviewed",
                "Sample requested",
                "Revision requested",
                "Declined",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Notes (required for revisions)
            <textarea
              name="feedback"
              maxLength={1200}
              defaultValue={o.feedback}
            />
          </label>
          <button className="btn" disabled={busy}>
            Send response
          </button>
        </form>
      )}
    </article>
  ));
}
