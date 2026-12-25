"use client";

import { useEffect, useRef, useState } from "react";

// Red and green encode the horizontal and vertical bend of the glass rim.
function lensMap() {
  const canvas = document.createElement("canvas");
  const size = canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const pixels = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) * 2 / size - 1;
      const dy = (y + 0.5) * 2 / size - 1;
      const radius = Math.hypot(dx, dy);
      const bend = Math.sin(Math.PI * Math.min(1, radius)) * radius * radius;
      const offset = (y * size + x) * 4;
      pixels.data[offset] = 128 + dx * bend * 190;
      pixels.data[offset + 1] = 128 + dy * bend * 190;
      pixels.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL();
}

export default function LandingGlass() {
  const [intro, setIntro] = useState(false);
  const [map, setMap] = useState("");
  const lens = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active), (prefers-reduced-transparency: reduce)");
    if (reduce.matches || location.hash || scrollY > 0) return;
    try {
      if (sessionStorage.getItem("exportara-intro-seen") === "1") return;
      sessionStorage.setItem("exportara-intro-seen", "1");
    } catch {}
    setIntro(true);
  }, []);

  useEffect(() => {
    if (!intro) return;
    const stop = () => setIntro(false);
    const timer = setTimeout(stop, 2900);
    window.addEventListener("keydown", stop);
    window.addEventListener("pointerdown", stop);
    window.addEventListener("wheel", stop, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", stop);
      window.removeEventListener("pointerdown", stop);
      window.removeEventListener("wheel", stop);
    };
  }, [intro]);

  useEffect(() => {
    const node = lens.current!;
    const media = matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)");
    let x = 0, y = 0, targetX = 0, targetY = 0;
    let frame = 0, inside = false;
    function hide() {
      inside = false;
      node.hidden = true;
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function follow() {
      frame = 0;
      const hit = document.elementFromPoint(targetX, targetY);
      if (!inside || !media.matches || !hit?.closest("[data-lens-zone]") ||
          hit.closest("dialog, aside, nav, button, a:not(.activityCard)") || document.querySelector(".glassOpening")) {
        node.hidden = true;
        return;
      }
      if (node.hidden) { x = targetX; y = targetY; }
      x += (targetX - x) * 0.22;
      y += (targetY - y) * 0.22;
      node.hidden = false;
      node.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
      if (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.3) schedule();
    }
    function schedule() { if (inside && !frame) frame = requestAnimationFrame(follow); }
    function move(event: PointerEvent) {
      if (!media.matches || event.pointerType !== "mouse") { hide(); return; }
      inside = true;
      targetX = event.clientX;
      targetY = event.clientY;
      schedule();
    }
    function configure() {
      hide();
      if (media.matches) setMap(lensMap());
    }
    configure();
    media.addEventListener("change", configure);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    return () => {
      hide();
      media.removeEventListener("change", configure);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", schedule);
      document.documentElement.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
    };
  }, []);

  return <>
    {intro && <div className="glassOpening" aria-hidden="true">
      <div className="openingTile"><i /><img src="/images/exportara-mark.svg" width={298} height={239} alt="" /></div>
    </div>}
    <svg width="0" height="0" aria-hidden="true" style={{position:"absolute", pointerEvents:"none"}}>
      <filter id="exportara-refraction" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
        {map && <feImage href={map} width="100%" height="100%" preserveAspectRatio="none" result="bend" />}
        <feDisplacementMap in="SourceGraphic" in2="bend" scale="72" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
    <div ref={lens} className="glassCursor" hidden aria-hidden="true" />
  </>;
}
