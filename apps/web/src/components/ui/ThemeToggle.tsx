"use client";
import { Moon, Sun } from "lucide-react";

// Both icons are rendered on the server; CSS picks the visible one from the
// `dark` class on <html>, so there is no mount guard and no hydration mismatch.
export default function ThemeToggle({
  className = "",
  en = false,
}: {
  className?: string;
  en?: boolean;
}) {
  function toggle() {
    const root = document.documentElement;
    const dark = !root.classList.contains("dark");
    root.classList.toggle("dark", dark);
    try {
      localStorage.theme = dark ? "dark" : "light";
    } catch {
      // Storage may be unavailable; the theme still applies for this page.
    }
  }
  const label = en
    ? "Toggle light or dark theme"
    : "Ganti tema terang atau gelap";
  return (
    <button
      type="button"
      className={"icon-btn theme-toggle " + className}
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      <Sun aria-hidden="true" className="hidden dark:block" />
      <Moon aria-hidden="true" className="dark:hidden" />
    </button>
  );
}
