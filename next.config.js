/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Enable standalone output for Docker (smaller image size)
  output: 'standalone',
  // Optional: Enable compression
  compress: true,
}

module.exports = nextConfig

