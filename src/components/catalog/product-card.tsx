import Image from "next/image";
import Link from "next/link";
import { io } from "next/cache";
import { ImageOff, Star } from "lucide-react";
import type { ProductListItem } from "@/lib/api/catalog-types";
import { formatCount, formatRating, formatVnd } from "@/lib/format";

const NEW_DAYS = 7;

/** Giờ hiện tại (ms). Chỉ gọi sau `await io()` để Next.js không đưa giá trị này vào phần prerender. */
const currentTime = () => Date.now();

// Thẻ sản phẩm trong lưới (theo Stitch: ảnh dọc 3:4, tên shop, tên, giá, đánh giá, lượt bán)
export function ProductCard({ product, now }: { product: ProductListItem; now: number }) {
  // Badge "Mới": đăng trong 7 ngày gần đây
  const isNew = now - new Date(product.created_at).getTime() < NEW_DAYS * 86_400_000;
  const rating = Number(product.rating_avg);

  return (
    <Link
      href={`/products/${product.id_product}`}
      className="group flex flex-col overflow-hidden rounded-xl bg-card shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-surface-low">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.product_name}
            fill
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <ImageOff className="absolute inset-0 m-auto size-8 text-muted-foreground" />
        )}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
          {isNew && (
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-primary-foreground uppercase">
              Mới
            </span>
          )}
          {product.is_featured && (
            <span className="rounded-full bg-background/90 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase">
              Nổi bật
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="truncate text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {product.shop.shop_name}
          {product.shop.province && <span className="font-normal normal-case"> · {product.shop.province}</span>}
        </p>
        <p className="line-clamp-2 min-h-10 text-sm font-medium group-hover:text-primary">{product.product_name}</p>
        <p className="mt-auto font-semibold text-primary">{formatVnd(product.min_price)}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {product.rating_count > 0 && (
            <span className="flex items-center gap-0.5">
              <Star className="size-3 fill-amber-500 text-amber-500" />
              {formatRating(rating)} ({product.rating_count})
            </span>
          )}
          <span>Đã bán {formatCount(product.sold_count)}</span>
        </div>
      </div>
    </Link>
  );
}

export async function ProductGrid({ products, className }: { products: ProductListItem[]; className?: string }) {
  // Cache Components: đọc giờ hiện tại phải sau io(), nếu không Next.js báo lỗi blocking-prerender-current-time
  await io();
  const now = currentTime();
  return (
    <div className={className ?? "grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4"}>
      {products.map((p) => (
        <ProductCard key={p.id_product} product={p} now={now} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl bg-card shadow-sm">
          <div className="aspect-[3/4] animate-pulse bg-muted" />
          <div className="space-y-2 p-3">
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}
