import type { Metadata } from "next";
import { Suspense } from "react";
import type { ProductDetail } from "@/lib/api/catalog-types";
import { tryGetPublic } from "@/lib/server/public-api";
import { ProductView, ProductViewSkeleton } from "./product-view";

export async function generateMetadata(props: PageProps<"/products/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const res = await tryGetPublic<{ data: ProductDetail }>(`/products/${encodeURIComponent(id)}`);
  return { title: res?.data.product_name ?? "Sản phẩm" };
}

// Chi tiết sản phẩm: ảnh, chọn màu / size, thêm vào giỏ, voucher, thông số, mô tả, đánh giá
export default function ProductPage(props: PageProps<"/products/[id]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-12">
      <Suspense fallback={<ProductViewSkeleton />}>
        <ProductView params={props.params} />
      </Suspense>
    </div>
  );
}
