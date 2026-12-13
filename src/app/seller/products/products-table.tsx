"use client";

// Tất cả sản phẩm của shop: lọc trạng thái, tìm theo tên, loại mặt hàng, tồn kho, nổi bật, ngày tạo, sắp xếp; bật nổi bật, ẩn / hiện, xóa.
// Bộ lọc nằm trên địa chỉ trang (?status=&category=...) nên bấm Sửa rồi quay lại vẫn giữ nguyên bộ lọc.
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { FilterBar, withAll, type FilterField, type FilterValues } from "@/components/dashboard/filter-bar";
import { ItemThumb } from "@/components/order/item-thumb";
import { StatusBadge } from "@/components/order/status-badge";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pager } from "@/components/dashboard/pager";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/client";
import {
  deleteProduct,
  listSellerProducts,
  setProductFeatured,
  setProductStatus,
  type ProductStatus,
  type SellerProductListQuery,
  type SellerProductRow,
} from "@/lib/api/seller";
import { formatCount, formatDate, formatPriceRange } from "@/lib/format";
import type { Tone } from "@/lib/order-status";
import { SK } from "@/lib/seller-queries";
import { useCategoryOptions } from "@/lib/use-category-options";
import { cn } from "@/lib/utils";

const TABS: { value?: ProductStatus; label: string }[] = [
  { label: "Tất cả" },
  { value: "ACTIVE", label: "Đang bán" },
  { value: "HIDDEN", label: "Đang ẩn" },
  { value: "BANNED", label: "Bị cấm" },
];
const STATUS: Record<ProductStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Đang bán", tone: "success" },
  HIDDEN: { label: "Đang ẩn", tone: "muted" },
  BANNED: { label: "Bị cấm", tone: "danger" },
};

// Các bộ lọc ngoài tab trạng thái và ô tìm tên; lưu trên địa chỉ trang
const EXTRA_KEYS = ["category", "stock", "featured", "from", "to", "sort"] as const;

