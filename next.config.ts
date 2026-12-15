import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // lets the course book and title morph between /courses and /courses/[slug] (real routes, so SEO is unchanged)
  experimental: {
    viewTransition: true,
    // admin uploads university logos and letters through server actions (Vercel caps request bodies at 4.5 MB)
    serverActions: { bodySizeLimit: "4.5mb" },
  },
};

export default nextConfig;
