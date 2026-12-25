import { NextRequest, NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { readOnly, transaction } from "@/server/db";
import { answerExportQuestion, type ProfileContext } from "@/server/exportAssistant";

export const runtime = "nodejs";

const GUEST_COOKIE = "exportara_chat_id";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

function getQuestionLimit(): number {
  const parsed = Number.parseInt(process.env.CHATBOT_QUESTION_LIMIT || "6", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 6;
}

interface CallerIdentity {
  subject: string;
  authenticated: boolean;
  newGuestToken?: string;
  profile: ProfileContext | null;
}

async function resolveCaller(r: NextRequest): Promise<CallerIdentity> {
  const rawSession = r.cookies.get("session")?.value;
  if (rawSession) {
    const token = createHash("sha256").update(rawSession).digest("hex");
    const [row] = await readOnly((q) =>
      q(
        "SELECT a.id, a.name, a.role, a.profile FROM accounts a JOIN sessions s ON s.account=a.id WHERE s.token=? AND s.expiry>?",
        token,
        new Date().toISOString(),
      ),
    );
    if (row) {
      let parsed: Record<string, unknown> | null = null;
      try {
        parsed = row.profile ? JSON.parse(row.profile) : null;
      } catch {}
      return {
        subject: "acct:" + row.id,
        authenticated: true,
        profile: {
          role: row.role === "buyer" ? "buyer" : "umkm",
          name: row.name,
          sector: typeof parsed?.sector === "string" ? parsed.sector : undefined,
          product: typeof parsed?.product === "string" ? parsed.product : undefined,
          hs: typeof parsed?.hs === "string" ? parsed.hs : undefined,
          price: typeof parsed?.price === "number" ? parsed.price : undefined,
          maxPrice: typeof parsed?.maxPrice === "number" ? parsed.maxPrice : undefined,
          volume: typeof parsed?.volume === "number" ? parsed.volume : undefined,
          unit: typeof parsed?.unit === "string" ? parsed.unit : undefined,
          certifications:
            typeof parsed?.certifications === "string" ? parsed.certifications : undefined,
          checksCount: Array.isArray(parsed?.checks) ? parsed.checks.length : 0,
        },
      };
    }
  }

  const existingGuest = r.cookies.get(GUEST_COOKIE)?.value?.trim();
  if (existingGuest && /^[a-zA-Z0-9-]{16,64}$/.test(existingGuest)) {
    const hashed = createHash("sha256").update(existingGuest).digest("hex").slice(0, 32);
    return {
      subject: "guest:" + hashed,
      authenticated: false,
      profile: null,
    };
  }

  const freshToken = randomUUID();
  const hashed = createHash("sha256").update(freshToken).digest("hex").slice(0, 32);
  return {
    subject: "guest:" + hashed,
    authenticated: false,
    newGuestToken: freshToken,
    profile: null,
  };
}

function attachGuestCookie(res: NextResponse, token?: string): NextResponse {
  if (token) {
    res.cookies.set({
      name: GUEST_COOKIE,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: COOKIE_MAX_AGE,
    });
  }
  return res;
}

export async function GET(r: NextRequest) {
  const limit = getQuestionLimit();
  try {
    const caller = await resolveCaller(r);
    const [row] = await readOnly((q) =>
      q("SELECT count FROM chatbot_usage WHERE subject=?", caller.subject),
    );
    const used = Math.min(limit, Math.max(0, Number(row?.count || 0)));
    const remaining = Math.max(0, limit - used);
    const res = NextResponse.json(
      {
        used,
        limit,
        remaining,
        limitReached: remaining <= 0,
        authenticated: caller.authenticated,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
    return attachGuestCookie(res, caller.newGuestToken);
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { used: 0, limit, remaining: limit, limitReached: false, authenticated: false },
      { status: 200, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}

export async function POST(r: NextRequest) {
  const limit = getQuestionLimit();
  const errorReply = (answer: string, status = 400) =>
    NextResponse.json(
      { answer, sources: [], followUps: [], scope: "out_of_scope" },
      { status, headers: { "Cache-Control": "private, no-store" } },
    );

  if (
    !r.headers.get("content-type")?.includes("application/json") ||
    r.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return errorReply("Invalid request", 400);
  }

  const body = await r.json().catch(() => null);
  const question =
    typeof body?.q === "string"
      ? body.q.trim()
      : typeof body?.question === "string"
        ? body.question.trim()
        : "";
  const uiEn = body?.lang === "en" || body?.en === true;

  if (!question || question.length > 400) {
    return errorReply(
      uiEn
        ? "Please enter a valid question (up to 400 characters)."
        : "Masukkan pertanyaan yang valid (maksimal 400 karakter).",
      400,
    );
  }

  let caller: CallerIdentity;
  try {
    caller = await resolveCaller(r);
  } catch (e) {
    console.error(e);
    return errorReply("Gagal memeriksa sesi akun / Storage error", 500);
  }

  // Atomically check and consume 1 question quota from the account (max 6 per account)
  let quotaState: { allowed: boolean; used: number };
  try {
    const now = new Date().toISOString();
    quotaState = await transaction(async (q) => {
      const [existing] = await q(
        "SELECT count FROM chatbot_usage WHERE subject=?",
        caller.subject,
      );
      const current = Math.max(0, Number(existing?.count || 0));
      if (current >= limit) {
        return { allowed: false, used: current };
      }
      const next = current + 1;
      if (existing) {
        await q(
          "UPDATE chatbot_usage SET count=?, updated=? WHERE subject=?",
          String(next),
          now,
          caller.subject,
        );
      } else {
        await q(
          "INSERT INTO chatbot_usage(subject, count, updated) VALUES (?, ?, ?)",
          caller.subject,
          String(next),
          now,
        );
      }
      return { allowed: true, used: next };
    });
  } catch (e) {
    console.error(e);
    return errorReply("Gagal menyimpan kuota pertanyaan / Storage error", 500);
  }

  if (!quotaState.allowed) {
    const limitMsg = uiEn
      ? `You have reached the limit of ${limit} chatbot questions per account. Explore the full Export Guide or sign in with your account to continue inside the workspace.`
      : `Batas maksimal ${limit} pertanyaan per akun pada chatbot telah tercapai. Silakan buka halaman Panduan Ekspor untuk referensi lengkap${caller.authenticated ? "." : " atau masuk ke akunmu."}`;
    const res = NextResponse.json(
      {
        answer: limitMsg,
        sources: [],
        suggestedAction: {
          label: uiEn ? "Open Export Guide" : "Buka Panduan Ekspor",
          href: "/panduan",
        },
        followUps: [],
        scope: "out_of_scope",
        used: limit,
        limit,
        remaining: 0,
        limitReached: true,
      },
      { status: 429, headers: { "Cache-Control": "private, no-store" } },
    );
    return attachGuestCookie(res, caller.newGuestToken);
  }

  const result = await answerExportQuestion(question, {
    uiEn,
    profile: caller.profile,
  });
  const remaining = Math.max(0, limit - quotaState.used);

  const res = NextResponse.json(
    {
      ...result,
      used: quotaState.used,
      limit,
      remaining,
      limitReached: remaining <= 0,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
  return attachGuestCookie(res, caller.newGuestToken);
}
