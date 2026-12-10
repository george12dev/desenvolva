import type { NextConfig } from "next";

/* Admin de conteúdo: app separado, também exportado como HTML estático.
   Hospede num endereço próprio (ex.: admin-desenvolva.vercel.app) e inclua esse endereço em WEB_ORIGIN na API. */
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  transpilePackages: ["@desenvolva/shared", "@desenvolva/kit"],
  images: { unoptimized: true },
  devIndicators: false
};
export default config;
