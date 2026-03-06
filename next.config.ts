import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfjs-dist is client-side only — no canvas server alias needed
  async redirects() {
    return [
      {
        source: "/project/:path*",
        destination: "/panel/yazi/project/:path*",
        permanent: true,
      },
      {
        source: "/yazi",
        destination: "/panel/yazi",
        permanent: true,
      },
      {
        source: "/yazi/:path*",
        destination: "/panel/yazi/:path*",
        permanent: true,
      },
      {
        source: "/editor",
        destination: "/panel/editor",
        permanent: true,
      },
      {
        source: "/editor/:path*",
        destination: "/panel/editor/:path*",
        permanent: true,
      },
      {
        source: "/sekil",
        destination: "/panel/sekil",
        permanent: true,
      },
      {
        source: "/sekil/:path*",
        destination: "/panel/sekil/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
