import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false,
  // Share metadata must be in <head> for crawlers that do not run JavaScript.
  htmlLimitedBots: /.*/,
  experimental: { cpus: 4 },
};

export default nextConfig;
