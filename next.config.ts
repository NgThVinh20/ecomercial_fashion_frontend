import type { NextConfig } from "next";

// Địa chỉ backend Express (khai báo trong .env.local, mặc định chạy ở máy)
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  // Trình duyệt chỉ gọi cùng địa chỉ với frontend (localhost:3001/api/v1/...),
  // Next.js chuyển tiếp sang backend → không cần bật CORS ở backend
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${BACKEND_URL}/api/v1/:path*` }];
  },

  // Ảnh sản phẩm lưu trên Cloudinary
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};

export default nextConfig;
