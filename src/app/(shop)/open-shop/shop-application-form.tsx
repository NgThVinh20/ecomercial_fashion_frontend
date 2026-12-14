"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/form/form-field";
import { FILLED_INPUT } from "@/components/form/inputs";
import { BankSelect } from "@/components/form/bank-select";
import { ImagePicker } from "@/components/form/image-picker";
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
import { PROVINCES } from "@/lib/provinces";
import { shopApplicationSchema, type ShopApplicationForm, type ShopApplicationValues } from "./shop-application-schema";

type Mode = "register" | "edit" | "resubmit";

const FIELDS: { name: keyof ShopApplicationForm; label: string; hint?: string; required?: boolean; inputMode?: "tel" | "numeric" }[] = [
  { name: "shop_name", label: "Tên shop", required: true, hint: "Tên hiển thị trên sàn, không trùng shop khác" },
  { name: "phone_number", label: "Số điện thoại shop", required: true, inputMode: "tel" },
  { name: "address", label: "Địa chỉ lấy hàng", required: true },
  { name: "tax_code", label: "Mã số thuế", required: true, hint: "10 số, hoặc 10 số kèm -3 số mã chi nhánh" },
];
const BANK_FIELDS: typeof FIELDS = [
  { name: "bank_name", label: "Ngân hàng", required: true, hint: "Chọn từ danh sách" },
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
      province: shop?.province ?? "",
      phone_number: shop?.phone_number ?? "",
      tax_code: shop?.tax_code ?? "",
      bank_name: shop?.bank_name ?? "",
      bank_account_number: shop?.bank_account_number ?? "",
      bank_account_name: shop?.bank_account_name ?? "",
      cccd_number: "",
    },
  });
  const errors = form.formState.errors;
  // Ảnh CCCD mỗi mặt một ảnh (ImagePicker làm việc với mảng)
  const [front, setFront] = useState<File[]>([]);
  const [back, setBack] = useState<File[]>([]);
  const hasIdentity = shop?.identity?.submitted ?? false;

  const submit = form.handleSubmit(async (values) => {
    const input: ShopApplicationInput = {
      ...values,
      description: values.description || undefined,
      cccd_number: values.cccd_number || undefined,
    };
    const files = { cccd_front: front[0], cccd_back: back[0] };
    // Chưa từng gửi CCCD: bắt buộc đủ số và ảnh hai mặt (đăng ký mới, gửi lại hồ sơ). Đã có CCCD thì chỉ gửi phần muốn đổi.
    const anyIdentity = !!input.cccd_number || !!files.cccd_front || !!files.cccd_back;
    const mustHaveIdentity = !hasIdentity && (mode !== "edit" || anyIdentity);
    if (mustHaveIdentity) {
      if (!input.cccd_number) {
        form.setError("cccd_number", { message: "Vui lòng nhập số CCCD" });
        return;
      }
      if (!files.cccd_front || !files.cccd_back) {
        toast.error("Vui lòng tải ảnh CCCD cả mặt trước và mặt sau");
        return;
      }
    }
    try {
      let saved: ShopApplication;
      if (mode === "register") saved = await registerShop(input, files);
      else {
        // Sửa hồ sơ: chỉ gửi trường đã đổi (gửi lại hồ sơ bị từ chối thì gửi đủ để chắc chắn đổi trạng thái)
        const dirty = form.formState.dirtyFields;
        const changed = mode === "resubmit"
          ? input
          : (Object.fromEntries(Object.entries(input).filter(([k]) => dirty[k as keyof ShopApplicationForm])) as Partial<ShopApplicationInput>);
        if (Object.keys(changed).length === 0 && !anyIdentity) {
          toast.info("Bạn chưa thay đổi thông tin nào");
          return;
        }
        saved = await updateShopApplication(changed, files);
      }
      toast.success(mode === "edit" ? "Đã lưu hồ sơ" : "Đã gửi hồ sơ, vui lòng chờ sàn duyệt");
      onSaved(saved);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  });

  const bankName = form.watch("bank_name");
  const field = (f: (typeof FIELDS)[number]) => (
    <FormField key={f.name} id={f.name} label={f.label} required={f.required} hint={f.hint} error={errors[f.name]?.message}>
      {f.name === "bank_name" ? (
        <BankSelect
          id="bank_name"
          value={bankName}
          invalid={!!errors.bank_name}
          onChange={(v) => form.setValue("bank_name", v, { shouldDirty: true, shouldValidate: true })}
        />
      ) : (
        <Input id={f.name} className={FILLED_INPUT} inputMode={f.inputMode} aria-invalid={!!errors[f.name]} {...form.register(f.name)} />
      )}
    </FormField>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-6 rounded-xl bg-card p-5 shadow-sm sm:p-6">
      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-medium">Thông tin shop</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(field)}
          <FormField id="province" label="Tỉnh/thành phố" required hint="Khách lọc sản phẩm theo nơi shop ở" error={errors.province?.message}>
            <select id="province" aria-invalid={!!errors.province} className={`${FILLED_INPUT} w-full border`} {...form.register("province")}>
              <option value="">Chọn tỉnh/thành phố</option>
              {PROVINCES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </FormField>
        </div>
        <FormField id="description" label="Giới thiệu shop" hint="Không bắt buộc, tối đa 2000 ký tự" error={errors.description?.message}>
          <Textarea id="description" rows={3} className="bg-surface-low" {...form.register("description")} />
        </FormField>
      </fieldset>
      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-medium">Tài khoản nhận tiền</legend>
        <div className="grid gap-4 sm:grid-cols-3">{BANK_FIELDS.map(field)}</div>
      </fieldset>
      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-medium">Giấy tờ định danh của chủ shop</legend>
        <p className="flex items-start gap-2 rounded-lg bg-surface-low px-3 py-2 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
          Số CCCD và ảnh hai mặt được mã hóa trước khi lưu. Chỉ quản trị viên sàn xem được khi duyệt hồ sơ, không hiển thị công khai.
        </p>
        <FormField
          id="cccd_number"
          label="Số CCCD"
          required={!hasIdentity && mode !== "edit"}
          hint={hasIdentity ? `Đã cung cấp ${shop?.identity?.cccd_masked}. Bỏ trống nếu không đổi.` : "12 chữ số"}
          error={errors.cccd_number?.message}
        >
          <Input
            id="cccd_number"
            className={FILLED_INPUT}
            inputMode="numeric"
            maxLength={12}
            autoComplete="off"
            aria-invalid={!!errors.cccd_number}
            {...form.register("cccd_number")}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="cccd_front"
            label="Ảnh mặt trước"
            required={!hasIdentity && mode !== "edit"}
            hint={hasIdentity ? "Đã có ảnh. Chọn ảnh mới nếu muốn thay." : "JPG, PNG hoặc WebP, tối đa 5 MB"}
          >
            <ImagePicker files={front} onChange={setFront} max={1} label="Mặt trước" />
          </FormField>
          <FormField
            id="cccd_back"
            label="Ảnh mặt sau"
            required={!hasIdentity && mode !== "edit"}
            hint={hasIdentity ? "Đã có ảnh. Chọn ảnh mới nếu muốn thay." : "JPG, PNG hoặc WebP, tối đa 5 MB"}
          >
            <ImagePicker files={back} onChange={setBack} max={1} label="Mặt sau" />
          </FormField>
        </div>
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
