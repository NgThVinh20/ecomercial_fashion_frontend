"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Clock, CreditCard, Loader2, MapPin, Star, Store, Truck } from "lucide-react";
import { toast } from "sonner";
import { ItemThumb } from "@/components/order/item-thumb";
import { ShippingInfoBlock } from "@/components/order/shipping-info";
import { StatusBadge } from "@/components/order/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useNow } from "@/hooks/use-now";
import { ApiError, errorMessage } from "@/lib/api/client";
import {
  cancelSubOrder,
  completeSubOrder,
  createVnpayPayment,
  getMyOrder,
  type OrderDetail,
  type SubOrder,
} from "@/lib/api/orders";
import { formatVnd } from "@/lib/format";
import { CANCELLED_BY, PAYMENT_METHOD, PAYMENT_STATUS, REFUND_STATUS, SUB_ORDER_STATUS } from "@/lib/order-status";
import { cn } from "@/lib/utils";

const formatDateTime = (v: string) =>
  new Date(v).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });

export function OrderDetailView({ id }: { id: number }) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["orders", "detail", id],
    queryFn: () => getMyOrder(id),
    enabled: Number.isInteger(id) && id > 0,
  });
  const setOrder = (o: OrderDetail) => {
    qc.setQueryData(["orders", "detail", id], o);
    qc.invalidateQueries({ queryKey: ["orders", "list"] });
  };

  if (!Number.isInteger(id) || id <= 0 || (query.error instanceof ApiError && query.error.status === 404)) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="mb-4 text-muted-foreground">Không tìm thấy đơn hàng.</p>
        <Button nativeButton={false} render={<Link href="/orders" />}>
          Về đơn mua
        </Button>
      </div>
    );
  }
  if (query.isPending) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-6" aria-busy="true">
        <div className="h-9 w-64 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="mb-4 text-muted-foreground">{errorMessage(query.error)}</p>
        <Button onClick={() => query.refetch()}>Thử lại</Button>
      </div>
    );
  }

  const order = query.data;
  const awaitingPayment =
    order.payment_method === "VNPAY" &&
    order.payment_status === "UNPAID" &&
    order.sub_orders.some((s) => s.status === "PENDING_PAYMENT");

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <Link href="/orders" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-4" /> Đơn mua
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-tight">Đơn hàng {order.order_code}</h1>
          <p className="text-sm text-muted-foreground">
            Đặt lúc {formatDateTime(order.created_at)} · {order.sub_orders.length} kiện hàng
          </p>
        </div>
        <span className="flex items-center gap-2 text-sm">
          <CreditCard className="size-4 text-primary" /> {PAYMENT_METHOD[order.payment_method]}
          {/* COD: tiền thu khi giao, không hiện "Chưa thanh toán" */}
          {!(order.payment_method === "COD" && order.payment_status === "UNPAID") && (
            <b>· {PAYMENT_STATUS[order.payment_status]}</b>
          )}
        </span>
      </div>

      {awaitingPayment && order.payment_expires_at && (
        <PaymentBanner order={order} onExpired={() => query.refetch()} />
      )}

      <section className="grid gap-4 rounded-xl bg-card p-5 shadow-sm sm:grid-cols-2">
        <div className="space-y-1 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <MapPin className="size-4 text-primary" /> Địa chỉ nhận hàng
          </p>
          <p>
            {order.receiver_name} · {order.receiver_phone}
          </p>
          <p className="text-muted-foreground">{order.shipping_address}</p>
          {order.note && <p className="text-muted-foreground">Ghi chú: {order.note}</p>}
        </div>
        <dl className="space-y-1.5 text-sm">
          <Row label="Tiền hàng" value={formatVnd(order.items_total)} />
          <Row label="Phí vận chuyển" value={formatVnd(order.shipping_fee_total)} />
          {Number(order.discount_total) > 0 && (
            <Row
              label={`Giảm giá${order.platform_voucher ? ` (gồm mã sàn ${order.platform_voucher.code})` : ""}`}
              value={`-${formatVnd(order.discount_total)}`}
            />
          )}
          <div className="flex justify-between border-t border-border/60 pt-2">
            <dt className="font-medium">Tổng thanh toán</dt>
            <dd className="text-lg font-semibold text-primary">{formatVnd(order.grand_total)}</dd>
          </div>
        </dl>
      </section>

      {order.sub_orders.map((s) => (
        <SubOrderCard key={s.id_sub_order} sub={s} paid={order.payment_status === "PAID"} onChanged={setOrder} />
      ))}
    </div>
  );
}

