import Image from "next/image";
import Link from "next/link";
import Form from "next/form";
import { BadgeCheck, CalendarDays, ChevronRight, Package, Search, ShoppingBag, Star, Store } from "lucide-react";
import { ProductGrid } from "@/components/catalog/product-card";
import { SectionHeading } from "@/components/catalog/section-heading";
import { UrlPagination } from "@/components/catalog/url-pagination";
import { VoucherCard } from "@/components/catalog/voucher-card";
import type { PageMeta, ProductListItem, ShopCategory, ShopProfile, Voucher } from "@/lib/api/catalog-types";
import { SORTS } from "@/lib/catalog-params";
import { formatCount, formatMonthYear, formatRating } from "@/lib/format";
import { getPublic, tryGetPublic } from "@/lib/server/public-api";
import { cn } from "@/lib/utils";

type SP = Record<string, string | string[] | undefined>;
type ShopQuery = { tab?: string; q?: string; sort?: string; page?: string };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

function readQuery(sp: SP): ShopQuery {
  const tab = one(sp.tab);
  const sort = one(sp.sort);
  return {
    tab: tab && (tab === "profile" || /^\d+$/.test(tab)) ? tab : undefined,
    q: one(sp.q),
    sort: sort && SORTS.some((s) => s.value === sort) ? sort : undefined,
    page: one(sp.page),
  };
}

function href(slug: string, cur: ShopQuery, change: Partial<ShopQuery>) {
  const next = { ...cur, ...change };
  if (!("page" in change)) delete next.page;
  const p = new URLSearchParams();
  for (const k of ["tab", "q", "sort", "page"] as const) if (next[k]) p.set(k, next[k]!);
  const qs = p.toString();
  return `/shops/${slug}${qs ? `?${qs}` : ""}`;
}

export async function ShopView({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const { slug: rawSlug } = await params;
  const slug = encodeURIComponent(rawSlug);
  const query = readQuery(await searchParams);
  const { data: shop } = await getPublic<{ data: ShopProfile }>(`/shops/${slug}`);
  const isProfile = query.tab === "profile";

  const [vouchers, categories, featured, products] = await Promise.all([
    tryGetPublic<{ data: Voucher[] }>(`/shops/${slug}/vouchers`),
    tryGetPublic<{ data: ShopCategory[] }>(`/shops/${slug}/categories`),
    tryGetPublic<{ data: ProductListItem[] }>(`/shops/${slug}/products/featured`),
    isProfile
      ? Promise.resolve(null)
      : tryGetPublic<{ data: ProductListItem[]; meta: PageMeta }>(`/shops/${slug}/products`, {
          shop_category: query.tab,
          q: query.q,
          sort: query.sort,
          page: query.page,
          limit: 20,
        }),
  ]);
  const cats = categories?.data ?? [];
  const featuredItems = featured?.data ?? [];
  const rating = Number(shop.stats.rating_avg);

  const tabs = [
    { key: undefined, label: "Tất cả sản phẩm" },
    ...cats.map((c) => ({ key: String(c.id_shop_category), label: c.name })),
    { key: "profile", label: "Hồ sơ shop" },
  ];

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary">Trang chủ</Link>
        <ChevronRight className="size-3" />
        <span className="text-foreground">{shop.shop_name}</span>
      </nav>

      {/* Ảnh bìa + thông tin shop */}
      <section className="overflow-hidden rounded-xl bg-card shadow-sm">
        <div className="relative h-40 bg-[linear-gradient(135deg,#e9ddd7_0%,#b9aaa3_55%,#7a5e55_100%)] sm:h-56 lg:h-64">
          {shop.cover_url && (
            <Image src={shop.cover_url} alt={`Ảnh bìa ${shop.shop_name}`} fill priority sizes="100vw" className="object-cover" />
          )}
        </div>
        <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:px-8">
          <span className="relative -mt-12 flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-brand-soft text-primary shadow-sm sm:size-28">
            {shop.logo_url ? (
              <Image src={shop.logo_url} alt={shop.shop_name} fill sizes="112px" className="object-cover" />
            ) : (
              <Store className="size-10" />
            )}
          </span>
          <div className="min-w-0 flex-1 space-y-2 sm:pt-4">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">{shop.shop_name}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
                <BadgeCheck className="size-3.5" /> Đã được sàn duyệt
              </span>
            </div>
            {shop.description && <p className="line-clamp-2 text-sm text-muted-foreground">{shop.description}</p>}
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Star className="size-4 fill-amber-500 text-amber-500" />
                {shop.stats.rating_count > 0 ? (
                  <>
                    <b className="text-foreground">{formatRating(rating)}</b>/5 ({formatCount(shop.stats.rating_count)} đánh giá)
                  </>
                ) : (
                  "Chưa có đánh giá"
                )}
              </span>
              <span className="flex items-center gap-1">
                <Package className="size-4" /> <b className="text-foreground">{shop.stats.product_count}</b> sản phẩm
              </span>
              <span className="flex items-center gap-1">
                <ShoppingBag className="size-4" /> Đã bán <b className="text-foreground">{formatCount(shop.stats.total_sold)}</b>
              </span>
              <span className="flex items-center gap-1">
                <CalendarDays className="size-4" /> Tham gia {formatMonthYear(shop.created_at)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {(vouchers?.data.length ?? 0) > 0 && (
        <section className="mt-8">
          <h2 className="mb-4 text-lg font-medium">Ưu đãi từ {shop.shop_name}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {vouchers!.data.map((v) => (
              <VoucherCard key={v.code} voucher={v} label="Mã shop" />
            ))}
          </div>
        </section>
      )}

      {featuredItems.length > 0 && !isProfile && !query.tab && !query.q && (
        <section className="mt-10">
          <SectionHeading eyebrow="Shop chọn lọc" title="Sản phẩm nổi bật" />
          <ProductGrid products={featuredItems.slice(0, 4)} />
        </section>
      )}

      {/* Tab + tìm kiếm + sắp xếp */}
      <section className="mt-10">
        <div className="flex flex-col gap-3 border-b border-border/70 lg:flex-row lg:items-end lg:justify-between">
          <div className="-mb-px flex gap-1 overflow-x-auto">
            {tabs.map((t) => {
              const on = query.tab === t.key;
              return (
                <Link
                  key={t.key ?? "all"}
                  href={href(rawSlug, { sort: query.sort }, { tab: t.key })}
                  className={cn(
                    "shrink-0 border-b-2 px-3 py-2.5 text-sm whitespace-nowrap transition-colors",
                    on ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.label}
                </Link>
              );
            })}
          </div>
          {!isProfile && (
            <Form action={`/shops/${rawSlug}`} className="mb-2 flex w-full items-center gap-2 rounded-lg bg-surface-low px-3 lg:w-72" key={query.q ?? ""}>
              {query.tab && <input type="hidden" name="tab" value={query.tab} />}
              {query.sort && <input type="hidden" name="sort" value={query.sort} />}
              <Search className="size-4 text-muted-foreground" />
              <input
                name="q"
                defaultValue={query.q}
                placeholder={`Tìm trong ${shop.shop_name}`}
                aria-label="Tìm trong shop"
                className="h-9 flex-1 bg-transparent text-sm outline-none"
              />
            </Form>
          )}
        </div>

        {isProfile ? (
          <ShopProfileTab shop={shop} categories={cats} />
        ) : (
          <div className="mt-5 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">Sắp xếp:</span>
              {SORTS.map((s) => {
                const on = (query.sort ?? "newest") === s.value;
                return (
                  <Link
                    key={s.value}
                    href={href(rawSlug, query, { sort: s.value === "newest" ? undefined : s.value })}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs transition-colors",
                      on ? "border-primary bg-primary font-semibold text-primary-foreground" : "hover:border-primary/60",
                    )}
                  >
                    {s.label}
                  </Link>
                );
              })}
              {query.q && (
                <span className="ml-auto text-sm text-muted-foreground">
                  Kết quả cho “{query.q}”:{" "}
                  <Link href={href(rawSlug, query, { q: undefined })} className="text-primary hover:underline">
                    bỏ tìm
                  </Link>
                </span>
              )}
            </div>
            {products && products.data.length > 0 ? (
              <>
                <ProductGrid products={products.data} />
                <UrlPagination
                  page={products.meta.page}
                  totalPages={products.meta.total_pages}
                  hrefFor={(p) => href(rawSlug, query, { page: p === 1 ? undefined : String(p) })}
                />
              </>
            ) : (
              <p className="rounded-xl bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">
                {products ? "Không có sản phẩm phù hợp." : "Không tải được sản phẩm của shop."}
              </p>
            )}
          </div>
        )}
      </section>
    </>
  );
}

