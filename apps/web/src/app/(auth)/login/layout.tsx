import type { Metadata } from "next";
import "@/styles/workspace.css";

export const metadata: Metadata = {
  title: "Masuk",
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
