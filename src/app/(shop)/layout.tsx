import { ShopFrame } from "@/components/layout/shop-frame";

// Các trang của người mua (trừ trang chủ app/page.tsx, trang chủ tự bọc ShopFrame)
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <ShopFrame>{children}</ShopFrame>;
}
