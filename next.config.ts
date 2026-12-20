import type { NextConfig } from "next";

// NFT card images are served from this site (/nft-img/...), because wallets fetch images through their own
// servers and often fail to load them from the r2.dev address. The files still live in R2.
const imageBase = (process.env.NEXT_PUBLIC_CARD_IMAGES_URL ?? "").trim().replace(/\/+$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return imageBase ? [{ source: "/nft-img/:file", destination: `${imageBase}/:file` }] : [];
  },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;