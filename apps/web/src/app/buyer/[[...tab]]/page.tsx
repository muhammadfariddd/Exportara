import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import Workspace from "@/components/Workspace";
import { destination, type State } from "@/model";
import { readWorkspaceState } from "@/server/workspaceState";

export const runtime = "nodejs";

const TITLES: Record<string, string> = {
  "": "Overview",
  brief: "Buyer brief",
  suppliers: "Suppliers",
  proposals: "Incoming proposals",
  samples: "Samples",
  account: "Account",
  chat: "Consultations",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tab?: string[] }>;
}): Promise<Metadata> {
  const { tab } = await params;
  const key = tab?.[0] ?? "";
  return { title: TITLES[key] ?? "Overview" };
}

export default async function Page({
  params,
}: {
  params: Promise<{ tab?: string[] }>;
}) {
  const { tab } = await params;
  if (tab && (tab.length > 1 || !(tab[0] in TITLES))) notFound();
  const cookieStore = await cookies();
  const rawSession = cookieStore.get("session")?.value;
  if (!rawSession) redirect("/login?role=buyer");

  let initialState: State | null | undefined;
  try {
    initialState = await readWorkspaceState(rawSession);
  } catch (e) {
    console.error(e);
  }
  if (initialState === null) redirect("/login?role=buyer");
  if (initialState && initialState.me.role !== "buyer") {
    redirect(destination(initialState.me.role));
  }
  return (
    <Workspace
      role="buyer"
      tab={tab?.[0] ?? ""}
      initialState={initialState ?? undefined}
    />
  );
}
