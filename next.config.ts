import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Forward analytics through this site so ad blockers that block PostHog's own
  // domains don't drop the events. On Netlify, the proxy rules in netlify.toml
  // handle /relay first; these rewrites cover `next start` and other hosts.
  // Keep the path in sync with ANALYTICS_PATH in src/lib/analytics.ts.
  async rewrites() {
    return [
      {
        source: "/relay/static/:path*",
        destination: "https://us-assets.i.posthog.com/static/:path*",
      },
      {
        source: "/relay/:path*",
        destination: "https://us.i.posthog.com/:path*",
      },
    ];
  },
  // PostHog's API paths end in a slash; don't redirect them.
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
