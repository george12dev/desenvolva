import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@desenvolva/kit/theme.css";
import "./admin.css";
import { AdminProvider } from "@/components/admin-context";

export const metadata: Metadata = {
  title: "DESENVOLVA · Admin",
  description: "Administração de conteúdo do DESENVOLVA.",
  icons: { icon: "/icon.svg" },
  robots: { index: false, follow: false }
};
export const viewport: Viewport = { themeColor: "#12171b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400..700&family=Literata:ital,opsz,wght@0,7..72,500;0,7..72,600;1,7..72,400&display=swap" rel="stylesheet" />
      </head>
      <body><AdminProvider>{children}</AdminProvider></body>
    </html>
  );
}