function PaymentBanner({ order, onExpired }: { order: OrderDetail; onExpired: () => void }) {
  const now = useNow();
  const left = Math.max(0, Math.floor((new Date(order.payment_expires_at!).getTime() - now) / 1000));
  const [paying, setPaying] = useState(false);
  useEffect(() => {
    // Hết giờ: chờ vài giây cho server tự hủy rồi tải lại đơn
    if (left === 0) {
      const t = setTimeout(onExpired, 3000);
      return () => clearTimeout(t);
    }
  }, [left, onExpired]);

  const pay = async () => {
    setPaying(true);
    try {
      const { payment_url } = await createVnpayPayment(order.id_order);
      window.location.assign(payment_url);
    } catch (err) {
      toast.error(errorMessage(err));
      setPaying(false);
    }
  };
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
      <div className="flex items-center gap-3 text-sm">
        <Clock className="size-5 text-amber-700" />
        <div>
          <p className="font-medium text-amber-900">Đơn hàng đang chờ thanh toán VNPay</p>
          <p className="text-amber-800">
            {left > 0 ? (
              <>
                Còn <b className="tabular-nums">{mm}:{ss}</b> để thanh toán, quá hạn đơn sẽ tự hủy.
              </>
            ) : (
              "Đã hết hạn thanh toán, đơn sẽ được hủy."
            )}
          </p>
        </div>
      </div>
      <Button onClick={pay} disabled={paying || left === 0}>
        {paying && <Loader2 className="size-4 animate-spin" />} Thanh toán ngay
      </Button>
    </section>
  );
}

const TIMELINE: { key: keyof SubOrder; label: string }[] = [
  { key: "created_at", label: "Đặt hàng" },
  { key: "confirmed_at", label: "Shop xác nhận" },
  { key: "shipped_at", label: "Giao cho vận chuyển" },
  { key: "delivered_at", label: "Đã giao" },
  { key: "completed_at", label: "Hoàn tất" },
];

