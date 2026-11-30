/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep development artifacts separate from production build output.
  // This avoids runtime chunk/manifest conflicts when `next dev` and `next build`
  // are run around the same time in different terminals.
  distDir:
    process.env.NEXT_DIST_DIR ||
    (process.env.NODE_ENV === "development" ? ".next-dev" : ".next"),
  images: {
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "placehold.co",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "ik.imagekit.io",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  experimental: {
    optimizePackageImports: ["@heroui/react"],
  },
  async redirects() {
    return [
      // The server's test-series notifications link to /student-test-series/<id or slug>
      // (also stored on existing notifications). /test-series/[slug] accepts both.
      {
        source: "/student-test-series/:id",
        destination: "/test-series/:id",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
