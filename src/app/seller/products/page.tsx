import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductsTable } from "./products-table";

export const metadata: Metadata = { title: "Sản phẩm" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function SellerProductsPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <ProductsTable />
    </Suspense>
  );
}
