import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@desenvolva/kit/theme.css";
import { AppProvider } from "@/components/app-context";
import { SwRegister } from "@/components/sw-register";
import { BusyBar } from "@/components/busy-bar";

export const metadata: Metadata = {
  title: "DESENVOLVA",
  description: "Uma jornada para viver com mais liberdade.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon-192.png" },
  appleWebApp: { capable: true, title: "DESENVOLVA", statusBarStyle: "black-translucent" },
  // Google Search Console: prova que o domínio é seu (pedido para publicar o login do Google). Ver docs/OAUTH-GOOGLE.md
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } } : {})
};
export const viewport: Viewport = { themeColor: "#0b0f1d", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Sora:wght@400;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        <AppProvider>{children}</AppProvider>
        <BusyBar />
        <SwRegister />
      </body>
    </html>
  );
}
