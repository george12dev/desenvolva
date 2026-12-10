import type { NextConfig } from "next";

/* Exportação estática: o frontend é só HTML/JS e pode ser hospedado de graça
   (Vercel, Cloudflare Pages, Netlify). Toda a lógica e os dados ficam na API. */
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  transpilePackages: ["@desenvolva/shared", "@desenvolva/kit"],
  images: { unoptimized: true },
  devIndicators: false
};
export default config;
