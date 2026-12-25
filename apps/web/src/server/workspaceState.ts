import { createHash } from "node:crypto";
import { readOnly, Query } from "@/server/db";
import { references } from "@/server/references";
import { Account, Proposal, Role, State, sectors } from "@/model";

const digest = (s: string) => createHash("sha256").update(s).digest("hex");

function toAccount(row: Record<string, string>): Account {
  return {
    id: row.id,
    name: row.name,
    role: row.role as Role,
    updated: row.updated,
    profile: row.profile ? JSON.parse(row.profile) : null,
  };
}

export async function readWorkspaceState(
  rawSession?: string,
): Promise<State | null> {
  if (!rawSession) return null;
  const key = digest(rawSession);
  const now = new Date().toISOString();
  return readOnly(async (q: Query) => {
    const [row] = await q(
      "SELECT a.* FROM accounts a JOIN sessions s ON s.account=a.id WHERE s.token=? AND s.expiry>?",
      key,
      now,
    );
    if (!row) return null;
    const me = toAccount(row);
    const isDemo = row.scope !== "live";
    const demoSector = isDemo
      ? sectors.find((s) => row.scope.endsWith("-" + s.id))?.id
      : undefined;
    const [rows, offerRows, reviewRows] = await Promise.all([
      q(
        "SELECT id,name,role,updated,profile FROM accounts WHERE scope=? AND profile IS NOT NULL",
        row.scope,
      ),
      q(
        "SELECT payload FROM offers WHERE seller=? OR buyer=?",
        me.id,
        me.id,
      ),
      q(
        "SELECT supplier, COUNT(*) AS n, AVG(rating) AS avg FROM reviews GROUP BY supplier",
      ),
    ]);
    const members = rows.map(toAccount);
    for (const item of members)
      if (item.id !== me.id && item.profile) item.profile.checks = [];
    let referenceError = false;
    try {
      members.push(...references(isDemo));
    } catch (e) {
      console.error(e);
      referenceError = true;
    }
    const offers: Proposal[] = offerRows
      .map((x) => JSON.parse(x.payload))
      .sort((a, b) => b.created.localeCompare(a.created));
    const memberIds = new Set(members.map((m) => m.id));
    const ratings = reviewRows
      .filter((x) => memberIds.has(x.supplier))
      .map((x) => ({
        id: x.supplier,
        count: Number(x.n),
        average: Math.round(Number(x.avg) * 10) / 10,
      }));
    return {
      me,
      referenceError,
      demo: isDemo,
      demoSector,
      members,
      offers,
      ratings,
    };
  });
}
