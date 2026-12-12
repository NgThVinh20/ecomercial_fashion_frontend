import type { Metadata } from "next";
import { Suspense } from "react";
import { BuyerOnly } from "@/components/auth/buyer-only";
import { PageSkeleton } from "@/components/auth/require-role";
import { OrderDetailView } from "./order-detail-view";

export const metadata: Metadata = { title: "Chi tiết đơn hàng" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function OrderDetailPage(props: PageProps<"/orders/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BuyerOnly>
        <OrderDetailLoader params={props.params} />
      </BuyerOnly>
    </Suspense>
  );
}

async function OrderDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetailView id={Number(id)} />;
}
