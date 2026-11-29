import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  // No optimiser without a server. Without this, next/image emits
  // /_next/image/?url=... srcsets that 404 on a static export.
  images: { unoptimized: true },
  output: 'export',
  skipTrailingSlashRedirect: true,
  trailingSlash: true,
  transpilePackages: ['@repo/shell'],
};

export default nextConfig;
