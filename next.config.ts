import type { NextConfig } from 'next'

// Served at the root of lineage.keivalya.com. Set NEXT_PUBLIC_BASE_PATH=/lineage
// to build a copy that lives under keivalya.com/lineage.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  reactStrictMode: true,
}

export default config
