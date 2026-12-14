// Các khối dữ liệu của trang chủ (Server Component, đặt trong <Suspense> ở page.tsx).
// Trang chủ không có API riêng: dùng lại GET /products (sort=newest, best_selling, category=) và GET /vouchers.
import Image from "next/image";
import Link from "next/link";
import { Shirt } from "lucide-react";
import { ProductGrid } from "@/components/catalog/product-card";
import { SectionHeading } from "@/components/catalog/section-heading";
import { VoucherCard } from "@/components/catalog/voucher-card";
import type { CategoryNode, PageMeta, ProductListItem, Voucher } from "@/lib/api/catalog-types";
import { tryGetPublic } from "@/lib/server/public-api";

type ProductPage = { data: ProductListItem[]; meta: PageMeta };

// Danh mục cấp 1, ảnh lấy từ sản phẩm bán chạy nhất của danh mục đó (danh mục không có ảnh riêng)
export async function FeaturedCategories() {
  const tree = await tryGetPublic<{ data: CategoryNode[] }>("/categories");
  const roots = (tree?.data ?? []).slice(0, 6);
  if (roots.length === 0) return null;

  const cards = await Promise.all(
    roots.map(async (c) => {
      const res = await tryGetPublic<ProductPage>("/products", { category: c.id_category, sort: "best_selling", limit: 1 });
      return { ...c, image: res?.data[0]?.image ?? null, total: res?.meta.total ?? 0 };
    }),
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 lg:px-12">
      <SectionHeading eyebrow="Danh mục đặc trưng" title="Cảm hứng mặc đẹp mỗi ngày" href="/products" linkLabel="Xem tất cả sản phẩm" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((c) => (
          <Link
            key={c.id_category}
            href={`/products?category=${c.id_category}`}
            className="group flex flex-col items-center gap-3 rounded-xl bg-card p-3 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-surface-low">
              {c.image ? (
                <Image src={c.image} alt={c.category_name} fill sizes="(min-width: 1024px) 15vw, 45vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
              ) : (
                <Shirt className="absolute inset-0 m-auto size-10 text-primary/50" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold group-hover:text-primary">{c.category_name}</p>
              <p className="text-xs text-muted-foreground">{c.total} sản phẩm</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

// Voucher sàn đang diễn ra (khách sao chép mã, dán khi thanh toán)
export async function PlatformVouchers() {
  const res = await tryGetPublic<{ data: Voucher[] }>("/vouchers");
  const vouchers = (res?.data ?? []).slice(0, 6);
  if (vouchers.length === 0) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 lg:px-12">
      <SectionHeading eyebrow="Ưu đãi của sàn" title="Voucher đang diễn ra" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {vouchers.map((v) => (
          <VoucherCard key={v.code} voucher={v} label="Mã sàn" />
        ))}
      </div>
    </section>
  );
}

export async function ProductSection({
  eyebrow,
  title,
  sort,
}: {
  eyebrow: string;
  title: string;
  sort: "newest" | "best_selling";
}) {
  const res = await tryGetPublic<ProductPage>("/products", { sort, limit: 8 });
  const products = res?.data ?? [];
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 lg:px-12">
      <SectionHeading eyebrow={eyebrow} title={title} href={`/products?sort=${sort}`} />
      {products.length > 0 ? (
        <ProductGrid products={products} />
      ) : (
        <p className="rounded-xl bg-card p-8 text-center text-sm text-muted-foreground">Chưa có sản phẩm nào.</p>
      )}
    </section>
  );
}
