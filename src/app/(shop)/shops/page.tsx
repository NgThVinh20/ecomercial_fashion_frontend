import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopListing } from "./shop-listing";

export const metadata: Metadata = { title: "Cửa hàng" };

// Tìm shop theo tên, lọc theo tỉnh/thành, phân trang (tất cả trên URL)
export default function ShopsPage(props: PageProps<"/shops">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-12">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
        <ShopListing searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
