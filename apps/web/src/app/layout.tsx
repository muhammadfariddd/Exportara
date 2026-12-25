import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@/styles/tokens.css";
import "@/styles/site.css";
export const metadata: Metadata = {
  title: {
    default: "Exportara",
    template: "%s | Exportara",
  },
  description:
    "Cek kesiapan ekspor, temukan pembeli dan ajukan penawaran melalui Exportara.",
};
// Applies the saved theme before paint so dark mode never flashes light.
// Wrapped in try/catch because localStorage can throw in private/embedded modes.
const THEME_SCRIPT = `try{var d=localStorage.theme==='dark'||(!('theme' in localStorage)&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}`;
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
