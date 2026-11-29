import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  output: 'export',
  trailingSlash: true,
  transpilePackages: ['@repo/shell'],
};

export default nextConfig;
