"use client";

// Duyệt shop: danh sách theo trạng thái, xem hồ sơ đầy đủ, duyệt / từ chối / khóa / mở khóa.
import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { ListToolbar, TableState, type Tab } from "@/components/dashboard/list-toolbar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pager } from "@/components/dashboard/pager";
import { StatusBadge } from "@/components/order/status-badge";
import { Button } from "@/components/ui/button";
import { approveShop, listAdminShops, lockShop, rejectShop, unlockShop, type AdminShopRow, type ShopStatus } from "@/lib/api/admin";
import { errorMessage } from "@/lib/api/client";
import { AK } from "@/lib/admin-queries";
import { formatDateTime } from "@/lib/format";
import type { Tone } from "@/lib/order-status";
import { ShopDetailDialog } from "./shop-detail-dialog";

export const SHOP_STATUS: Record<ShopStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "Chờ duyệt", tone: "warning" },
  ACTIVE: { label: "Đang hoạt động", tone: "success" },
  REJECTED: { label: "Đã từ chối", tone: "danger" },
  LOCKED: { label: "Đang khóa", tone: "muted" },
};

const TABS: Tab<ShopStatus>[] = [
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "ACTIVE", label: "Đang hoạt động" },
  { value: "LOCKED", label: "Đang khóa" },
  { value: "REJECTED", label: "Đã từ chối" },
  { label: "Tất cả" },
];

type Action = { shop: AdminShopRow; kind: "approve" | "reject" | "lock" | "unlock" };

const ACTION_TEXT = {
  approve: { title: "Duyệt gian hàng", confirm: "Duyệt", description: "Chủ shop sẽ thành người bán và mở được Kênh người bán. Hệ thống gửi email báo cho họ." },
  reject: { title: "Từ chối hồ sơ", confirm: "Từ chối", description: "Chủ shop nhận email kèm lý do và có thể sửa hồ sơ rồi gửi lại." },
  lock: { title: "Khóa gian hàng", confirm: "Khóa", description: "Shop không vào được Kênh người bán, sản phẩm ngừng hiển thị. Đơn đang giao vẫn tiếp tục." },
  unlock: { title: "Mở khóa gian hàng", confirm: "Mở khóa", description: "Shop hoạt động trở lại bình thường." },
} as const;

export function AdminShops() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<ShopStatus | undefined>("PENDING");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [action, setAction] = useState<Action | null>(null);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [...AK.shops, status ?? "all", search, page],
    queryFn: () => listAdminShops({ status, q: search || undefined, page }),
    placeholderData: keepPreviousData,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: AK.shops });

  const run = async (reason: string) => {
    const { shop, kind } = action!;
    try {
      if (kind === "approve") await approveShop(shop.id_shop);
      else if (kind === "reject") await rejectShop(shop.id_shop, reason);
      else if (kind === "lock") await lockShop(shop.id_shop, reason);
      else await unlockShop(shop.id_shop);
      toast.success(`${ACTION_TEXT[kind].confirm} gian hàng ${shop.shop_name} thành công`);
      refresh();
    } catch (err) {
      toast.error(errorMessage(err));
      throw err;
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Kiểm duyệt"
        title="Gian hàng"
        description="Duyệt hồ sơ đăng ký mở shop, khóa shop vi phạm. Mọi thao tác đều gửi email cho chủ shop."
      />

      <ListToolbar
        tabs={TABS}
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
        searchPlaceholder="Tìm tên shop hoặc email"
        onSearch={(q) => {
          setSearch(q);
          setPage(1);
        }}
      />

      <div className="overflow-x-auto rounded-xl bg-card shadow-sm">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left text-xs tracking-wider text-muted-foreground uppercase">
              <th className="px-4 py-3 font-semibold">Gian hàng</th>
              <th className="px-4 py-3 font-semibold">Chủ shop</th>
              <th className="px-4 py-3 font-semibold">Ngày đăng ký</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {isPending || isError || data.data.length === 0 ? (
              <TableState colSpan={5} isPending={isPending} isError={isError} empty="Không có gian hàng nào." onRetry={refetch} />
            ) : (
              data.data.map((s) => (
                <tr key={s.id_shop}>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => setDetailId(s.id_shop)} className="text-left font-semibold hover:text-primary">
                      {s.shop_name}
                    </button>
                    <p className="text-xs text-muted-foreground">/{s.slug}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{s.user.fullname}</p>
                    <p className="text-xs text-muted-foreground">{s.user.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">{formatDateTime(s.created_at)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={SHOP_STATUS[s.status].tone}>{SHOP_STATUS[s.status].label}</StatusBadge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setDetailId(s.id_shop)}>
                        Hồ sơ
                      </Button>
                      {s.status === "PENDING" && (
                        <>
                          <Button size="sm" onClick={() => setAction({ shop: s, kind: "approve" })}>
                            Duyệt
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setAction({ shop: s, kind: "reject" })}>
                            Từ chối
                          </Button>
                        </>
                      )}
                      {s.status === "ACTIVE" && (
                        <Button size="sm" variant="outline" onClick={() => setAction({ shop: s, kind: "lock" })}>
                          Khóa
                        </Button>
                      )}
                      {s.status === "LOCKED" && (
                        <Button size="sm" onClick={() => setAction({ shop: s, kind: "unlock" })}>
                          Mở khóa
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

      {detailId !== null && (
        <ShopDetailDialog
          id={detailId}
          onClose={() => setDetailId(null)}
          onAction={(shop, kind) => {
            setDetailId(null);
            setAction({ shop, kind });
          }}
        />
      )}

      <ConfirmDialog
        open={!!action}
        onOpenChange={(o) => !o && setAction(null)}
        title={action ? `${ACTION_TEXT[action.kind].title}: ${action.shop.shop_name}` : ""}
        description={action && ACTION_TEXT[action.kind].description}
        confirmLabel={action ? ACTION_TEXT[action.kind].confirm : "Xác nhận"}
        destructive={action?.kind === "reject" || action?.kind === "lock"}
        reason={
          action?.kind === "reject" || action?.kind === "lock"
            ? { label: "Lý do (chủ shop sẽ đọc được)", minLength: 5, placeholder: "Nêu rõ lý do, tối thiểu 5 ký tự" }
            : undefined
        }
        onConfirm={run}
      />
    </>
  );
}