function SubOrderCard({ sub, paid, onChanged }: { sub: SubOrder; paid: boolean; onChanged: (o: OrderDetail) => void }) {
  const st = SUB_ORDER_STATUS[sub.status];
  const refund = sub.refund_status !== "NONE" ? REFUND_STATUS[sub.refund_status] : null;
  // Hủy được khi chưa giao cho đơn vị vận chuyển: chờ thanh toán, chờ xác nhận, đã xác nhận
  const canCancel = sub.status === "PENDING_PAYMENT" || sub.status === "PENDING" || sub.status === "CONFIRMED";
  const [cancelOpen, setCancelOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);

  const complete = useMutation({
    mutationFn: () => completeSubOrder(sub.id_sub_order),
    onSuccess: (o) => {
      onChanged(o);
      setCompleteOpen(false);
      toast.success("Cảm ơn bạn! Đơn hàng đã hoàn tất, hãy đánh giá sản phẩm nhé.");
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <section className="overflow-hidden rounded-xl bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3">
        <Link href={`/shops/${sub.shop.slug}`} className="flex items-center gap-2 text-sm font-semibold hover:text-primary">
          <Store className="size-4 text-primary" /> {sub.shop.shop_name}
        </Link>
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">{sub.sub_order_code}</span>
          {refund && <StatusBadge tone={refund.tone}>{refund.label}</StatusBadge>}
          <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
        </span>
      </div>

      {/* Mốc thời gian */}
      {sub.status !== "CANCELLED" && sub.status !== "PENDING_PAYMENT" && (
        <ol className="grid grid-cols-5 gap-1 px-5 pt-4 text-center text-[11px]">
          {TIMELINE.map((t) => {
            const at = sub[t.key] as string | null;
            return (
              <li key={t.key} className="space-y-1">
                <span className={cn("mx-auto block h-1.5 rounded-full", at ? "bg-primary" : "bg-muted")} />
                <p className={cn("font-medium", !at && "text-muted-foreground")}>{t.label}</p>
                {at && <p className="text-muted-foreground">{formatDateTime(at)}</p>}
              </li>
            );
          })}
        </ol>
      )}

      <div className="space-y-2 px-5 pt-3 text-sm">
        {sub.shipping_method_name ? (
          <ShippingInfoBlock info={sub} tracking={sub.tracking_code} status={sub.status} shippedAt={sub.shipped_at} />
        ) : (
          sub.tracking_code && (
            <p className="flex items-center gap-2">
              <Truck className="size-4 text-primary" /> Mã vận đơn: <b>{sub.tracking_code}</b>
            </p>
          )
        )}
        {sub.status === "CANCELLED" && (
          <p className="rounded-lg bg-muted px-3 py-2 text-muted-foreground">
            {sub.cancelled_by ? CANCELLED_BY[sub.cancelled_by] : "Đơn đã hủy"}
            {sub.cancelled_at && ` lúc ${formatDateTime(sub.cancelled_at)}`}
            {sub.cancel_reason && `. Lý do: ${sub.cancel_reason}`}
          </p>
        )}
        {sub.status === "RETURNED" && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">
            Giao hàng không thành công{sub.return_reason && `: ${sub.return_reason}`}
          </p>
        )}
        {sub.refund_status === "REJECTED" && sub.refund_reject_reason && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">Lý do từ chối hoàn tiền: {sub.refund_reject_reason}</p>
        )}
        {sub.refund_status === "FAILED" && (
          <p className="text-xs text-muted-foreground">Hoàn tiền qua VNPay chưa thành công, sàn sẽ xử lý lại.</p>
        )}
      </div>

      <ul className="divide-y divide-border/60">
        {sub.items.map((i) => (
          <li key={i.id_sub_order_item} className="flex gap-3 px-5 py-3">
            <Link href={`/products/${i.id_product}`}>
              <ItemThumb src={i.image_url} alt={i.product_name} className="size-16" />
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/products/${i.id_product}`} className="line-clamp-2 text-sm font-medium hover:text-primary">
                {i.product_name}
              </Link>
              <p className="text-xs text-muted-foreground">
                {i.color}, {i.size} · {formatVnd(i.unit_price)} x{i.quantity}
              </p>
            </div>
            <p className="text-sm font-medium">{formatVnd(i.line_total)}</p>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-end justify-between gap-3 border-t border-border/60 bg-surface-low/50 px-5 py-3 text-sm">
        <dl className="space-y-1 text-xs text-muted-foreground">
          <div>
            Tiền hàng {formatVnd(sub.items_total)} · Ship {formatVnd(sub.shipping_fee)}
            {Number(sub.shop_discount) > 0 && ` · Mã shop ${sub.shop_voucher?.code ?? ""} -${formatVnd(sub.shop_discount)}`}
            {Number(sub.platform_discount) > 0 && ` · Mã sàn -${formatVnd(sub.platform_discount)}`}
          </div>
          <div className="text-sm text-foreground">
            Thành tiền: <b className="text-primary">{formatVnd(sub.total)}</b>
          </div>
        </dl>
        <div className="flex flex-wrap gap-2">
          {canCancel && (
            <Button variant="outline" onClick={() => setCancelOpen(true)}>
              Hủy đơn
            </Button>
          )}
          {sub.status === "DELIVERED" && (
            <Button onClick={() => setCompleteOpen(true)}>
              <CheckCircle2 className="size-4" /> Đã nhận hàng
            </Button>
          )}
          {sub.status === "COMPLETED" && (
            <Button variant="outline" nativeButton={false} render={<Link href="/reviews" />}>
              <Star className="size-4" /> Đánh giá
            </Button>
          )}
        </div>
      </div>

      <CancelDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        sub={sub}
        reasonRequired={paid && (sub.status === "PENDING" || sub.status === "CONFIRMED")}
        onDone={onChanged}
      />
      <Dialog open={completeOpen} onOpenChange={setCompleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xác nhận đã nhận hàng?</DialogTitle>
            <DialogDescription>
              Chỉ xác nhận khi bạn đã nhận đủ hàng. Sau khi xác nhận, tiền sẽ được chuyển cho người bán và đơn không thể yêu cầu hủy.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCompleteOpen(false)}>
              Để sau
            </Button>
            <Button onClick={() => complete.mutate()} disabled={complete.isPending}>
              {complete.isPending && <Loader2 className="size-4 animate-spin" />} Đã nhận hàng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function CancelDialog({
  open,
  onOpenChange,
  sub,
  reasonRequired,
  onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  sub: SubOrder;
  /** Đơn đã thanh toán: bắt buộc lý do (≥ 5 ký tự), tạo yêu cầu hoàn tiền chờ admin duyệt */
  reasonRequired: boolean;
  onDone: (o: OrderDetail) => void;
}) {
  const [reason, setReason] = useState("");
  const cancel = useMutation({
    mutationFn: () => cancelSubOrder(sub.id_sub_order, reason.trim() || undefined),
    onSuccess: (o) => {
      onDone(o);
      onOpenChange(false);
      setReason("");
      toast.success(reasonRequired ? "Đã hủy đơn, yêu cầu hoàn tiền đang chờ duyệt" : "Đã hủy đơn hàng");
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const tooShort = reasonRequired && reason.trim().length < 5;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hủy đơn {sub.sub_order_code}?</DialogTitle>
          <DialogDescription>
            {sub.status === "PENDING_PAYMENT"
              ? "Đơn chưa thanh toán: hủy sẽ hủy toàn bộ đơn hàng (tất cả các shop trong lần đặt này)."
              : reasonRequired
                ? "Đơn đã thanh toán qua VNPay. Sau khi hủy, yêu cầu hoàn tiền sẽ được gửi tới sàn để duyệt."
                : "Thao tác này không hoàn tác được."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <label htmlFor={`reason-${sub.id_sub_order}`} className="text-xs font-semibold">
            Lý do hủy{reasonRequired ? <span className="text-destructive"> *</span> : " (không bắt buộc)"}
          </label>
          <Textarea
            id={`reason-${sub.id_sub_order}`}
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ví dụ: Đổi ý, muốn đổi địa chỉ nhận hàng..."
          />
          {reasonRequired && <p className="text-xs text-muted-foreground">Tối thiểu 5 ký tự.</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Không hủy
          </Button>
          <Button variant="destructive" onClick={() => cancel.mutate()} disabled={cancel.isPending || tooShort}>
            {cancel.isPending && <Loader2 className="size-4 animate-spin" />} Hủy đơn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
