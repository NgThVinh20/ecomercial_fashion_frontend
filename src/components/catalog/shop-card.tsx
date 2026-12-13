import Image from "next/image";
import Link from "next/link";
import { MapPin, Package, Star, Store } from "lucide-react";
import type { ShopCard } from "@/lib/api/catalog-types";
import { formatCount, formatRating } from "@/lib/format";
import { cn } from "@/lib/utils";

// Thẻ shop trong kết quả tìm shop: logo, tên, tỉnh/thành, số sản phẩm, điểm đánh giá
export function ShopCardLink({ shop, compact = false }: { shop: ShopCard; compact?: boolean }) {
  const { stats } = shop;
  return (
    <Link
      href={`/shops/${shop.slug}`}
      className="group flex items-start gap-3 rounded-xl bg-surface-low p-3 transition-shadow hover:shadow-md"
    >
      <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-primary">
        {shop.logo_url ? (
          <Image src={shop.logo_url} alt="" fill sizes="56px" className="object-cover" />
        ) : (
          <Store className="size-6" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium group-hover:text-primary">{shop.shop_name}</span>
        {shop.province && (
          <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3" /> {shop.province}
          </span>
        )}
        {!compact && shop.description && (
          <span className="mt-1 line-clamp-2 block text-xs text-muted-foreground">{shop.description}</span>
        )}
        <span className={cn("mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground")}>
          <span className="flex items-center gap-1">
            <Package className="size-3" /> {formatCount(stats.product_count)} sản phẩm
          </span>
          {stats.rating_count > 0 && (
            <span className="flex items-center gap-1">
              <Star className="size-3 fill-amber-500 text-amber-500" /> {formatRating(stats.rating_avg)} ({stats.rating_count})
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}
