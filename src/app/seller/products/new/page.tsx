import type { Metadata } from "next";
import { NewProductForm } from "./new-product-form";

export const metadata: Metadata = { title: "Thêm sản phẩm" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function NewProductPage() {
  return <NewProductForm />;
}
