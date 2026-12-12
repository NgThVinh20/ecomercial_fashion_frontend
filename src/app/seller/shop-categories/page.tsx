import type { Metadata } from "next";
import { ShopCategoriesManager } from "./shop-categories-manager";

export const metadata: Metadata = { title: "Danh mục shop" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function ShopCategoriesPage() {
  return <ShopCategoriesManager />;
}
