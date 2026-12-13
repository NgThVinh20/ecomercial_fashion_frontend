"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Box, CreditCard, Loader2, MapPin, Store, Truck } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/form/form-field";
import { FILLED_INPUT } from "@/components/form/inputs";
import { ItemThumb } from "@/components/order/item-thumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CART_KEY } from "@/lib/api/cart";
import { ApiError, errorMessage } from "@/lib/api/client";
import { createOrder, createVnpayPayment, previewOrder, type OrderPreview } from "@/lib/api/orders";
import { formatEta, formatWeight, GOODS_TYPE } from "@/lib/api/shipping";
import { useAuth } from "@/lib/auth/auth-context";
import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { receiverSchema, type ReceiverInput, type ReceiverValues } from "./checkout-schema";
import { VoucherPicker } from "./voucher-picker";

const RECEIVER_KEY = "fm_last_receiver"; // nhớ người nhận lần trước trên trình duyệt này

function readLastReceiver(): Partial<ReceiverInput> {
  try {
    return JSON.parse(localStorage.getItem(RECEIVER_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function CheckoutView() {
  const params = useSearchParams();
  const ids = useMemo(
    () =>
      [...new Set((params.get("items") ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0))].sort(
        (a, b) => a - b,
      ),
    [params],
  );
  if (ids.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="mb-4 text-muted-foreground">Chưa chọn sản phẩm nào để thanh toán.</p>
        <Button nativeButton={false} render={<Link href="/cart" />}>
          Về giỏ hàng
        </Button>
      </div>
    );
  }
  return <Checkout key={ids.join(",")} ids={ids} />;
}

function Checkout({ ids }: { ids: number[] }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { user } = useAuth();

  // Mã voucher đã áp: "platform" và theo id shop. Chỉ đổi khi backend xem trước thành công.
  const [codes, setCodes] = useState<{ platform?: string; shops: Record<number, string> }>({ shops: {} });
  const codeList = useMemo(
    () => [codes.platform, ...Object.values(codes.shops)].filter((c): c is string => !!c).sort(),
    [codes],
  );
  // Phương thức vận chuyển khách chọn (undefined = mặc định của sàn)
  const [methodId, setMethodId] = useState<number | undefined>(undefined);
  const previewKey = (list: string[], mid = methodId) => ["order-preview", ids, list, mid ?? null] as const;
  const preview = useQuery({
    queryKey: previewKey(codeList),
    queryFn: () => previewOrder(ids, codeList, methodId),
    placeholderData: keepPreviousData,
    retry: false,
  });

  /** Thử bộ mã mới: hợp lệ thì áp, lỗi thì báo và giữ bộ mã cũ */
  const tryCodes = async (next: typeof codes) => {
    const list = [next.platform, ...Object.values(next.shops)].filter((c): c is string => !!c).sort();
    try {
      const data = await previewOrder(ids, list, methodId);
      qc.setQueryData(previewKey(list), data);
      setCodes(next);
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    }
  };

  // Mỗi lần mở trang thanh toán dùng một Idempotency-Key; bấm lại "Đặt hàng" (mạng lỗi) gửi lại đúng key này
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [placing, setPlacing] = useState(false);

  const form = useForm<ReceiverInput, unknown, ReceiverValues>({
    resolver: zodResolver(receiverSchema),
    defaultValues: { receiver_name: "", receiver_phone: "", shipping_address: "", note: "", payment_method: "COD" },
  });
  // Điền sẵn: người nhận lần trước, nếu chưa có thì lấy tên + số điện thoại tài khoản
  useEffect(() => {
    const last = readLastReceiver();
    form.reset({
      receiver_name: last.receiver_name ?? user?.fullname ?? "",
      receiver_phone: last.receiver_phone ?? user?.phone_number ?? "",
      shipping_address: last.shipping_address ?? "",
      note: "",
      payment_method: "COD",
    });
  }, [form, user]);
  const method = useWatch({ control: form.control, name: "payment_method" });

  const submit = form.handleSubmit(async (values) => {
    setPlacing(true);
    try {
      const order = await createOrder(
        {
          cart_item_ids: ids,
          voucher_codes: codeList,
          id_shipping_method: (preview.data as OrderPreview | undefined)?.selected_shipping_method ?? undefined,
          receiver_name: values.receiver_name,
          receiver_phone: values.receiver_phone,
          shipping_address: values.shipping_address,
          note: values.note || undefined,
          payment_method: values.payment_method,
        },
        idempotencyKey,
      );
      try {
        localStorage.setItem(
          RECEIVER_KEY,
          JSON.stringify({
            receiver_name: values.receiver_name,
            receiver_phone: values.receiver_phone,
            shipping_address: values.shipping_address,
          }),
        );
      } catch {
        /* trình duyệt chặn lưu trữ: bỏ qua */
      }
      qc.invalidateQueries({ queryKey: CART_KEY });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["vouchers"] }); // các mã vừa dùng không còn gợi ý ở đơn sau

      if (order.payment_method === "VNPAY") {
        try {
          const { payment_url } = await createVnpayPayment(order.id_order);
          window.location.assign(payment_url);
          return; // giữ trạng thái "đang xử lý" trong lúc chuyển sang VNPay
        } catch (err) {
          toast.error(`Đã đặt đơn nhưng chưa mở được VNPay: ${errorMessage(err)}. Bạn có thể thanh toán lại trong đơn hàng.`);
        }
      } else {
        toast.success("Đặt hàng thành công");
      }
      router.replace(`/orders/${order.id_order}`);
    } catch (err) {
      toast.error(errorMessage(err));
      // Giỏ đã đổi (món bị xóa, hết hàng...): tải lại xem trước để hiện lỗi mới nhất
      if (err instanceof ApiError && err.status !== 409) preview.refetch();
      setPlacing(false);
    }
  });

  if (preview.isPending) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 lg:px-12" aria-busy="true">
        <div className="h-9 w-48 animate-pulse rounded bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }
  if (preview.isError && !preview.data) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="mb-1 font-medium">Không thể thanh toán các sản phẩm đã chọn</p>
        <p className="mb-4 text-sm text-muted-foreground">{errorMessage(preview.error)}</p>
        <Button nativeButton={false} render={<Link href="/cart" />}>
          Về giỏ hàng
        </Button>
      </div>
    );
  }
  const p = preview.data as OrderPreview;

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-7xl px-4 py-6 lg:px-12">
      <h1 className="mb-6 text-2xl font-medium tracking-tight sm:text-3xl">Thanh toán</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-5">
          {/* Người nhận */}
          <section className="space-y-4 rounded-xl bg-card p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-medium">
              <MapPin className="size-5 text-primary" /> Thông tin nhận hàng
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="receiver_name" label="Họ tên người nhận" required error={form.formState.errors.receiver_name?.message}>
                <Input id="receiver_name" className={FILLED_INPUT} autoComplete="name" {...form.register("receiver_name")} />
              </FormField>
              <FormField id="receiver_phone" label="Số điện thoại" required error={form.formState.errors.receiver_phone?.message}>
                <Input id="receiver_phone" className={FILLED_INPUT} inputMode="tel" autoComplete="tel" {...form.register("receiver_phone")} />
              </FormField>
            </div>
            <FormField
              id="shipping_address"
              label="Địa chỉ nhận hàng"
              required
              hint="Số nhà, đường, phường / xã, quận / huyện, tỉnh / thành phố"
              error={form.formState.errors.shipping_address?.message}
            >
              <Input id="shipping_address" className={FILLED_INPUT} autoComplete="street-address" {...form.register("shipping_address")} />
            </FormField>
            <FormField id="note" label="Ghi chú cho người bán" error={form.formState.errors.note?.message}>
              <Textarea id="note" rows={2} className="bg-surface-low" placeholder="Không bắt buộc" {...form.register("note")} />
            </FormField>
          </section>

          {/* Các kiện theo shop */}
          {p.shops.map((g, idx) => (
            <section key={g.shop.id_shop} className="overflow-hidden rounded-xl bg-card shadow-sm">
              <div className="flex items-center justify-between gap-2 border-b border-border/60 px-5 py-3">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Store className="size-4 text-primary" /> {g.shop.shop_name}
                </span>
                <span className="text-xs text-muted-foreground">Kiện {idx + 1}/{p.shops.length}</span>
              </div>
              <ul className="divide-y divide-border/60">
                {g.items.map((i) => (
                  <li key={i.id_cart_item} className="flex gap-3 px-5 py-3">
                    <ItemThumb src={i.image_url} alt={i.product_name} className="size-16" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-medium">{i.product_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {i.color}, {i.size} · x{i.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">{formatVnd(i.line_total)}</p>
                  </li>
                ))}
              </ul>
              <div className="space-y-2 border-t border-border/60 bg-surface-low/50 px-5 py-3 text-sm">
                <VoucherPicker
                  label="Voucher của shop"
                  slug={g.shop.slug}
                  applied={codes.shops[g.shop.id_shop]}
                  discount={g.shop_discount}
                  onApply={(code) => tryCodes({ ...codes, shops: { ...codes.shops, [g.shop.id_shop]: code } })}
                  onRemove={() => {
                    const shops = { ...codes.shops };
                    delete shops[g.shop.id_shop];
                    setCodes({ ...codes, shops });
                  }}
                />
                {g.shipping.parcel && (
                  <p className="flex items-start gap-2 rounded-lg bg-card px-3 py-2 text-xs text-muted-foreground">
                    <Box className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    <span>
                      {g.shipping.method?.name ?? "Giao hàng"}
                      {g.shipping.method?.est_days_min != null && ` · dự kiến ${formatEta(g.shipping.method.est_days_min, g.shipping.method.est_days_max)}`}
                      {" · "}kiện {formatWeight(g.shipping.parcel.weight_g)}
                      {g.shipping.parcel.chargeable_g > g.shipping.parcel.weight_g && `, tính phí ${formatWeight(g.shipping.parcel.chargeable_g)}`}
                      {g.shipping.parcel.goods_type !== "NORMAL" && ` · ${GOODS_TYPE[g.shipping.parcel.goods_type]}`}
                      <br />
                      Lấy hàng tại: {g.shipping.pickup_address}
                    </span>
                  </p>
                )}
                <Row label="Tiền hàng" value={formatVnd(g.items_total)} />
                <Row label="Phí vận chuyển" value={formatVnd(g.shipping_fee)} />
                {Number(g.shop_discount) > 0 && <Row label="Voucher shop" value={`-${formatVnd(g.shop_discount)}`} accent />}
                {Number(g.platform_discount) > 0 && <Row label="Voucher sàn (phần của kiện này)" value={`-${formatVnd(g.platform_discount)}`} accent />}
                <Row label="Thành tiền" value={formatVnd(g.total)} strong />
              </div>
            </section>
          ))}
        </div>

        {/* Thanh toán + tổng */}
        <aside className="h-fit space-y-5 rounded-xl bg-card p-5 shadow-sm lg:sticky lg:top-32">
          <div className="space-y-2">
            <h2 className="text-lg font-medium">Voucher của sàn</h2>
            <VoucherPicker
              label="Mã giảm giá của sàn"
              applied={codes.platform}
              discount={p.platform_discount}
              onApply={(code) => tryCodes({ ...codes, platform: code })}
              onRemove={() => setCodes({ ...codes, platform: undefined })}
            />
          </div>

          {p.shipping_methods.length > 0 && (
            <div className="space-y-2" role="radiogroup" aria-label="Phương thức vận chuyển">
              <h2 className="text-lg font-medium">Phương thức vận chuyển</h2>
              {p.shipping_methods.map((m) => {
                const checked = p.selected_shipping_method === m.id_shipping_method;
                return (
                  <label
                    key={m.id_shipping_method}
                    className={cn(
                      "flex items-start gap-3 rounded-lg border p-3 text-sm transition-colors",
                      m.available ? "cursor-pointer" : "cursor-not-allowed opacity-60",
                      checked ? "border-primary bg-brand-soft" : m.available && "hover:border-primary/50",
                    )}
                  >
                    <input
                      type="radio"
                      name="shipping_method"
                      className="mt-1 accent-[var(--primary)]"
                      checked={checked}
                      disabled={!m.available}
                      onChange={() => setMethodId(m.id_shipping_method)}
                    />
                    <Truck className="mt-0.5 size-4 text-primary" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-medium">{m.name}</span>
                        <span className="font-semibold">{m.fee_total !== null ? formatVnd(m.fee_total) : "—"}</span>
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        Dự kiến {formatEta(m.est_days_min, m.est_days_max)}
                        {m.description && ` · ${m.description}`}
                      </span>
                      {!m.available && m.reason && <span className="block text-xs text-destructive">{m.reason}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          )}

          <div className="space-y-2" role="radiogroup" aria-label="Phương thức thanh toán">
            <h2 className="text-lg font-medium">Phương thức thanh toán</h2>
            {(
              [
                { value: "COD", icon: Truck, title: "Thanh toán khi nhận hàng", desc: "Trả tiền mặt cho người giao hàng" },
                { value: "VNPAY", icon: CreditCard, title: "VNPay", desc: "Thẻ ATM, QR ngân hàng. Thanh toán trong 15 phút" },
              ] as const
            ).map((m) => (
              <label
                key={m.value}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors",
                  method === m.value ? "border-primary bg-brand-soft" : "hover:border-primary/50",
                )}
              >
                <input type="radio" value={m.value} className="mt-1 accent-[var(--primary)]" {...form.register("payment_method")} />
                <m.icon className="mt-0.5 size-4 text-primary" />
                <span>
                  <span className="block font-medium">{m.title}</span>
                  <span className="text-xs text-muted-foreground">{m.desc}</span>
                </span>
              </label>
            ))}
          </div>

          <dl className="space-y-2 border-t border-border/60 pt-4 text-sm">
            <Row label="Tiền hàng" value={formatVnd(p.items_total)} />
            <Row label={`Phí vận chuyển (${p.shops.length} kiện)`} value={formatVnd(p.shipping_fee_total)} />
            {Number(p.discount_total) > 0 && <Row label="Giảm giá" value={`-${formatVnd(p.discount_total)}`} accent />}
            <div className="flex items-baseline justify-between pt-2">
              <dt className="font-medium">Tổng thanh toán</dt>
              <dd className="text-2xl font-semibold text-primary">{formatVnd(p.grand_total)}</dd>
            </div>
          </dl>
          {preview.isFetching && <p className="text-xs text-muted-foreground">Đang cập nhật giá...</p>}
          <Button type="submit" className="h-12 w-full text-base" disabled={placing || preview.isFetching}>
            {placing && <Loader2 className="size-4 animate-spin" />}
            {method === "VNPAY" ? "Đặt hàng và thanh toán VNPay" : "Đặt hàng"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            <Link href="/cart" className="hover:text-primary hover:underline">
              Quay lại giỏ hàng
            </Link>
          </p>
        </aside>
      </div>
    </form>
  );
}

function Row({ label, value, accent, strong }: { label: string; value: string; accent?: boolean; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn(accent && "text-emerald-700", strong && "font-semibold")}>{value}</dd>
    </div>
  );
}
