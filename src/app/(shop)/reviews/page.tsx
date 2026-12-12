import type { Metadata } from "next";
import { Suspense } from "react";
import { BuyerOnly } from "@/components/auth/buyer-only";
import { PageSkeleton } from "@/components/auth/require-role";
import { ReviewsView } from "./reviews-view";

export const metadata: Metadata = { title: "Đánh giá của tôi" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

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
