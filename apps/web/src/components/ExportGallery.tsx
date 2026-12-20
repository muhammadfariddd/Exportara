"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { activities, type Activity } from "@/gallery";
import "@/styles/gallery.css";

export function GalleryCard({ activity, en }: { activity: Activity; en: boolean }) {
  const copy = en ? activity.en : activity.id;
  return (
    <a className="activityCard" href={`/galeri/${activity.slug}`} data-gallery-link={activity.slug} data-gallery-direction="forward">
      <span className="activityFrame">
        <img
          loading="lazy"
          src={activity.image}
          width={activity.width}
          height={activity.height}
          alt={copy.alt}
          data-gallery-photo={activity.slug}
        />
      </span>
      <span className="activityCaption">{copy.title}<ArrowUpRight aria-hidden="true" /></span>
    </a>
  );
}

export default function ExportGallery({ en }: { en: boolean }) {
  const section = useRef<HTMLElement>(null);
  const seed = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!("IntersectionObserver" in window) || !("ResizeObserver" in window)) return;
    const root = section.current!;
    const tile = seed.current!;
    const media = matchMedia("(prefers-reduced-motion:no-preference)");
    let frame = 0;
    let visible = false;
    function draw() {
      frame = 0;
      if (!media.matches || !visible) return;
      const box = root.getBoundingClientRect();
      const start = tile.getBoundingClientRect();
      const launch = tile.parentElement!.offsetHeight;
      const p = Math.max(0, Math.min(1, -box.top / launch));
      const top = (start.top - box.top) * (1 - p) + launch * p;
      const right = (box.right - start.right) * (1 - p);
      const bottom = (box.bottom - start.bottom) * (1 - p);
      const left = (start.left - box.left) * (1 - p);
      root.style.setProperty("--paper-cut", `inset(${top}px ${right}px ${bottom}px ${left}px)`);
      root.style.setProperty("--paper-shift", Math.max(-24, Math.min(24, (box.top + launch) / 18)) + "px");
      root.dataset.ready = "true";
    }
    function schedule() {
      if (visible && !frame) frame = requestAnimationFrame(draw);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }, { rootMargin: "100px" });
    const resize = new ResizeObserver(schedule);
    observer.observe(root);
    resize.observe(root);
    resize.observe(tile);
    window.addEventListener("scroll", schedule, { passive: true });
    media.addEventListener("change", schedule);
    return () => {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      media.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <section id="galeri" ref={section} className="fieldGallery" data-lens-zone aria-labelledby="gallery-heading">
      <div className="galleryLaunch">
        <span ref={seed} aria-hidden="true" />
        <h2 id="gallery-heading">{en ? "Gallery" : "Galeri"}</h2>
      </div>
      <div className="galleryPaper">
        <div className="galleryContents">
          <div className="fieldHeading">
            <h3>{en ? "From workshop to port" : "Dari perajin ke pelabuhan"}</h3>
            <a className="allActivities" href="/galeri">{en ? "View all activities" : "Lihat semua kegiatan"}<ArrowUpRight aria-hidden="true" /></a>
          </div>
          <div className="activityPair">
            {activities.slice(0, 4).map(activity => <GalleryCard key={activity.slug} activity={activity} en={en} />)}
          </div>
        </div>
      </div>
    </section>
  );
}
