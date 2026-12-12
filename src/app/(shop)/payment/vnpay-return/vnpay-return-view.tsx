"use client";

// Trang này chỉ hiển thị: gửi toàn bộ query VNPay trả về cho backend kiểm chữ ký.
// Trạng thái đơn chỉ đổi khi IPN (máy chủ VNPay gọi backend) tới, nên sau đó hỏi lại đơn vài lần.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/client";
import { getMyOrder, verifyVnpayReturn } from "@/lib/api/orders";

const POLL_MS = 3000;
const POLL_TIMES = 10; // khoảng 30 giây

export function VnpayReturnView() {
  const search = useSearchParams().toString();
  const verify = useQuery({
    queryKey: ["vnpay-return", search],
    queryFn: () => verifyVnpayReturn(search),
    enabled: search.length > 0,
    retry: false,
    staleTime: Infinity,
  });
  const result = verify.data;
  const id = result?.id_order ?? null;

  // Hết thời gian chờ IPN thì thôi hỏi lại và báo "xem lại sau"
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGaveUp(true), POLL_MS * POLL_TIMES);
    return () => clearTimeout(t);
  }, []);

  const order = useQuery({
    queryKey: ["orders", "detail", id],
    queryFn: () => getMyOrder(id!),
    enabled: !!id && !!result?.success,
    // Chờ IPN: hỏi lại đơn tới khi PAID (tối đa ~30 giây)
    refetchInterval: (q) => (q.state.data?.payment_status === "PAID" || gaveUp ? false : POLL_MS),
  });

  if (!search) return <Box icon="fail" title="Thiếu dữ liệu thanh toán" text="Trang này chỉ mở được khi VNPay chuyển về." />;
  if (verify.isPending) return <Box icon="wait" title="Đang kiểm tra kết quả thanh toán..." />;
  if (verify.isError) return <Box icon="fail" title="Không xác minh được kết quả" text={errorMessage(verify.error)} />;

  const r = result!;
  const orderLink = id ? `/orders/${id}` : "/orders";

  if (!r.success) {
    return (
      <Box icon="fail" title="Thanh toán chưa thành công" text={`${r.message}${r.order_code ? ` (đơn ${r.order_code})` : ""}`}>
        <p className="text-sm text-muted-foreground">Đơn vẫn được giữ trong thời hạn thanh toán, bạn có thể thanh toán lại trong trang đơn hàng.</p>
        <Button nativeButton={false} render={<Link href={orderLink} />}>
          Xem đơn hàng
        </Button>
      </Box>
    );
  }

  const paid = order.data?.payment_status === "PAID" || r.payment_status === "PAID";
  const stillWaiting = !paid && !gaveUp;

  return (
    <Box
      icon={paid ? "ok" : stillWaiting ? "wait" : "pending"}
      title={paid ? "Thanh toán thành công" : "VNPay báo thanh toán thành công"}
      text={
        paid
          ? `Đơn ${r.order_code} đã được thanh toán. Người bán sẽ xác nhận và giao hàng sớm.`
          : stillWaiting
            ? "Đang chờ sàn xác nhận thanh toán từ VNPay..."
            : "Sàn chưa nhận được xác nhận từ VNPay. Trạng thái đơn sẽ tự cập nhật khi có xác nhận, bạn có thể xem lại sau ít phút."
      }
    >
      <div className="flex flex-wrap justify-center gap-2">
        <Button nativeButton={false} render={<Link href={orderLink} />}>
          Xem đơn hàng
        </Button>
        <Button variant="outline" nativeButton={false} render={<Link href="/products" />}>
          Tiếp tục mua sắm
        </Button>
      </div>
    </Box>
  );
}

function Box({
  icon,
  title,
  text,
  children,
}: {
  icon: "ok" | "fail" | "wait" | "pending";
  title: string;
  text?: string;
  children?: React.ReactNode;
}) {
  const Icon = { ok: CheckCircle2, fail: XCircle, wait: Loader2, pending: Clock }[icon];
  const color = { ok: "text-emerald-600", fail: "text-destructive", wait: "text-primary animate-spin", pending: "text-amber-600" }[icon];
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-3 px-4 py-16 text-center">
      <Icon className={`size-14 ${color}`} />
      <h1 className="text-2xl font-medium">{title}</h1>
      {text && <p className="text-muted-foreground">{text}</p>}
      {children}
    </div>
  );
}