function ShopProfileTab({ shop, categories }: { shop: ShopProfile; categories: ShopCategory[] }) {
  const rows: [string, string][] = [
    ["Tên shop", shop.shop_name],
    ["Tham gia", formatMonthYear(shop.created_at)],
    ["Sản phẩm đang bán", String(shop.stats.product_count)],
    ["Đã bán", formatCount(shop.stats.total_sold)],
    [
      "Đánh giá",
      shop.stats.rating_count > 0
        ? `${formatRating(Number(shop.stats.rating_avg))}/5 (${shop.stats.rating_count} đánh giá)`
        : "Chưa có đánh giá",
    ],
  ];
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="rounded-xl bg-card p-5 shadow-sm">
        <h2 className="mb-3 text-lg font-medium">Giới thiệu</h2>
        <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/90">
          {shop.description || "Shop chưa thêm phần giới thiệu."}
        </p>
        {categories.length > 0 && (
          <>
            <h3 className="mt-6 mb-2 text-sm font-semibold">Danh mục của shop</h3>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <Link
                  key={c.id_shop_category}
                  href={`/shops/${shop.slug}?tab=${c.id_shop_category}`}
                  className="rounded-full bg-secondary/60 px-3 py-1 text-xs hover:bg-secondary"
                >
                  {c.name} ({c.product_count})
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
      <table className="h-fit w-full rounded-xl bg-card text-sm shadow-sm">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k} className="border-b border-border/60 last:border-0">
              <th scope="row" className="px-5 py-3 text-left font-normal text-muted-foreground">{k}</th>
              <td className="px-5 py-3 text-right font-medium">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ShopViewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-64 animate-pulse rounded-xl bg-muted" />
      <div className="h-10 w-1/2 animate-pulse rounded bg-muted" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    </div>
  );
}
