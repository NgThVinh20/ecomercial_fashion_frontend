import Link from "next/link";
import Form from "next/form";
import { ChevronRight, MapPin, SlidersHorizontal, Star, X } from "lucide-react";
import { ProductGrid } from "@/components/catalog/product-card";
import { UrlPagination } from "@/components/catalog/url-pagination";
import { Button } from "@/components/ui/button";
import { ShopCardLink } from "@/components/catalog/shop-card";
import type { CategoryNode, PageMeta, ProductListItem, ProvinceCount, ShopCard } from "@/lib/api/catalog-types";
import { hrefWith, readFilters, SORTS, type ProductFilters } from "@/lib/catalog-params";
import { formatVnd } from "@/lib/format";
import { tryGetPublic } from "@/lib/server/public-api";
import { cn } from "@/lib/utils";

const BASE = "/products";
const LIMIT = 24;

// Tìm danh mục theo id trong cây, kèm đường dẫn từ gốc
function findPath(nodes: CategoryNode[], id: number, path: CategoryNode[] = []): CategoryNode[] | null {
  for (const n of nodes) {
    if (n.id_category === id) return [...path, n];
    const found = findPath(n.children, id, [...path, n]);
    if (found) return found;
  }
  return null;
}

export async function ProductListing({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = readFilters(await searchParams);
  const [tree, provinceRes, shopRes, result] = await Promise.all([
    tryGetPublic<{ data: CategoryNode[] }>("/categories"),
    tryGetPublic<{ data: ProvinceCount[] }>("/shops/provinces"),
    // Tìm từ khóa thì gợi ý luôn các shop trùng tên
    filters.q
      ? tryGetPublic<{ data: ShopCard[]; meta: PageMeta }>("/shops", { q: filters.q, province: filters.province, limit: 3 })
      : Promise.resolve(null),
    tryGetPublic<{ data: ProductListItem[]; meta: PageMeta }>("/products", { ...filters, limit: LIMIT }),
  ]);
  const categories = tree?.data ?? [];
  // Chỉ liệt kê tỉnh/thành đang có shop; giữ tỉnh đang chọn dù không còn shop để người dùng bỏ lọc được
  const provinces = (provinceRes?.data ?? []).filter((x) => x.shop_count > 0 || x.province === filters.province);
  const path = filters.category ? findPath(categories, Number(filters.category)) : null;
  const current = path?.[path.length - 1];
  const title = filters.q ? `Kết quả cho “${filters.q}”` : (current?.category_name ?? "Tất cả sản phẩm");
  const page = result?.meta.page ?? 1;

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary">Trang chủ</Link>
        <ChevronRight className="size-3" />
        <Link href={BASE} className="hover:text-primary">Sản phẩm</Link>
        {path?.map((c) => (
          <span key={c.id_category} className="flex items-center gap-1">
            <ChevronRight className="size-3" />
            <Link href={`${BASE}?category=${c.id_category}`} className="hover:text-primary">{c.category_name}</Link>
          </span>
        ))}
      </nav>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 rounded-xl bg-surface-low p-5">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">Fashion Market TLU</p>
          <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">{title}</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          {result ? `${result.meta.total} sản phẩm` : "Không tải được danh sách sản phẩm"}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
        {/* Bộ lọc: thanh bên trên màn hình lớn, thu gọn trên điện thoại */}
        <aside>
          <details className="group rounded-xl bg-card p-4 shadow-sm lg:open:block" open>
            <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold lg:hidden">
              <SlidersHorizontal className="size-4" /> Bộ lọc
            </summary>
            <Filters filters={filters} categories={categories} currentPath={path} provinces={provinces} />
          </details>
        </aside>

        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-card p-2.5 shadow-sm">
            <span className="px-2 text-sm text-muted-foreground">Sắp xếp:</span>
            {SORTS.map((s) => {
              const active = (filters.sort ?? "newest") === s.value;
              return (
                <Link
                  key={s.value}
                  href={hrefWith(BASE, filters, { sort: s.value === "newest" ? undefined : s.value })}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm transition-colors",
                    active ? "bg-primary font-semibold text-primary-foreground" : "hover:bg-muted",
                  )}
                >
                  {s.label}
                </Link>
              );
            })}
          </div>

          <ActiveFilters filters={filters} categoryName={current?.category_name} />

          {shopRes && shopRes.data.length > 0 && (
            <section aria-label="Shop phù hợp" className="rounded-xl bg-card p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">Shop phù hợp với “{filters.q}”</h2>
                <Link
                  href={`/shops?q=${encodeURIComponent(filters.q!)}`}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  {shopRes.meta.total > shopRes.data.length ? `Xem tất cả ${shopRes.meta.total} shop` : "Xem trang shop"}
                </Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {shopRes.data.map((s) => (
                  <ShopCardLink key={s.id_shop} shop={s} compact />
                ))}
              </div>
            </section>
          )}

          {result && result.data.length > 0 ? (
            <>
              <ProductGrid products={result.data} className="grid grid-cols-2 gap-4 md:grid-cols-3" />
              <UrlPagination
                page={page}
                totalPages={result.meta.total_pages}
                hrefFor={(p) => hrefWith(BASE, filters, { page: p === 1 ? undefined : String(p) })}
              />
            </>
          ) : (
            <div className="rounded-xl bg-card p-10 text-center shadow-sm">
              <p className="font-medium">Không có sản phẩm phù hợp</p>
              <p className="mt-1 text-sm text-muted-foreground">Thử bỏ bớt bộ lọc hoặc tìm với từ khóa khác.</p>
              <Button variant="outline" className="mt-4" nativeButton={false} render={<Link href={BASE} />}>
                Xem tất cả sản phẩm
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function Filters({
  filters,
  categories,
  currentPath,
  provinces,
}: {
  filters: ProductFilters;
  categories: CategoryNode[];
  currentPath: CategoryNode[] | null;
  provinces: ProvinceCount[];
}) {
  const openIds = new Set(currentPath?.map((c) => c.id_category));
  const renderNodes = (nodes: CategoryNode[], depth: number) => (
    <ul className={cn("space-y-0.5", depth > 0 && "mt-0.5 ml-3 border-l pl-2")}>
      {nodes.map((n) => {
        const active = String(n.id_category) === filters.category;
        return (
          <li key={n.id_category}>
            <Link
              href={hrefWith(BASE, filters, { category: String(n.id_category) })}
              className={cn(
                "block rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted",
                active && "bg-secondary/60 font-semibold text-primary",
              )}
            >
              {n.category_name}
            </Link>
            {openIds.has(n.id_category) && n.children.length > 0 && renderNodes(n.children, depth + 1)}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="mt-4 space-y-6 lg:mt-0">
      <div>
        <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Danh mục</p>
        <Link
          href={hrefWith(BASE, filters, { category: undefined })}
          className={cn(
            "block rounded-md px-2 py-1.5 text-sm hover:bg-muted",
            !filters.category && "bg-secondary/60 font-semibold text-primary",
          )}
        >
          Tất cả
        </Link>
        {renderNodes(categories, 0)}
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Khoảng giá (₫)</p>
        <Form action={BASE} className="space-y-2" key={`${filters.min_price ?? ""}-${filters.max_price ?? ""}`}>
          {/* giữ các bộ lọc khác khi gửi form */}
          {(["q", "category", "min_rating", "province", "sort"] as const).map((k) =>
            filters[k] ? <input key={k} type="hidden" name={k} value={filters[k]} /> : null,
          )}
          <div className="flex items-center gap-2">
            <input
              name="min_price"
              type="number"
              min={0}
              step={1000}
              defaultValue={filters.min_price}
              placeholder="Từ"
              aria-label="Giá từ"
              className="h-9 w-full min-w-0 rounded-lg bg-surface-low px-2.5 text-sm outline-none focus:ring-1 focus:ring-ring"
            />
            <span className="text-muted-foreground">–</span>
            <input
              name="max_price"
              type="number"
              min={0}
              step={1000}
              defaultValue={filters.max_price}
              placeholder="Đến"
              aria-label="Giá đến"
              className="h-9 w-full min-w-0 rounded-lg bg-surface-low px-2.5 text-sm outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <Button type="submit" size="sm" className="w-full">
            Áp dụng
          </Button>
        </Form>
      </div>

      {provinces.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            <MapPin className="size-3.5" /> Địa chỉ shop
          </p>
          <div className="space-y-0.5">
            <Link
              href={hrefWith(BASE, filters, { province: undefined })}
              className={cn("block rounded-md px-2 py-1.5 text-sm hover:bg-muted", !filters.province && "bg-secondary/60 font-semibold text-primary")}
            >
              Tất cả tỉnh/thành
            </Link>
            {provinces.map((x) => {
              const active = filters.province === x.province;
              return (
                <Link
                  key={x.province}
                  href={hrefWith(BASE, filters, { province: x.province })}
                  className={cn(
                    "flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-muted",
                    active && "bg-secondary/60 font-semibold text-primary",
                  )}
                >
                  <span>{x.province}</span>
                  <span className="text-xs text-muted-foreground">{x.shop_count} shop</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Đánh giá</p>
        <div className="space-y-0.5">
          {[5, 4, 3].map((r) => {
            const active = filters.min_rating === String(r);
            return (
              <Link
                key={r}
                href={hrefWith(BASE, filters, { min_rating: active ? undefined : String(r) })}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm hover:bg-muted",
                  active && "bg-secondary/60 font-semibold text-primary",
                )}
              >
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className={cn("size-3.5", i < r ? "fill-amber-500 text-amber-500" : "text-amber-500/30")} />
                ))}
                <span>{r === 5 ? "5 sao" : `từ ${r} sao`}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ActiveFilters({ filters, categoryName }: { filters: ProductFilters; categoryName?: string }) {
  const chips: { label: string; remove: Partial<ProductFilters> }[] = [];
  if (filters.q) chips.push({ label: `Từ khóa: ${filters.q}`, remove: { q: undefined } });
  if (filters.category) chips.push({ label: categoryName ?? "Danh mục", remove: { category: undefined } });
  if (filters.min_price || filters.max_price) {
    const from = filters.min_price ? formatVnd(filters.min_price) : "0₫";
    const to = filters.max_price ? formatVnd(filters.max_price) : "trở lên";
    chips.push({ label: `${from} – ${to}`, remove: { min_price: undefined, max_price: undefined } });
  }
  if (filters.province) chips.push({ label: `Shop ở ${filters.province}`, remove: { province: undefined } });
  if (filters.min_rating) chips.push({ label: `Từ ${filters.min_rating} sao`, remove: { min_rating: undefined } });
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <Link
          key={c.label}
          href={hrefWith(BASE, filters, c.remove)}
          className="flex items-center gap-1 rounded-full bg-secondary/60 px-3 py-1 text-xs font-medium text-secondary-foreground hover:bg-secondary"
        >
          {c.label} <X className="size-3" />
        </Link>
      ))}
      <Link href={filters.sort ? `${BASE}?sort=${filters.sort}` : BASE} className="text-xs font-medium text-primary hover:underline">
        Xóa tất cả
      </Link>
    </div>
  );
}
