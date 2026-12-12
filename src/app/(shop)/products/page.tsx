import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductGridSkeleton } from "@/components/catalog/product-card";
import { ProductListing } from "./product-listing";

export const metadata: Metadata = { title: "Sản phẩm" };

// Danh sách sản phẩm: tìm kiếm, lọc theo danh mục / khoảng giá / số sao, sắp xếp, phân trang (tất cả trên URL)
export default function ProductsPage(props: PageProps<"/products">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-12">
      <Suspense fallback={<ProductGridSkeleton count={12} />}>
        <ProductListing searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
