/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@lemonhub/shared"],
  images: {
    remotePatterns: [],
    unoptimized: true,
  },
};

module.exports = nextConfig;
