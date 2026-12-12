"use client";

// Tạo / sửa voucher (shop hoặc sàn). Quy tắc của backend:
// - Chưa bắt đầu: sửa được mọi trường.
// - Đang diễn ra: chỉ đổi tên, tăng số lượt, lùi thời gian kết thúc.
// - Giảm theo %: 1–100 và bắt buộc mức giảm tối đa. Thời gian chạy tối đa 180 ngày.
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/form/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api/client";
import { createAdminVoucher, updateAdminVoucher } from "@/lib/api/admin";
import { createSellerVoucher, updateSellerVoucher, type SellerVoucher, type VoucherInput } from "@/lib/api/seller";
import type { VoucherScope } from "./vouchers-manager";

const API = {
  shop: { create: createSellerVoucher, update: updateSellerVoucher, createTitle: "Tạo voucher shop" },
  platform: { create: createAdminVoucher, update: updateAdminVoucher, createTitle: "Tạo voucher sàn" },
} as const;

const MAX_DAYS = 180;
const DAY = 86_400_000;

/** Date → "YYYY-MM-DDTHH:mm" theo giờ Việt Nam (cho ô datetime-local) */
function toLocalInput(d: Date) {
  const vn = new Date(d.getTime() + 7 * 3600_000);
  return vn.toISOString().slice(0, 16);
}
/** "YYYY-MM-DDTHH:mm" (giờ Việt Nam) → ISO có múi giờ */
const toIso = (v: string) => `${v}:00+07:00`;

type Form = {
  code: string;
  name: string;
  discount_type: "FIXED" | "PERCENT";
  discount_value: string;
  max_discount: string;
  min_order_value: string;
  usage_limit: string;
  start_at: string;
  end_at: string;
};

