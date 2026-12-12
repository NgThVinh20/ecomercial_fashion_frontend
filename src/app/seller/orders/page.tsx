import type { Metadata } from "next";
import { Suspense } from "react";
import { SellerOrders } from "./seller-orders";

export const metadata: Metadata = { title: "Đơn hàng" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function SellerOrdersPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <SellerOrders />
    </Suspense>
  );
}
