"use client";

// Nút xử lý đơn của người bán: xác nhận, giao cho vận chuyển, hủy (bắt buộc lý do)
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, PackageCheck, Truck } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/client";
import { cancelSellerOrder, confirmSellerOrder, shipSellerOrder, type SellerSubOrder } from "@/lib/api/seller";
import { SK } from "@/lib/seller-queries";

export function OrderActions({ order, compact }: { order: SellerSubOrder; compact?: boolean }) {
  const qc = useQueryClient();
  const done = (o: SellerSubOrder, msg: string) => {
    toast.success(msg);
    qc.setQueryData(SK.order(o.id_sub_order), o);
    qc.invalidateQueries({ queryKey: SK.orders });
    qc.invalidateQueries({ queryKey: SK.wallet });
  };
  const confirm = useMutation({
    mutationFn: () => confirmSellerOrder(order.id_sub_order),
    onSuccess: (o) => done(o, `Đã xác nhận đơn ${o.sub_order_code}`),
    onError: (err) => toast.error(errorMessage(err)),
  });
  const ship = useMutation({
    mutationFn: () => shipSellerOrder(order.id_sub_order),
    onSuccess: (o) => done(o, `Đã giao cho vận chuyển, mã vận đơn ${o.tracking_code}`),
    onError: (err) => toast.error(errorMessage(err)),
  });
  const [cancelOpen, setCancelOpen] = useState(false);
  const size = compact ? "sm" : "default";
  const canCancel = order.status === "PENDING" || order.status === "CONFIRMED";
  const paid = order.order.payment_status === "PAID";

  return (
    <div className="flex flex-wrap gap-2">
      {order.status === "PENDING" && (
        <Button size={size} onClick={() => confirm.mutate()} disabled={confirm.isPending}>
          {confirm.isPending ? <Loader2 className="size-4 animate-spin" /> : <PackageCheck className="size-4" />} Xác nhận đơn
        </Button>
      )}
      {order.status === "CONFIRMED" && (
        <Button size={size} onClick={() => ship.mutate()} disabled={ship.isPending}>
          {ship.isPending ? <Loader2 className="size-4 animate-spin" /> : <Truck className="size-4" />} Giao cho vận chuyển
        </Button>
      )}
      {canCancel && (
        <Button size={size} variant="outline" onClick={() => setCancelOpen(true)}>
          Hủy đơn
        </Button>
      )}
      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={`Hủy đơn ${order.sub_order_code}?`}
        description={
          paid
            ? "Người mua đã thanh toán qua VNPay: hủy đơn sẽ tự hoàn tiền cho người mua. Hàng được trả lại kho."
            : "Hàng được trả lại kho. Người mua sẽ thấy lý do hủy."
        }
        confirmLabel="Hủy đơn"
        destructive
        reason={{ label: "Lý do hủy", minLength: 5, placeholder: "Ví dụ: Hết hàng, không liên lạc được người mua..." }}
        onConfirm={async (reason) => {
          try {
            const o = await cancelSellerOrder(order.id_sub_order, reason);
            done(o, `Đã hủy đơn ${o.sub_order_code}`);
          } catch (err) {
            toast.error(errorMessage(err));
            throw err;
          }
        }}
      />
    </div>
  );
}
