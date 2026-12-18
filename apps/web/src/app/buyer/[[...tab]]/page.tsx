import type { Metadata } from "next";
import Workspace from "@/components/Workspace";
import { notFound } from "next/navigation";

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
  return <Workspace role="buyer" tab={tab?.[0] ?? ""} />;
}
