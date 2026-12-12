import type { Metadata } from "next";
import { Suspense } from "react";
import { BuyerOnly } from "@/components/auth/buyer-only";
import { PageSkeleton } from "@/components/auth/require-role";
import { OrderDetailView } from "./order-detail-view";

export const metadata: Metadata = { title: "Chi tiết đơn hàng" };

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
