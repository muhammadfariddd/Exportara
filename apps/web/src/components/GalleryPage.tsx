"use client";

import { ArrowLeft } from "lucide-react";
import PublicNav, { useLanguage } from "@/components/ui/PublicNav";
import SiteFooter from "@/components/ui/SiteFooter";
import LandingChatbot from "@/components/LandingChatbot";
import { useDocumentTitle } from "@/components/ui/useDocumentTitle";
import GalleryTransitions from "@/components/GalleryTransitions";
import { activities, type Activity } from "@/gallery";
import { GalleryCard } from "./ExportGallery";

export default function GalleryPage({ activity }: { activity?: Activity }) {
  const { en, changeLang } = useLanguage();
  const copy = activity && (en ? activity.en : activity.id);
  useDocumentTitle(`${copy ? copy.title : en ? "Gallery" : "Galeri"} | Exportara`);
  return (
    <div className="activityPage" id="top">
      <PublicNav en={en} changeLang={changeLang} />
      <a href="/" className="aboutHome" aria-label={en ? "Exportara home" : "Beranda Exportara"}>
        <img src="/images/exportara-mark.svg" width={298} height={239} alt="" />Exportara
      </a>
      <main>
        {activity && copy ? (
          <>
            <a className="galleryBack" href={`/galeri#${activity.slug}`} data-gallery-link={activity.slug} data-gallery-direction="back"><ArrowLeft aria-hidden="true" />{en ? "Back to gallery" : "Kembali ke galeri"}</a>
            <article className="activityStory">
              <img
                src={activity.image}
                width={activity.width}
                height={activity.height}
                alt={copy.alt}
                data-gallery-photo={activity.slug}
              />
              <div><h1>{copy.title}</h1><p>{copy.description}</p></div>
            </article>
          </>
        ) : (
          <>
            <h1>{en ? "Activity gallery" : "Galeri kegiatan"}</h1>
            <div className="activityPair">
              {activities.map(item => <div id={item.slug} key={item.slug}><GalleryCard activity={item} en={en} /></div>)}
            </div>
          </>
        )}
      </main>
      <SiteFooter en={en} />
      <LandingChatbot en={en} />
      <GalleryTransitions />
    </div>
  );
}