export function VoucherFormDialog({
  scope,
  voucher,
  onClose,
  onSaved,
}: {
  scope: VoucherScope;
  voucher?: SellerVoucher;
  onClose: () => void;
  onSaved: () => void;
}) {
  const call = API[scope];
  const ongoing = voucher?.state === "ONGOING";
  const [f, setF] = useState<Form>(() => {
    if (voucher)
      return {
        code: voucher.code,
        name: voucher.name,
        discount_type: voucher.discount_type,
        discount_value: String(Number(voucher.discount_value)),
        max_discount: voucher.max_discount ? String(Number(voucher.max_discount)) : "",
        min_order_value: String(Number(voucher.min_order_value)),
        usage_limit: String(voucher.usage_limit),
        start_at: toLocalInput(new Date(voucher.start_at)),
        end_at: toLocalInput(new Date(voucher.end_at)),
      };
    const start = new Date(Date.now() + 10 * 60_000);
    return {
      code: "",
      name: "",
      discount_type: "FIXED",
      discount_value: "",
      max_discount: "",
      min_order_value: "0",
      usage_limit: "100",
      start_at: toLocalInput(start),
      end_at: toLocalInput(new Date(start.getTime() + 30 * DAY)),
    };
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<Form>) => setF({ ...f, ...patch });

  const validate = () => {
    const e: Partial<Record<keyof Form, string>> = {};
    if (!/^[A-Z0-9]{5,20}$/.test(f.code.trim().toUpperCase())) e.code = "5–20 chữ cái không dấu hoặc chữ số";
    if (f.name.trim().length < 3) e.name = "Tên tối thiểu 3 ký tự";
    const value = Number(f.discount_value);
    if (!Number.isInteger(value) || value <= 0) e.discount_value = "Nhập số nguyên dương";
    else if (f.discount_type === "PERCENT" && value > 100) e.discount_value = "Giảm theo % chỉ từ 1 đến 100";
    else if (f.discount_type === "FIXED" && value < 1000) e.discount_value = "Tối thiểu 1.000₫";
    if (f.discount_type === "PERCENT" && !(Number(f.max_discount) > 0)) e.max_discount = "Giảm theo % phải có mức giảm tối đa";
    if (!(Number(f.min_order_value) >= 0)) e.min_order_value = "Nhập số ≥ 0";
    const limit = Number(f.usage_limit);
    if (!Number.isInteger(limit) || limit < 1) e.usage_limit = "Tối thiểu 1 lượt";
    else if (ongoing && limit < voucher!.usage_limit) e.usage_limit = "Voucher đang diễn ra chỉ được tăng số lượt";
    const start = new Date(toIso(f.start_at)).getTime();
    const end = new Date(toIso(f.end_at)).getTime();
    if (!ongoing && start < Date.now() - 5 * 60_000) e.start_at = "Không được ở quá khứ";
    if (end <= start) e.end_at = "Phải sau thời gian bắt đầu";
    else if (end - start > MAX_DAYS * DAY) e.end_at = `Tối đa ${MAX_DAYS} ngày`;
    if (ongoing && end < new Date(voucher!.end_at).getTime()) e.end_at = "Chỉ được lùi thời gian kết thúc";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      if (ongoing) {
        await call.update(voucher!.id_voucher, {
          name: f.name.trim(),
          usage_limit: Number(f.usage_limit),
          end_at: toIso(f.end_at),
        });
      } else {
        const input: VoucherInput = {
          code: f.code.trim().toUpperCase(),
          name: f.name.trim(),
          discount_type: f.discount_type,
          discount_value: Number(f.discount_value),
          max_discount: f.discount_type === "PERCENT" ? Number(f.max_discount) : null,
          min_order_value: Number(f.min_order_value) || 0,
          usage_limit: Number(f.usage_limit),
          start_at: toIso(f.start_at),
          end_at: toIso(f.end_at),
        };
        if (voucher) await call.update(voucher.id_voucher, input);
        else await call.create(input);
      }
      toast.success(voucher ? "Đã lưu voucher" : "Đã tạo voucher");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
      setSaving(false);
    }
  };

  const locked = ongoing; // đang diễn ra: khóa các trường không được sửa
  const input = "h-10 bg-surface-low";

  return (
    <Dialog open onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{voucher ? `Sửa voucher ${voucher.code}` : call.createTitle}</DialogTitle>
        </DialogHeader>
        {ongoing && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Voucher đang diễn ra: chỉ đổi được tên, tăng số lượt và lùi thời gian kết thúc.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="v-code" label="Mã voucher" required error={errors.code} hint="Chữ in hoa không dấu và số">
            <Input id="v-code" className={`${input} uppercase`} value={f.code} maxLength={20} disabled={locked} onChange={(e) => set({ code: e.target.value.toUpperCase() })} />
          </FormField>
          <FormField id="v-name" label="Tên voucher" required error={errors.name}>
            <Input id="v-name" className={input} value={f.name} maxLength={100} onChange={(e) => set({ name: e.target.value })} />
          </FormField>
          <FormField id="v-type" label="Loại giảm" required>
            <select
              id="v-type"
              value={f.discount_type}
              disabled={locked}
              onChange={(e) => set({ discount_type: e.target.value as Form["discount_type"] })}
              className="h-10 rounded-lg bg-surface-low px-3 text-sm outline-none"
            >
              <option value="FIXED">Số tiền (₫)</option>
              <option value="PERCENT">Phần trăm (%)</option>
            </select>
          </FormField>
          <FormField id="v-value" label={f.discount_type === "PERCENT" ? "Mức giảm (%)" : "Mức giảm (₫)"} required error={errors.discount_value}>
            <Input id="v-value" type="number" className={input} value={f.discount_value} disabled={locked} onChange={(e) => set({ discount_value: e.target.value })} />
          </FormField>
          {f.discount_type === "PERCENT" && (
            <FormField id="v-max" label="Giảm tối đa (₫)" required error={errors.max_discount}>
              <Input id="v-max" type="number" className={input} value={f.max_discount} disabled={locked} onChange={(e) => set({ max_discount: e.target.value })} />
            </FormField>
          )}
          <FormField
            id="v-min"
            label="Đơn tối thiểu (₫)"
            error={errors.min_order_value}
            hint={scope === "shop" ? "Tính trên tiền hàng của shop" : "Tính trên tổng tiền hàng của đơn"}
          >
            <Input id="v-min" type="number" className={input} value={f.min_order_value} disabled={locked} onChange={(e) => set({ min_order_value: e.target.value })} />
          </FormField>
          <FormField id="v-limit" label="Tổng số lượt" required error={errors.usage_limit} hint="Mỗi người mua dùng 1 lần">
            <Input id="v-limit" type="number" className={input} value={f.usage_limit} onChange={(e) => set({ usage_limit: e.target.value })} />
          </FormField>
          <FormField id="v-start" label="Bắt đầu" required error={errors.start_at}>
            <Input id="v-start" type="datetime-local" className={input} value={f.start_at} disabled={locked} onChange={(e) => set({ start_at: e.target.value })} />
          </FormField>
          <FormField id="v-end" label="Kết thúc" required error={errors.end_at} hint={`Tối đa ${MAX_DAYS} ngày`}>
            <Input id="v-end" type="datetime-local" className={input} value={f.end_at} onChange={(e) => set({ end_at: e.target.value })} />
          </FormField>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />} {voucher ? "Lưu" : "Tạo voucher"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
