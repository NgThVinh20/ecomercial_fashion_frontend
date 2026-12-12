import type { Metadata } from "next";
import { BuyerOnly } from "@/components/auth/buyer-only";
import { OpenShopView } from "./open-shop-view";

export const metadata: Metadata = { title: "Mở shop" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

// Đăng ký mở shop (CUSTOMER), xem trạng thái duyệt, sửa / gửi lại hồ sơ
export default function OpenShopPage() {
  return (
    <BuyerOnly>
      <OpenShopView />
    </BuyerOnly>
  );
}
