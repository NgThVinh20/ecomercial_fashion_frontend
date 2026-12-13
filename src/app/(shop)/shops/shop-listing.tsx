import Link from "next/link";
import Form from "next/form";
import { ChevronRight, Search } from "lucide-react";
import { ShopCardLink } from "@/components/catalog/shop-card";
import { UrlPagination } from "@/components/catalog/url-pagination";
import { Button } from "@/components/ui/button";
import type { PageMeta, ProvinceCount, ShopCard } from "@/lib/api/catalog-types";
import { tryGetPublic } from "@/lib/server/public-api";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

function href(q?: string, province?: string, page?: number) {
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (province) p.set("province", province);
  if (page && page > 1) p.set("page", String(page));
  const qs = p.toString();
  return qs ? `/shops?${qs}` : "/shops";
}

export async function ShopListing({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = one(sp.q);
  const province = one(sp.province);
  const page = Number(one(sp.page)) > 0 ? Number(one(sp.page)) : 1;

  const [result, provinceRes] = await Promise.all([
    tryGetPublic<{ data: ShopCard[]; meta: PageMeta }>("/shops", { q, province, page, limit: 12 }),
    tryGetPublic<{ data: ProvinceCount[] }>("/shops/provinces"),
  ]);
  // Chỉ liệt kê tỉnh đang có shop; giữ tỉnh đang chọn để bỏ lọc được
  const provinces = (provinceRes?.data ?? []).filter((x) => x.shop_count > 0 || x.province === province);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary">Trang chủ</Link>
        <ChevronRight className="size-3" />
        <span className="text-foreground">Cửa hàng</span>
      </nav>

      <div className="mb-6 rounded-xl bg-surface-low p-5">
        <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">Fashion Market TLU</p>
        <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">{q ? `Shop cho “${q}”` : "Tất cả cửa hàng"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {result ? `${result.meta.total} shop${province ? ` ở ${province}` : ""}` : "Không tải được danh sách shop"}
        </p>
        <Form action="/shops" className="mt-4 flex flex-wrap items-center gap-2" key={`${q ?? ""}-${province ?? ""}`}>
          <div className="flex min-w-60 flex-1 items-center gap-2 rounded-lg bg-card px-3 shadow-sm">
            <Search className="size-4 text-muted-foreground" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Tìm tên shop"
              aria-label="Tìm tên shop"
              className="h-10 flex-1 bg-transparent text-sm outline-none"
            />
          </div>
          <select
            name="province"
            defaultValue={province ?? ""}
            aria-label="Lọc theo tỉnh/thành"
            className="h-10 rounded-lg bg-card px-3 text-sm shadow-sm outline-none"
          >
            <option value="">Tất cả tỉnh/thành</option>
            {provinces.map((x) => (
              <option key={x.province} value={x.province}>
                {x.province} ({x.shop_count})
              </option>
            ))}
          </select>
          <Button type="submit">Tìm shop</Button>
          {(q || province) && (
            <Link href="/shops" className="text-sm font-medium text-primary hover:underline">
              Xóa lọc
            </Link>
          )}
        </Form>
      </div>

      {result && result.data.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.data.map((s) => (
              <ShopCardLink key={s.id_shop} shop={s} />
            ))}
          </div>
          <div className="mt-6">
            <UrlPagination page={result.meta.page} totalPages={result.meta.total_pages} hrefFor={(p) => href(q, province, p)} />
          </div>
        </>
      ) : (
        <div className="rounded-xl bg-card p-10 text-center shadow-sm">
          <p className="font-medium">Không tìm thấy shop phù hợp</p>
          <p className="mt-1 text-sm text-muted-foreground">Thử gõ tên khác hoặc bỏ lọc tỉnh/thành.</p>
        </div>
      )}
    </>
  );
}
