import { notFound } from "next/navigation";
import GalleryPage from "@/components/GalleryPage";
import { activities } from "@/gallery";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return activities.map(({ slug }) => ({ slug }));
}
export const dynamicParams = false;

async function getActivity(params: Props["params"]) {
  const { slug } = await params;
  const activity = activities.find(item => item.slug === slug);
  if (!activity) notFound();
  return activity;
}

export async function generateMetadata({ params }: Props) {
  const activity = await getActivity(params);
  return { title: `${activity.id.title} · Galeri Exportara` };
}

export default async function GalleryDetail({ params }: Props) {
  return <GalleryPage activity={await getActivity(params)} />;
}