export function ProductsTable() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const status = TABS.find((t) => t.value === params.get("status"))?.value;
  const q = params.get("q") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [text, setText] = useState(q);

  const categories = useCategoryOptions();
  const filters: FilterValues = Object.fromEntries(EXTRA_KEYS.map((k) => [k, params.get(k) ?? ""]).filter(([, v]) => v));
  const rangeOk = !filters.from || !filters.to || filters.from <= filters.to; // từ ngày sau đến ngày thì backend báo lỗi, nên không gửi

  const go = (next: { status?: string; q?: string; page?: number; filters?: FilterValues }) => {
    const p = new URLSearchParams();
    const merged = { status, q, ...next };
    if (merged.status) p.set("status", merged.status);
    if (merged.q) p.set("q", merged.q);
    for (const [k, v] of Object.entries(next.filters ?? filters)) if (v) p.set(k, v);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    router.push(`${pathname}${p.size ? `?${p}` : ""}`);
  };

  const fields: FilterField[] = [
    { key: "category", type: "select", label: "Loại mặt hàng (gồm loại con)", options: withAll("Tất cả loại", categories) },
    {
      key: "stock",
      type: "select",
      label: "Tồn kho",
      options: withAll("Tất cả", [
        { value: "IN_STOCK", label: "Còn hàng" },
        { value: "LOW", label: "Sắp hết (còn 1 đến 5)" },
        { value: "OUT", label: "Hết hàng" },
      ]),
    },
    {
      key: "featured",
      type: "select",
      label: "Nổi bật",
      options: withAll("Tất cả", [
        { value: "true", label: "Sản phẩm nổi bật" },
        { value: "false", label: "Không nổi bật" },
      ]),
    },
    {
      key: "sort",
      type: "select",
      label: "Sắp xếp",
      options: withAll("Mới nhất", [
        { value: "oldest", label: "Cũ nhất" },
        { value: "best_selling", label: "Bán chạy nhất" },
        { value: "price_asc", label: "Giá thấp đến cao" },
        { value: "price_desc", label: "Giá cao đến thấp" },
      ]),
    },
    { key: "from", type: "date", label: "Đăng từ ngày" },
    { key: "to", type: "date", label: "Đến ngày" },
  ];
  const hasFilter = !!q || Object.keys(filters).length > 0;

  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [...SK.products, "list", status ?? "all", q, filters, page],
    queryFn: () =>
      listSellerProducts({
        status,
        q: q || undefined,
        category: filters.category ? Number(filters.category) : undefined,
        stock: filters.stock as SellerProductListQuery["stock"],
        featured: filters.featured ? filters.featured === "true" : undefined,
        from: filters.from,
        to: filters.to,
        sort: filters.sort as SellerProductListQuery["sort"],
        page,
        limit: 20,
      }),
    enabled: rangeOk,
    placeholderData: keepPreviousData,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: SK.products });

  const toggleStatus = useMutation({
    mutationFn: (p: SellerProductRow) => setProductStatus(p.id_product, p.status === "ACTIVE" ? "HIDDEN" : "ACTIVE"),
    onSuccess: (_, p) => {
      toast.success(p.status === "ACTIVE" ? "Đã ẩn sản phẩm" : "Sản phẩm đã hiện trở lại");
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const toggleFeatured = useMutation({
    mutationFn: (p: SellerProductRow) => setProductFeatured(p.id_product, !p.is_featured),
    onSuccess: (_, p) => {
      toast.success(p.is_featured ? "Đã bỏ khỏi sản phẩm nổi bật" : "Đã thêm vào sản phẩm nổi bật");
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const [deleting, setDeleting] = useState<SellerProductRow | null>(null);

  return (
    <>
      <PageHeader
        eyebrow="Quản lý sản phẩm"
        title="Tất cả sản phẩm"
        description="Sản phẩm nổi bật (ngôi sao) hiện ở đầu trang shop, tối đa 10 sản phẩm."
        actions={
          <Button nativeButton={false} render={<Link href="/seller/products/new" />}>
            <Plus className="size-4" /> Thêm sản phẩm
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex gap-1 rounded-xl bg-card p-1 shadow-sm" aria-label="Trạng thái sản phẩm">
          {TABS.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => go({ status: t.value, page: 1 })}
              aria-pressed={t.value === status}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm",
                t.value === status ? "bg-primary font-semibold text-primary-foreground" : "hover:bg-muted",
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: text.trim(), page: 1 });
          }}
          className="flex w-full items-center gap-2 rounded-lg bg-card px-3 shadow-sm sm:w-72"
        >
          <Search className="size-4 text-muted-foreground" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Tìm theo tên sản phẩm"
            aria-label="Tìm sản phẩm"
            className="h-10 flex-1 bg-transparent text-sm outline-none"
          />
        </form>
      </div>

      <FilterBar fields={fields} values={filters} onApply={(v) => go({ filters: v, page: 1 })} />
      {!rangeOk && <p className="mb-4 text-sm text-destructive">Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.</p>}

      <div className="overflow-x-auto rounded-xl bg-card shadow-sm">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left text-xs tracking-wider text-muted-foreground uppercase">
              <th className="px-4 py-3 font-semibold">Sản phẩm</th>
              <th className="px-4 py-3 font-semibold">Giá</th>
              <th className="px-4 py-3 font-semibold">Biến thể</th>
              <th className="px-4 py-3 font-semibold">Đã bán</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {!rangeOk ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-muted-foreground">Chọn lại khoảng ngày để xem sản phẩm.</td>
              </tr>
            ) : isPending ? (
              <tr>
                <td colSpan={6} className="p-6">
                  <div className="h-40 animate-pulse rounded-lg bg-muted" />
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td colSpan={6} className="p-10 text-center">
                  <Button onClick={() => refetch()}>Thử lại</Button>
                </td>
              </tr>
            ) : data.data.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-muted-foreground">
                  {hasFilter ? "Không có sản phẩm nào khớp bộ lọc." : "Chưa có sản phẩm nào."}
                </td>
              </tr>
            ) : (
              data.data.map((p) => (
                <tr key={p.id_product} className="align-middle">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ItemThumb src={p.images[0] ?? null} alt={p.product_name} className="size-14" />
                      <div className="min-w-0">
                        <Link href={`/seller/products/${p.id_product}`} className="line-clamp-2 font-medium hover:text-primary">
                          {p.product_name}
                        </Link>
                        <p className="text-xs text-muted-foreground">Đăng {formatDate(p.created_at)}</p>
                        {p.status === "BANNED" && p.ban_reason && (
                          <p className="text-xs text-destructive">Lý do cấm: {p.ban_reason}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatPriceRange(p.min_price, p.max_price) || "–"}</td>
                  <td className="px-4 py-3">{p._count.skus}</td>
                  <td className="px-4 py-3">{formatCount(p.sold_count)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={STATUS[p.status].tone}>{STATUS[p.status].label}</StatusBadge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleFeatured.mutate(p)}
                        disabled={toggleFeatured.isPending || (p.status !== "ACTIVE" && !p.is_featured)}
                        aria-label={p.is_featured ? "Bỏ nổi bật" : "Đặt nổi bật"}
                        title={p.is_featured ? "Bỏ nổi bật" : "Đặt nổi bật"}
                      >
                        <Star className={cn("size-4", p.is_featured && "fill-amber-500 text-amber-500")} />
                      </Button>
                      {p.status !== "BANNED" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleStatus.mutate(p)}
                          disabled={toggleStatus.isPending}
                          aria-label={p.status === "ACTIVE" ? "Ẩn sản phẩm" : "Hiện sản phẩm"}
                          title={p.status === "ACTIVE" ? "Ẩn sản phẩm" : "Hiện sản phẩm"}
                        >
                          {p.status === "ACTIVE" ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        nativeButton={false}
                        render={<Link href={`/seller/products/${p.id_product}`} aria-label="Sửa sản phẩm" title="Sửa" />}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleting(p)} aria-label="Xóa sản phẩm" title="Xóa">
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {data && <Pager page={page} totalPages={data.meta.total_pages} onPage={(p) => go({ page: p })} />}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Xóa “${deleting?.product_name ?? ""}”?`}
        description="Sản phẩm biến mất khỏi shop và mọi danh sách. Đơn hàng cũ vẫn giữ thông tin sản phẩm."
        confirmLabel="Xóa sản phẩm"
        destructive
        onConfirm={async () => {
          try {
            await deleteProduct(deleting!.id_product);
            toast.success("Đã xóa sản phẩm");
            refresh();
          } catch (err) {
            toast.error(errorMessage(err));
            throw err;
          }
        }}
      />
    </>
  );
}
