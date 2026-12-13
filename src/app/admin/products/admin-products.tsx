"use client";

// Kiểm duyệt sản phẩm toàn sàn. Hai cách xem: gom theo shop (mặc định, mở từng shop để xem sản phẩm) hoặc danh sách phẳng.
// Lọc theo trạng thái, tên sản phẩm, tên shop, danh mục (gồm danh mục con) và khoảng ngày tạo; cấm (kèm lý do) và gỡ cấm.
import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { ChevronDown, ChevronRight, List, Store, X } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { FilterBar, withAll, type FilterField, type FilterValues } from "@/components/dashboard/filter-bar";
import { ListToolbar, TableState, type Tab } from "@/components/dashboard/list-toolbar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pager } from "@/components/dashboard/pager";
import { ItemThumb } from "@/components/order/item-thumb";
import { StatusBadge } from "@/components/order/status-badge";
import { Button } from "@/components/ui/button";
import {
  banProduct,
  listAdminProductGroups,
  listAdminProducts,
  unbanProduct,
  type AdminProductFilters,
  type AdminProductRow,
  type AdminProductStatus,
  type ShopProductGroup,
} from "@/lib/api/admin";
import { errorMessage } from "@/lib/api/client";
import { AK } from "@/lib/admin-queries";
import { formatDate, formatVnd } from "@/lib/format";
import { useCategoryOptions } from "@/lib/use-category-options";
import type { Tone } from "@/lib/order-status";
import { cn } from "@/lib/utils";

const STATUS: Record<AdminProductStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Đang bán", tone: "success" },
  HIDDEN: { label: "Đang ẩn", tone: "muted" },
  BANNED: { label: "Bị cấm", tone: "danger" },
  DELETED: { label: "Đã xóa", tone: "muted" },
};

const TABS: Tab<AdminProductStatus>[] = [
  { label: "Tất cả" },
  { value: "ACTIVE", label: "Đang bán" },
  { value: "HIDDEN", label: "Đang ẩn" },
  { value: "BANNED", label: "Bị cấm" },
];

type View = "shop" | "list";

function toQuery(status: AdminProductStatus | undefined, f: FilterValues): AdminProductFilters {
  return {
    status,
    q: f.q,
    shop_q: f.shop_q,
    category: f.category ? Number(f.category) : undefined,
    from: f.from,
    to: f.to,
  };
}

function price(p: AdminProductRow) {
  return p.min_price === null
    ? "—"
    : Number(p.min_price) === Number(p.max_price ?? p.min_price)
      ? formatVnd(p.min_price)
      : `${formatVnd(p.min_price)} – ${formatVnd(p.max_price!)}`;
}

