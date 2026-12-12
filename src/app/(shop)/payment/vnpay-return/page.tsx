import type { Metadata } from "next";
import { Suspense } from "react";
import { BuyerOnly } from "@/components/auth/buyer-only";
import { PageSkeleton } from "@/components/auth/require-role";
import { VnpayReturnView } from "./vnpay-return-view";

export const metadata: Metadata = { title: "Kết quả thanh toán" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

// VNPay đưa trình duyệt về đây (VNP_RETURN_URL của backend = http://localhost:3001/payment/vnpay-return)
export default function VnpayReturnPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BuyerOnly>
        <VnpayReturnView />
      </BuyerOnly>
    </Suspense>
  );
}
