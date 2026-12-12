import type { Metadata } from "next";
import { Suspense } from "react";
import { BuyerOnly } from "@/components/auth/buyer-only";
import { PageSkeleton } from "@/components/auth/require-role";
import { CheckoutView } from "./checkout-view";

export const metadata: Metadata = { title: "Thanh toán" };

// Thanh toán: /checkout?items=<id các món trong giỏ>
export default function CheckoutPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BuyerOnly>
        <CheckoutView />
      </BuyerOnly>
    </Suspense>
  );
}