/** Bảng sản phẩm dùng cho cả hai chế độ xem; trong nhóm shop thì ẩn cột Gian hàng */
function ProductTable({
  rows,
  showShop,
  onBan,
  onUnban,
  onPickShop,
}: {
  rows: AdminProductRow[];
  showShop: boolean;
  onBan: (p: AdminProductRow) => void;
  onUnban: (p: AdminProductRow) => void;
  onPickShop?: (shop: AdminProductRow["shop"]) => void;
}) {
  return (
    <table className="w-full min-w-[720px] text-sm">
      <thead>
        <tr className="border-b border-border/60 text-left text-xs tracking-wider text-muted-foreground uppercase">
          <th className="px-4 py-3 font-semibold">Sản phẩm</th>
          {showShop && <th className="px-4 py-3 font-semibold">Gian hàng</th>}
          <th className="px-4 py-3 font-semibold">Giá</th>
          <th className="px-4 py-3 font-semibold">Ngày tạo</th>
          <th className="px-4 py-3 font-semibold">Trạng thái</th>
          <th className="px-4 py-3" />
        </tr>
      </thead>
      <tbody className="divide-y divide-border/60">
        {rows.map((p) => (
          <tr key={p.id_product}>
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                <ItemThumb src={p.images[0] ?? null} alt={p.product_name} className="size-12" />
                <div className="min-w-0">
                  <Link href={`/products/${p.id_product}`} target="_blank" className="font-medium hover:text-primary">
                    {p.product_name}
                  </Link>
                  {p.ban_reason && <p className="text-xs text-rose-700">Lý do cấm: {p.ban_reason}</p>}
                </div>
              </div>
            </td>
            {showShop && (
              <td className="px-4 py-3">
                <button type="button" onClick={() => onPickShop?.(p.shop)} className="text-left hover:text-primary" title="Chỉ xem sản phẩm của shop này">
                  {p.shop.shop_name}
                </button>
              </td>
            )}
            <td className="px-4 py-3 whitespace-nowrap">{price(p)}</td>
            <td className="px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">{formatDate(p.created_at)}</td>
            <td className="px-4 py-3">
              <StatusBadge tone={STATUS[p.status].tone}>{STATUS[p.status].label}</StatusBadge>
            </td>
            <td className="px-4 py-3">
              <div className="flex justify-end">
                {p.status === "BANNED" ? (
                  <Button size="sm" onClick={() => onUnban(p)}>
                    Gỡ cấm
                  </Button>
                ) : p.status === "DELETED" ? null : (
                  <Button size="sm" variant="outline" onClick={() => onBan(p)}>
                    Cấm bán
                  </Button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Một shop trong chế độ gom nhóm: bấm để mở danh sách sản phẩm của shop (đã áp cùng bộ lọc) */
function ShopGroup({
  group,
  filters,
  open,
  onToggle,
  onBan,
  onUnban,
}: {
  group: ShopProductGroup;
  filters: AdminProductFilters;
  open: boolean;
  onToggle: () => void;
  onBan: (p: AdminProductRow) => void;
  onUnban: (p: AdminProductRow) => void;
}) {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [...AK.products, "group", group.id_shop, filters, page],
    queryFn: () => listAdminProducts({ ...filters, shop: group.id_shop, page, limit: 10 }),
    placeholderData: keepPreviousData,
    enabled: open,
  });
  const c = group.counts;

  return (
    <section className="overflow-hidden rounded-xl bg-card shadow-sm">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left hover:bg-muted/50"
      >
        {open ? <ChevronDown className="size-4 shrink-0" /> : <ChevronRight className="size-4 shrink-0" />}
        <Store className="size-4 shrink-0 text-primary" />
        <span className="min-w-0 flex-1">
          <span className="font-medium">{group.shop_name}</span>
          {group.province && <span className="ml-2 text-xs text-muted-foreground">{group.province}</span>}
          {group.status !== "ACTIVE" && (
            <span className="ml-2 text-xs text-rose-700">{group.status === "LOCKED" ? "Shop bị khóa" : "Shop chưa hoạt động"}</span>
          )}
        </span>
        <span className="flex flex-wrap items-center gap-1.5 text-xs">
          <StatusBadge tone="muted">{c.total} sản phẩm</StatusBadge>
          {c.active > 0 && <StatusBadge tone="success">{c.active} đang bán</StatusBadge>}
          {c.hidden > 0 && <StatusBadge tone="muted">{c.hidden} ẩn</StatusBadge>}
          {c.banned > 0 && <StatusBadge tone="danger">{c.banned} bị cấm</StatusBadge>}
        </span>
      </button>
      {open && (
        <div className="border-t border-border/60">
          <div className="overflow-x-auto">
            {isPending || isError || data.data.length === 0 ? (
              <table className="w-full">
                <tbody>
                  <TableState colSpan={5} isPending={isPending} isError={isError} empty="Không có sản phẩm nào." onRetry={refetch} />
                </tbody>
              </table>
            ) : (
              <ProductTable rows={data.data} showShop={false} onBan={onBan} onUnban={onUnban} />
            )}
          </div>
          {data && <Pager page={page} totalPages={data.meta.total_pages} onPage={setPage} />}
        </div>
      )}
    </section>
  );
}

export function AdminProducts() {
  const qc = useQueryClient();
  const categories = useCategoryOptions();
  const [view, setView] = useState<View>("shop");
  const [status, setStatus] = useState<AdminProductStatus | undefined>();
  const [filters, setFilters] = useState<FilterValues>({});
  const [shop, setShop] = useState<{ id_shop: number; shop_name: string } | null>(null);
  const [page, setPage] = useState(1);
  const [openShops, setOpenShops] = useState<Set<number>>(new Set());
  const [banning, setBanning] = useState<AdminProductRow | null>(null);
  const [unbanning, setUnbanning] = useState<AdminProductRow | null>(null);

  const query = toQuery(status, filters);
  const flat = useQuery({
    queryKey: [...AK.products, "list", query, shop?.id_shop ?? 0, page],
    queryFn: () => listAdminProducts({ ...query, shop: shop?.id_shop, page }),
    placeholderData: keepPreviousData,
    enabled: view === "list",
  });
  const groups = useQuery({
    queryKey: [...AK.products, "groups", query, page],
    queryFn: () => listAdminProductGroups({ ...query, page }),
    placeholderData: keepPreviousData,
    enabled: view === "shop",
  });
  const refresh = () => qc.invalidateQueries({ queryKey: AK.products });

  const fields: FilterField[] = [
    { key: "q", type: "text", label: "Tên sản phẩm", placeholder: "Ví dụ: áo thun" },
    { key: "shop_q", type: "text", label: "Tên shop", placeholder: "Ví dụ: Linen Hạ Mộc" },
    { key: "category", type: "select", label: "Danh mục (gồm danh mục con)", options: withAll("Tất cả danh mục", categories) },
    { key: "from", type: "date", label: "Tạo từ ngày" },
    { key: "to", type: "date", label: "Đến ngày" },
  ];
  const apply = (v: FilterValues) => {
    setFilters(v);
    setPage(1);
    setOpenShops(new Set());
  };

  const viewBtn = (v: View, label: string, Icon: typeof List) => (
    <button
      key={v}
      type="button"
      aria-pressed={view === v}
      onClick={() => {
        setView(v);
        setPage(1);
      }}
      className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm", view === v ? "bg-primary font-semibold text-primary-foreground" : "hover:bg-muted")}
    >
      <Icon className="size-4" /> {label}
    </button>
  );

  const total = (view === "shop" ? groups.data : flat.data)?.meta.total;

  return (
    <>
      <PageHeader
        eyebrow="Kiểm duyệt"
        title="Sản phẩm toàn sàn"
        description="Gỡ sản phẩm vi phạm khỏi sàn. Người bán nhận email kèm lý do và sửa lại trước khi xin gỡ cấm."
      />

      <FilterBar fields={fields} values={filters} onApply={apply} />

      <ListToolbar
        tabs={TABS}
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
      >
        {shop && view === "list" && (
          <button
            type="button"
            onClick={() => {
              setShop(null);
              setPage(1);
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-soft px-3 text-sm font-medium"
          >
            Shop: {shop.shop_name}
            <X className="size-4" />
          </button>
        )}
        <div className="flex gap-1 rounded-xl bg-card p-1 shadow-sm" role="group" aria-label="Cách xem">
          {viewBtn("shop", "Theo shop", Store)}
          {viewBtn("list", "Danh sách", List)}
        </div>
      </ListToolbar>
      {total !== undefined && (
        <p className="mb-3 text-sm text-muted-foreground">{view === "shop" ? `${total} shop` : `${total} sản phẩm`} khớp bộ lọc</p>
      )}

      {view === "shop" ? (
        <div className="space-y-3">
          {groups.isPending || groups.isError || groups.data.data.length === 0 ? (
            <div className="rounded-xl bg-card shadow-sm">
              <table className="w-full">
                <tbody>
                  <TableState colSpan={1} isPending={groups.isPending} isError={groups.isError} empty="Không có sản phẩm nào." onRetry={groups.refetch} />
                </tbody>
              </table>
            </div>
          ) : (
            groups.data.data.map((g) => (
              <ShopGroup
                key={g.id_shop}
                group={g}
                filters={query}
                open={openShops.has(g.id_shop)}
                onToggle={() =>
                  setOpenShops((prev) => {
                    const next = new Set(prev);
                    if (!next.delete(g.id_shop)) next.add(g.id_shop);
                    return next;
                  })
                }
                onBan={setBanning}
                onUnban={setUnbanning}
              />
            ))
          )}
          {groups.data && <Pager page={page} totalPages={groups.data.meta.total_pages} onPage={setPage} />}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl bg-card shadow-sm">
            {flat.isPending || flat.isError || flat.data.data.length === 0 ? (
              <table className="w-full">
                <tbody>
                  <TableState colSpan={1} isPending={flat.isPending} isError={flat.isError} empty="Không có sản phẩm nào." onRetry={flat.refetch} />
                </tbody>
              </table>
            ) : (
              <ProductTable
                rows={flat.data.data}
                showShop
                onBan={setBanning}
                onUnban={setUnbanning}
                onPickShop={(s) => {
                  setShop(s);
                  setPage(1);
                }}
              />
            )}
          </div>
          {flat.data && <Pager page={page} totalPages={flat.data.meta.total_pages} onPage={setPage} />}
        </>
      )}

      <ConfirmDialog
        open={!!banning}
        onOpenChange={(o) => !o && setBanning(null)}
        title={`Cấm bán: ${banning?.product_name ?? ""}`}
        description="Sản phẩm bị gỡ khỏi sàn và khỏi khối nổi bật. Người bán nhận email kèm lý do."
        confirmLabel="Cấm bán"
        destructive
        reason={{ label: "Lý do (người bán sẽ đọc được)", minLength: 5, placeholder: "Nêu rõ vi phạm, tối thiểu 5 ký tự" }}
        onConfirm={async (reason) => {
          try {
            await banProduct(banning!.id_product, reason);
            toast.success("Đã cấm sản phẩm");
            refresh();
          } catch (err) {
            toast.error(errorMessage(err));
            throw err;
          }
        }}
      />

      <ConfirmDialog
        open={!!unbanning}
        onOpenChange={(o) => !o && setUnbanning(null)}
        title={`Gỡ cấm: ${unbanning?.product_name ?? ""}`}
        description="Sản phẩm chuyển về trạng thái ẩn; người bán tự kiểm tra lại rồi bật hiển thị."
        confirmLabel="Gỡ cấm"
        onConfirm={async () => {
          try {
            await unbanProduct(unbanning!.id_product);
            toast.success("Đã gỡ cấm sản phẩm");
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
