import type { Metadata } from "next";
import { Suspense } from "react";
import { SellerOrderDetail } from "./seller-order-detail";

export const metadata: Metadata = { title: "Chi tiết đơn hàng" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function SellerOrderPage(props: PageProps<"/seller/orders/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <Loader params={props.params} />
    </Suspense>
  );
}

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SellerOrderDetail id={Number(id)} />;
}
