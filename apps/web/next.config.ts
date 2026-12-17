import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  transpilePackages: ['@desenvolva/core', '@desenvolva/content'],
  images: { unoptimized: true },
};

export default config;
