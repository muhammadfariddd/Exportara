"use client";

import { useEffect } from "react";

/**
 * Keeps document.title synchronized with client language/tab state, even when
 * Next.js 16 streaming metadata reconciles <head><title> after hydration.
 */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    if (!title) return;
    function apply() {
      const titles = document.head.querySelectorAll("title");
      if (titles.length > 1) {
        for (let i = 1; i < titles.length; i++) titles[i].remove();
      }
      if (document.title !== title) {
        document.title = title;
      }
    }
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [title]);
}
