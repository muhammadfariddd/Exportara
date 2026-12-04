"use client";
import { useState } from "react";
import guide from "@seed/corpus/guide.json";
export default function Guide() {
  const [q, set] = useState("");
  const [answer, setAnswer] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <details className="surface">
      <summary>Tanya panduan EXPORTARA</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            const r = await fetch("/api/assistant", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ q }),
            });
            setAnswer((await r.json()).answer);
          } catch {
            setAnswer("Panduan tidak tersedia. Coba lagi.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Pertanyaan tentang penggunaan aplikasi
          <input
            required
            maxLength={300}
            value={q}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <p>Topik tersedia · {guide.map((row) => row[0]).join(", ")}</p>
        <button className="btn" disabled={busy}>
          Cari jawaban
        </button>
      </form>
      <p role="status">{answer}</p>
    </details>
  );
}
