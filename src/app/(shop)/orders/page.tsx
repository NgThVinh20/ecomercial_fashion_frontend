import type { Metadata } from "next";
import { Suspense } from "react";
import { BuyerOnly } from "@/components/auth/buyer-only";
import { PageSkeleton } from "@/components/auth/require-role";
import { OrdersView } from "./orders-view";

export const metadata: Metadata = { title: "Đơn mua" };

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
