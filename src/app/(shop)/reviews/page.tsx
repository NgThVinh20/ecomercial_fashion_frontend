import type { Metadata } from "next";
import { Suspense } from "react";
import { BuyerOnly } from "@/components/auth/buyer-only";
import { PageSkeleton } from "@/components/auth/require-role";
import { ReviewsView } from "./reviews-view";

export const metadata: Metadata = { title: "Đánh giá của tôi" };

// Đánh giá sản phẩm đã mua: tab "Chờ đánh giá" (dòng hàng của đơn đã hoàn tất) và "Đã đánh giá"
export default function ReviewsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BuyerOnly>
        <ReviewsView />
      </BuyerOnly>
    </Suspense>
  );
}
