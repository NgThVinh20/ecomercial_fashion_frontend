import type { Metadata } from "next";
import { Suspense } from "react";
import type { ShopProfile } from "@/lib/api/catalog-types";
import { tryGetPublic } from "@/lib/server/public-api";
import { ShopView, ShopViewSkeleton } from "./shop-view";

export async function generateMetadata(props: PageProps<"/shops/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const res = await tryGetPublic<{ data: ShopProfile }>(`/shops/${encodeURIComponent(slug)}`);
  return { title: res?.data.shop_name ?? "Shop" };
}

// Trang shop công khai (theo thiết kế Stitch): ảnh bìa, logo, thống kê, voucher, sản phẩm nổi bật,
// tab danh mục của shop + Hồ sơ shop, tìm trong shop, sắp xếp, phân trang
export default function ShopPage(props: PageProps<"/shops/[slug]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-12">
      <Suspense fallback={<ShopViewSkeleton />}>
        <ShopView params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
