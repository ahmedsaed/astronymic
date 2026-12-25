import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  devIndicators: false,
  experimental: { cpus: 4 },
};

export default nextConfig;
