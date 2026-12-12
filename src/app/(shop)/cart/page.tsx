import type { Metadata } from "next";
import { Suspense } from "react";
import { BuyerOnly } from "@/components/auth/buyer-only";
import { PageSkeleton } from "@/components/auth/require-role";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Giỏ hàng" };

// Giỏ hàng: gom theo shop, chọn món để mua, đổi số lượng / phân loại, xóa
export default function CartPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BuyerOnly>
      {/* CartView đọc ?select= trên URL (từ nút "Mua ngay") → đặt trong Suspense */}
        <CartView />
      </BuyerOnly>
    </Suspense>
  );
}
