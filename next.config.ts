import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Add a webpack rule to treat Markdown files as source assets.
  // This prevents the dev server from failing when packages include
  // non-JS assets like CHANGELOG.md being imported or referenced.
  webpack: (config, { isServer }) => {
    config.module = config.module || { rules: [] };
    config.module.rules.push({
      test: /\.md$/,
      type: "asset/source",
    });
    return config;
  },
  // Provide an explicit turbopack config to avoid Next.js failing
  // when a `webpack` configuration is present. An empty object
  // tells Next/Turbopack to proceed with default Turbopack behavior.
  turbopack: {},
};

export default nextConfig;
