import type { Metadata } from "next";
import { Suspense } from "react";
import { BuyerOnly } from "@/components/auth/buyer-only";
import { PageSkeleton } from "@/components/auth/require-role";
import { OrdersView } from "./orders-view";

export const metadata: Metadata = { title: "Đơn mua" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

// Đơn mua: mỗi thẻ là một đơn con (một shop), lọc theo trạng thái bằng ?status=
export default function OrdersPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BuyerOnly>
        <OrdersView />
      </BuyerOnly>
    </Suspense>
  );
}
