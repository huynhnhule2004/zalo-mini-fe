import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        // Bạn có thể thêm port và pathname nếu muốn
        // port: '3000',
        // pathname: '/media/image/**',
      },
    ],
  },
};

export default nextConfig;
