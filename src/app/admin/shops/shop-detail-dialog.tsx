"use client";

// Hồ sơ gian hàng để xét duyệt: thông tin liên hệ, mã số thuế, tài khoản ngân hàng, số dư ví.
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { StatusBadge } from "@/components/order/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getAdminShop, getShopIdentity, getShopIdentityImage, type AdminShopRow } from "@/lib/api/admin";
import { errorMessage } from "@/lib/api/client";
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

// Ảnh từ Blob (ảnh CCCD đã giải mã). Đọc thành data URL thay vì URL.createObjectURL: ở chế độ dev, React chạy
// effect hai lần (gắn, gỡ, gắn lại) nên đường dẫn blob bị thu hồi ngay khi vừa tạo và ảnh không hiện.
function BlobImage({ blob, alt }: { blob: Blob; alt: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    const reader = new FileReader();
    reader.onload = () => active && setSrc(reader.result as string);
    reader.readAsDataURL(blob);
    return () => {
      active = false;
      reader.abort();
    };
  }, [blob]);
  if (!src) return <div className="h-40 animate-pulse rounded-lg bg-muted" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- ảnh data URL: không qua trình tối ưu ảnh của Next
    <img src={src} alt={alt} className="max-h-56 w-full rounded-lg border bg-surface-low object-contain" />
  );
}

// Chỉ tải và giải mã khi quản trị viên bấm xem (mỗi lần xem được ghi log trên máy chủ); không giữ lại trong bộ nhớ đệm
function IdentityReveal({ id }: { id: number }) {
  const opts = { staleTime: 0, gcTime: 0, retry: false } as const;
  const number = useQuery({ queryKey: [...AK.shop(id), "identity"], queryFn: () => getShopIdentity(id), ...opts });
  const front = useQuery({ queryKey: [...AK.shop(id), "identity", "front"], queryFn: () => getShopIdentityImage(id, "front"), ...opts });
  const back = useQuery({ queryKey: [...AK.shop(id), "identity", "back"], queryFn: () => getShopIdentityImage(id, "back"), ...opts });

  if (number.isError) {
    return <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-900">{errorMessage(number.error)}</p>;
  }
  return (
    <div className="space-y-3">
      <Row label="Số CCCD" value={number.isPending ? "Đang giải mã..." : <span className="font-mono tracking-wider">{number.data.cccd_number}</span>} />
      <div className="grid gap-3 sm:grid-cols-2">
        {([["Mặt trước", front], ["Mặt sau", back]] as const).map(([label, q]) => (
          <div key={label}>
            <p className="mb-1 text-xs font-semibold text-muted-foreground">{label}</p>
            {q.isPending ? (
              <div className="h-40 animate-pulse rounded-lg bg-muted" />
            ) : q.isError ? (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-900">{errorMessage(q.error)}</p>
            ) : (
              <BlobImage blob={q.data} alt={`CCCD ${label.toLowerCase()}`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function IdentitySection({ id, identity }: { id: number; identity: { submitted: boolean; cccd_masked: string | null } }) {
  const [reveal, setReveal] = useState(false);
  return (
    <section className="mt-4 space-y-2 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium">
          <ShieldCheck className="size-4 text-primary" /> Giấy tờ định danh (CCCD)
        </p>
        {identity.submitted && (
          <Button type="button" size="sm" variant="outline" onClick={() => setReveal((v) => !v)}>
            {reveal ? <EyeOff /> : <Eye />}
            {reveal ? "Ẩn" : "Xem bản giải mã"}
          </Button>
        )}
      </div>
      {!identity.submitted ? (
        <p className="text-xs text-muted-foreground">Gian hàng chưa cung cấp CCCD.</p>
      ) : reveal ? (
        <IdentityReveal id={id} />
      ) : (
        <>
          <Row label="Số CCCD (đã che)" value={identity.cccd_masked} />
          <p className="text-xs text-muted-foreground">Dữ liệu được lưu mã hóa. Mỗi lần xem bản giải mã đều được ghi lại trên máy chủ.</p>
        </>
      )}
    </section>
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
            <IdentitySection id={shop.id_shop} identity={shop.identity} />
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
