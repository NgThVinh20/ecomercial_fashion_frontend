import type { Metadata } from "next";
import { ShopSettings } from "./shop-settings";

export const metadata: Metadata = { title: "Hồ sơ cửa hàng" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function ShopSettingsPage() {
  return <ShopSettings />;
}
