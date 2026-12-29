import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js queries npm for security advisories even in npm's offline mode.
  experimental: {
    agentUpgrade:
      process.env.npm_config_offline === "true" ? false : "security",
  },
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
