import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Store } from "lucide-react";
import { ProductGrid } from "@/components/catalog/product-card";
import { SectionHeading } from "@/components/catalog/section-heading";
import { VoucherCard } from "@/components/catalog/voucher-card";
import { ProductPurchase } from "@/components/product/product-purchase";
import { ProductReviews } from "@/components/product/product-reviews";
import { Button } from "@/components/ui/button";
import type { ProductDetail, ProductListItem, Voucher } from "@/lib/api/catalog-types";
import { getPublic, tryGetPublic } from "@/lib/server/public-api";

export async function ProductView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const { data: product } = await getPublic<{ data: ProductDetail }>(`/products/${id}`);

  const [shopVouchers, platformVouchers, sameShop] = await Promise.all([
    tryGetPublic<{ data: Voucher[] }>(`/shops/${product.shop.slug}/vouchers`),
    tryGetPublic<{ data: Voucher[] }>("/vouchers"),
    tryGetPublic<{ data: ProductListItem[] }>("/products", { shop: product.shop.id_shop, sort: "best_selling", limit: 5 }),
  ]);
  const vouchers = [
    ...(shopVouchers?.data ?? []).map((v) => ({ v, label: "Mã shop" })),
    ...(platformVouchers?.data ?? []).map((v) => ({ v, label: "Mã sàn" })),
  ].slice(0, 4);
  const others = (sameShop?.data ?? []).filter((p) => p.id_product !== product.id_product).slice(0, 4);
  const attributes = Object.entries(product.attributes ?? {}).filter(([, v]) => v !== "" && v != null);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary">Trang chủ</Link>
        {product.category.path.map((c) => (
          <span key={c.id_category} className="flex items-center gap-1">
            <ChevronRight className="size-3" />
            <Link href={`/products?category=${c.id_category}`} className="hover:text-primary">{c.category_name}</Link>
          </span>
        ))}
        <ChevronRight className="size-3" />
        <span className="line-clamp-1 text-foreground">{product.product_name}</span>
      </nav>

      <ProductPurchase product={product} />

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-8">
          {attributes.length > 0 && (
            <section className="rounded-xl bg-card p-5 shadow-sm">
              <h2 className="mb-4 text-lg font-medium">Thông số sản phẩm</h2>
              <table className="w-full text-sm">
                <tbody>
                  {attributes.map(([k, v]) => (
                    <tr key={k} className="border-b border-border/60 last:border-0">
                      <th scope="row" className="w-1/3 py-2.5 pr-4 text-left font-normal text-muted-foreground">{k}</th>
                      <td className="py-2.5">{String(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <section className="rounded-xl bg-card p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-medium">Mô tả sản phẩm</h2>
            {product.description ? (
              <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/90">{product.description}</p>
            ) : (
              <p className="text-sm text-muted-foreground">Người bán chưa thêm mô tả.</p>
            )}
          </section>

          <ProductReviews productId={product.id_product} />
        </div>

        <aside className="space-y-6">
          <section className="rounded-xl bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-primary">
                {product.shop.logo_url ? (
                  <Image src={product.shop.logo_url} alt={product.shop.shop_name} fill sizes="56px" className="object-cover" />
                ) : (
                  <Store className="size-6" />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{product.shop.shop_name}</p>
                <p className="text-xs text-muted-foreground">Shop đã được sàn duyệt</p>
              </div>
            </div>
            {product.shop.description && (
              <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{product.shop.description}</p>
            )}
            <Button variant="outline" className="mt-4 w-full" nativeButton={false} render={<Link href={`/shops/${product.shop.slug}`} />}>
              Xem shop
            </Button>
          </section>

          {vouchers.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-medium">Voucher có thể dùng</h2>
              <p className="text-xs text-muted-foreground">Sao chép mã rồi nhập ở bước thanh toán.</p>
              {vouchers.map(({ v, label }) => (
                <VoucherCard key={`${label}-${v.code}`} voucher={v} label={label} compact />
              ))}
            </section>
          )}
        </aside>
      </div>

      {others.length > 0 && (
        <section className="mt-12">
          <SectionHeading eyebrow="Cùng shop" title={`Sản phẩm khác của ${product.shop.shop_name}`} href={`/shops/${product.shop.slug}`} linkLabel="Vào shop" />
          <ProductGrid products={others} />
        </section>
      )}
    </>
  );
}

export function ProductViewSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-2" aria-busy="true">
      <div className="aspect-[3/4] animate-pulse rounded-xl bg-muted" />
      <div className="space-y-4">
        <div className="h-8 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-5 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-10 w-1/2 animate-pulse rounded bg-muted" />
        <div className="h-24 w-full animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
