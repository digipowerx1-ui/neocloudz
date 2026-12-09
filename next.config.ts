import type { NextConfig } from "next";

// ponytail: subdomains serve a static coming-soon page; swap for real apps when they exist
const COMING_SOON_HOSTS = ["console.neocloudz.com", "api.neocloudz.com", "tokenfactory.neocloudz.com"];
// ponytail: same trick for one-off static pages; add a line per subdomain
const STATIC_HOSTS: Record<string, string> = { "webinar.neocloudz.com": "/webinar.html" };
// /landing-page is a separate Next.js app deployed on Vercel (repo shivanisharma33/neo), proxied here (multi-zones).
// Its page is at the zone's root; its assets live under /landing-page/... (assetPrefix "/landing-page").
const LANDING_PAGE_ORIGIN = process.env.LANDING_PAGE_ORIGIN ?? "https://neo-wheat-iota.vercel.app";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.31.45"],
  async redirects() {
    return [{ source: "/coming-soon.html", destination: "/coming-soon", permanent: true }];
  },
  async rewrites() {
    return {
      beforeFiles: [
        ...COMING_SOON_HOSTS.map((host) => ({
          source: "/((?!_next/|images/|favicon\\.ico|coming-soon\\.html).*)",
          has: [{ type: "host" as const, value: host }],
          destination: "/coming-soon.html",
        })),
        ...Object.entries(STATIC_HOSTS).map(([host, page]) => ({
          source: "/((?!_next/|api/|images/|favicon\\.ico).*)",
          has: [{ type: "host" as const, value: host }],
          destination: page,
        })),
      ],
      afterFiles: [
        { source: "/coming-soon", destination: "/coming-soon.html" },
        { source: "/webinar", destination: "/webinar.html" },
        { source: "/landing-page", destination: `${LANDING_PAGE_ORIGIN}/` },
        { source: "/landing-page/:path+", destination: `${LANDING_PAGE_ORIGIN}/landing-page/:path+` },
      ],
    };
  },
};

export default nextConfig;
