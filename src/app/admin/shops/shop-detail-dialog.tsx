"use client";

// Hồ sơ gian hàng để xét duyệt: thông tin liên hệ, mã số thuế, tài khoản ngân hàng, số dư ví.
import { useQuery } from "@tanstack/react-query";
import { StatusBadge } from "@/components/order/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getAdminShop, type AdminShopRow } from "@/lib/api/admin";
import { AK } from "@/lib/admin-queries";
import { formatDateTime, formatVnd } from "@/lib/format";
import { SHOP_STATUS } from "./admin-shops";

function Row({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-1.5 text-sm">
      <span className="w-40 shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 flex-1 break-words">{value ?? "—"}</span>
    </div>
  );
}

export function ShopDetailDialog({
  id,
  onClose,
  onAction,
}: {
  id: number;
  onClose: () => void;
  onAction: (shop: AdminShopRow, kind: "approve" | "reject" | "lock" | "unlock") => void;
}) {
  const { data: shop, isPending, isError } = useQuery({ queryKey: AK.shop(id), queryFn: () => getAdminShop(id) });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{shop ? shop.shop_name : "Hồ sơ gian hàng"}</DialogTitle>
        </DialogHeader>

        {isPending ? (
          <div className="h-64 animate-pulse rounded-lg bg-muted" />
        ) : isError ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Không tải được hồ sơ gian hàng.</p>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto pr-1">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <StatusBadge tone={SHOP_STATUS[shop.status].tone}>{SHOP_STATUS[shop.status].label}</StatusBadge>
              <span className="text-xs text-muted-foreground">Đăng ký {formatDateTime(shop.created_at)}</span>
            </div>

            {shop.reject_reason && (
              <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-900">Lý do từ chối: {shop.reject_reason}</p>
            )}
            {shop.lock_reason && (
              <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Lý do khóa: {shop.lock_reason}</p>
            )}

            <section className="divide-y divide-border/60">
              <Row label="Chủ shop" value={`${shop.user.fullname} · ${shop.user.email}`} />
              <Row label="Điện thoại liên hệ" value={shop.phone_number || shop.user.phone_number} />
              <Row label="Địa chỉ lấy hàng" value={shop.address} />
              <Row label="Mã số thuế" value={shop.tax_code} />
              <Row label="Giới thiệu" value={shop.description} />
              <Row label="Ngân hàng" value={shop.bank_name} />
              <Row label="Số tài khoản" value={shop.bank_account_number} />
              <Row label="Chủ tài khoản" value={shop.bank_account_name} />
              <Row label="Số dư tạm giữ" value={formatVnd(shop.pending_balance)} />
              <Row label="Số dư khả dụng" value={formatVnd(shop.available_balance)} />
            </section>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          {shop?.status === "PENDING" && (
            <>
              <Button variant="outline" onClick={() => onAction(shop, "reject")}>
                Từ chối
              </Button>
              <Button onClick={() => onAction(shop, "approve")}>Duyệt gian hàng</Button>
            </>
          )}
          {shop?.status === "ACTIVE" && (
            <Button variant="outline" onClick={() => onAction(shop, "lock")}>
              Khóa gian hàng
            </Button>
          )}
          {shop?.status === "LOCKED" && <Button onClick={() => onAction(shop, "unlock")}>Mở khóa</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
