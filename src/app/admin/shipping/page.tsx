import type { Metadata } from "next";
import { ShippingManager } from "./shipping-manager";

export const metadata: Metadata = { title: "Vận chuyển" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function AdminShippingPage() {
  return <ShippingManager />;
}
