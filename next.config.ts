import type { NextConfig } from "next";

const AGENT_CORS = [{ key: "Access-Control-Allow-Origin", value: "*" }];

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/agents/agent-manifest.json", headers: AGENT_CORS },
      { source: "/agents/kwacha_commerce.network.json", headers: AGENT_CORS },
      { source: "/agents/links.json", headers: AGENT_CORS },
      { source: "/agents/agent-mcp.json", headers: AGENT_CORS },
      { source: "/agents/.well-known/:path*", headers: AGENT_CORS },
      { source: "/.well-known/:path*", headers: AGENT_CORS },
      {
        source: "/agents/runtime/sandbox-worker.js",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
