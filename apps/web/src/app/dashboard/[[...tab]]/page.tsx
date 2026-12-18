import type { Metadata } from "next";
import Workspace from "@/components/Workspace";
import { notFound } from "next/navigation";

const TITLES: Record<string, string> = {
  "": "Ringkasan",
  kesiapan: "Kesiapan & FOB",
  pembeli: "Pembeli",
  penawaran: "Penawaran",
  dokumen: "Dokumen",
  pasar: "Pasar",
  chat: "Konsultasi",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tab?: string[] }>;
}): Promise<Metadata> {
  const { tab } = await params;
  const key = tab?.[0] ?? "";
  return { title: TITLES[key] ?? "Ringkasan" };
}

export default async function Page({
  params,
}: {
  params: Promise<{ tab?: string[] }>;
}) {
  const { tab } = await params;
  if (tab && (tab.length > 1 || !(tab[0] in TITLES))) notFound();
  return <Workspace role="umkm" tab={tab?.[0] ?? ""} />;
}
