"use client";

// Địa chỉ lấy hàng: nơi đơn vị vận chuyển đến lấy hàng. Chưa điền thì dùng địa chỉ và số điện thoại của shop.
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/form/form-field";
import { FILLED_INPUT } from "@/components/form/inputs";
import { Section } from "@/components/dashboard/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api/client";
import { updatePickup, type SellerShop } from "@/lib/api/seller";
import { PROVINCES } from "@/lib/provinces";
import { SK } from "@/lib/seller-queries";

export function PickupCard({ shop }: { shop: SellerShop }) {
  const qc = useQueryClient();
  const [f, setF] = useState({
    pickup_contact_name: shop.pickup_contact_name ?? shop.shop_name,
    pickup_phone: shop.pickup_phone ?? shop.phone_number,
    pickup_address: shop.pickup_address ?? shop.address,
    pickup_province: shop.pickup_province ?? shop.province ?? "",
    pickup_note: shop.pickup_note ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof f, string>>>({});
  const configured = !!shop.pickup_address;

  const save = useMutation({
    mutationFn: () => updatePickup({ ...f, pickup_note: f.pickup_note.trim() || null }),
    onSuccess: (s) => {
      qc.setQueryData(SK.shop, s);
      toast.success("Đã lưu địa chỉ lấy hàng");
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const submit = () => {
    const e: typeof errors = {};
    if (f.pickup_contact_name.trim().length < 2) e.pickup_contact_name = "Tên người liên hệ tối thiểu 2 ký tự";
    if (!/^0\d{9,10}$/.test(f.pickup_phone.trim())) e.pickup_phone = "Số điện thoại không hợp lệ";
    if (f.pickup_address.trim().length < 10) e.pickup_address = "Địa chỉ tối thiểu 10 ký tự";
    if (!f.pickup_province) e.pickup_province = "Chọn tỉnh/thành phố";
    setErrors(e);
    if (Object.keys(e).length === 0) save.mutate();
  };

  return (
    <Section
      title="Địa chỉ lấy hàng"
      description={
        configured
          ? "Đơn vị vận chuyển đến đây lấy hàng. Đơn đặt sau khi lưu dùng địa chỉ mới, đơn cũ giữ nguyên."
          : "Chưa thiết lập: hệ thống đang dùng địa chỉ và số điện thoại của shop. Điền để chỉ định kho lấy hàng riêng."
      }
      actions={
        <Button onClick={submit} disabled={save.isPending}>
          {save.isPending && <Loader2 className="size-4 animate-spin" />}
          Lưu địa chỉ lấy hàng
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="pickup_contact_name" label="Người liên hệ khi lấy hàng" required error={errors.pickup_contact_name}>
          <Input id="pickup_contact_name" className={FILLED_INPUT} maxLength={100} value={f.pickup_contact_name} onChange={(e) => setF({ ...f, pickup_contact_name: e.target.value })} />
        </FormField>
        <FormField id="pickup_phone" label="Số điện thoại" required error={errors.pickup_phone}>
          <Input id="pickup_phone" className={FILLED_INPUT} inputMode="tel" value={f.pickup_phone} onChange={(e) => setF({ ...f, pickup_phone: e.target.value })} />
        </FormField>
        <FormField id="pickup_address" label="Địa chỉ lấy hàng" required className="sm:col-span-2" error={errors.pickup_address} hint="Số nhà, đường, phường / xã, quận / huyện">
          <Input id="pickup_address" className={FILLED_INPUT} maxLength={255} value={f.pickup_address} onChange={(e) => setF({ ...f, pickup_address: e.target.value })} />
        </FormField>
        <FormField id="pickup_province" label="Tỉnh/thành phố" required error={errors.pickup_province}>
          <select id="pickup_province" className={`${FILLED_INPUT} w-full border`} value={f.pickup_province} onChange={(e) => setF({ ...f, pickup_province: e.target.value })}>
            <option value="">Chọn tỉnh/thành phố</option>
            {PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </FormField>
        <FormField id="pickup_note" label="Ghi chú cho người lấy hàng" hint="Giờ lấy hàng, số tầng, người nhận ở quầy...">
          <Input id="pickup_note" className={FILLED_INPUT} maxLength={255} value={f.pickup_note} onChange={(e) => setF({ ...f, pickup_note: e.target.value })} />
        </FormField>
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <MapPin className="size-3.5" /> Địa chỉ giao đến lấy từ thông tin người nhận trong từng đơn hàng.
      </p>
    </Section>
  );
}
