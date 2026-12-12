"use client";

// Kiểm duyệt sản phẩm toàn sàn: lọc theo trạng thái, tìm theo tên, cấm (kèm lý do) và gỡ cấm.
import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { X } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { ListToolbar, TableState, type Tab } from "@/components/dashboard/list-toolbar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pager } from "@/components/dashboard/pager";
import { ItemThumb } from "@/components/order/item-thumb";
import { StatusBadge } from "@/components/order/status-badge";
import { Button } from "@/components/ui/button";
import { banProduct, listAdminProducts, unbanProduct, type AdminProductRow, type AdminProductStatus } from "@/lib/api/admin";
import { errorMessage } from "@/lib/api/client";
import { AK } from "@/lib/admin-queries";
import { formatVnd } from "@/lib/format";
import type { Tone } from "@/lib/order-status";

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

export function AdminProducts() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<AdminProductStatus | undefined>();
  const [search, setSearch] = useState("");
  const [shop, setShop] = useState<{ id_shop: number; shop_name: string } | null>(null);
  const [page, setPage] = useState(1);
  const [banning, setBanning] = useState<AdminProductRow | null>(null);
  const [unbanning, setUnbanning] = useState<AdminProductRow | null>(null);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [...AK.products, status ?? "all", search, shop?.id_shop ?? 0, page],
    queryFn: () => listAdminProducts({ status, q: search || undefined, shop: shop?.id_shop, page }),
    placeholderData: keepPreviousData,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: AK.products });

  const price = (p: AdminProductRow) =>
    p.min_price === null
      ? "—"
      : Number(p.min_price) === Number(p.max_price ?? p.min_price)
        ? formatVnd(p.min_price)
        : `${formatVnd(p.min_price)} – ${formatVnd(p.max_price!)}`;

  return (
    <>
      <PageHeader
        eyebrow="Kiểm duyệt"
        title="Sản phẩm toàn sàn"
        description="Gỡ sản phẩm vi phạm khỏi sàn. Người bán nhận email kèm lý do và sửa lại trước khi xin gỡ cấm."
      />

      <ListToolbar
        tabs={TABS}
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo tên sản phẩm"
        onSearch={(q) => {
          setSearch(q);
          setPage(1);
        }}
      >
        {shop && (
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
      </ListToolbar>

      <div className="overflow-x-auto rounded-xl bg-card shadow-sm">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left text-xs tracking-wider text-muted-foreground uppercase">
              <th className="px-4 py-3 font-semibold">Sản phẩm</th>
              <th className="px-4 py-3 font-semibold">Gian hàng</th>
              <th className="px-4 py-3 font-semibold">Giá</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {isPending || isError || data.data.length === 0 ? (
              <TableState colSpan={5} isPending={isPending} isError={isError} empty="Không có sản phẩm nào." onRetry={refetch} />
            ) : (
              data.data.map((p) => (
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
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShop(p.shop);
                        setPage(1);
                      }}
                      className="text-left hover:text-primary"
                      title="Chỉ xem sản phẩm của shop này"
                    >
                      {p.shop.shop_name}
                    </button>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{price(p)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={STATUS[p.status].tone}>{STATUS[p.status].label}</StatusBadge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      {p.status === "BANNED" ? (
                        <Button size="sm" onClick={() => setUnbanning(p)}>
                          Gỡ cấm
                        </Button>
                      ) : p.status === "DELETED" ? null : (
                        <Button size="sm" variant="outline" onClick={() => setBanning(p)}>
                          Cấm bán
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {data && <Pager page={page} totalPages={data.meta.total_pages} onPage={setPage} />}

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
