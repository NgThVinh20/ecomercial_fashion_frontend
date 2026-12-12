"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/form/form-field";
import { FILLED_INPUT } from "@/components/form/inputs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api/client";
import {
  registerShop,
  updateShopApplication,
  type ShopApplication,
  type ShopApplicationInput,
} from "@/lib/api/shop-application";
import { shopApplicationSchema, type ShopApplicationForm, type ShopApplicationValues } from "./shop-application-schema";

type Mode = "register" | "edit" | "resubmit";

const FIELDS: { name: keyof ShopApplicationForm; label: string; hint?: string; required?: boolean; inputMode?: "tel" | "numeric" }[] = [
  { name: "shop_name", label: "Tên shop", required: true, hint: "Tên hiển thị trên sàn, không trùng shop khác" },
  { name: "phone_number", label: "Số điện thoại shop", required: true, inputMode: "tel" },
  { name: "address", label: "Địa chỉ lấy hàng", required: true },
  { name: "tax_code", label: "Mã số thuế", required: true, hint: "10 số, hoặc 10 số kèm -3 số mã chi nhánh" },
];
const BANK_FIELDS: typeof FIELDS = [
  { name: "bank_name", label: "Ngân hàng", required: true, hint: "Ví dụ: Vietcombank" },
  { name: "bank_account_number", label: "Số tài khoản", required: true, inputMode: "numeric" },
  { name: "bank_account_name", label: "Tên chủ tài khoản", required: true, hint: "Viết không dấu, đúng như trên thẻ" },
];

export function ShopApplicationFormView({
  mode,
  shop,
  onSaved,
  onCancel,
}: {
  mode: Mode;
  shop?: ShopApplication;
  onSaved: (shop: ShopApplication) => void;
  onCancel?: () => void;
}) {
  const form = useForm<ShopApplicationForm, unknown, ShopApplicationValues>({
    resolver: zodResolver(shopApplicationSchema),
    defaultValues: {
      shop_name: shop?.shop_name ?? "",
      description: shop?.description ?? "",
      address: shop?.address ?? "",
      phone_number: shop?.phone_number ?? "",
      tax_code: shop?.tax_code ?? "",
      bank_name: shop?.bank_name ?? "",
      bank_account_number: shop?.bank_account_number ?? "",
      bank_account_name: shop?.bank_account_name ?? "",
    },
  });
  const errors = form.formState.errors;

  const submit = form.handleSubmit(async (values) => {
    const input: ShopApplicationInput = { ...values, description: values.description || undefined };
    try {
      let saved: ShopApplication;
      if (mode === "register") saved = await registerShop(input);
      else {
        // Sửa hồ sơ: chỉ gửi trường đã đổi (gửi lại hồ sơ bị từ chối thì gửi đủ để chắc chắn đổi trạng thái)
        const dirty = form.formState.dirtyFields;
        const changed = mode === "resubmit"
          ? input
          : (Object.fromEntries(Object.entries(input).filter(([k]) => dirty[k as keyof ShopApplicationForm])) as Partial<ShopApplicationInput>);
        if (Object.keys(changed).length === 0) {
          toast.info("Bạn chưa thay đổi thông tin nào");
          return;
        }
        saved = await updateShopApplication(changed);
      }
      toast.success(mode === "edit" ? "Đã lưu hồ sơ" : "Đã gửi hồ sơ, vui lòng chờ sàn duyệt");
      onSaved(saved);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  });

  const field = (f: (typeof FIELDS)[number]) => (
    <FormField key={f.name} id={f.name} label={f.label} required={f.required} hint={f.hint} error={errors[f.name]?.message}>
      <Input id={f.name} className={FILLED_INPUT} inputMode={f.inputMode} aria-invalid={!!errors[f.name]} {...form.register(f.name)} />
    </FormField>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-6 rounded-xl bg-card p-5 shadow-sm sm:p-6">
      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-medium">Thông tin shop</legend>
        <div className="grid gap-4 sm:grid-cols-2">{FIELDS.map(field)}</div>
        <FormField id="description" label="Giới thiệu shop" hint="Không bắt buộc, tối đa 2000 ký tự" error={errors.description?.message}>
          <Textarea id="description" rows={3} className="bg-surface-low" {...form.register("description")} />
        </FormField>
      </fieldset>
      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-medium">Tài khoản nhận tiền</legend>
        <div className="grid gap-4 sm:grid-cols-3">{BANK_FIELDS.map(field)}</div>
      </fieldset>
      <div className="flex flex-wrap justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Hủy
          </Button>
        )}
        <Button type="submit" disabled={form.formState.isSubmitting} className="min-w-40">
          {form.formState.isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {mode === "register" ? "Gửi hồ sơ đăng ký" : mode === "resubmit" ? "Gửi lại hồ sơ" : "Lưu thay đổi"}
        </Button>
      </div>
    </form>
  );
}
