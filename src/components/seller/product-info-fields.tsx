"use client";

// Phần "Thông tin cơ bản" và "Thông số" của form sản phẩm (dùng cho cả thêm mới và sửa)
import { Plus, X } from "lucide-react";
import { FormField } from "@/components/form/form-field";
import { FILLED_INPUT } from "@/components/form/inputs";
import { CategoryPicker } from "@/components/seller/category-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const MAX_ATTRIBUTES = 20;

export type ProductInfo = {
  product_name: string;
  id_category?: number;
  description: string;
  attributes: { key: string; value: string }[];
};

export type InfoErrors = Partial<Record<"product_name" | "id_category" | "attributes", string>>;

export function validateInfo(v: ProductInfo): InfoErrors {
  const e: InfoErrors = {};
  const name = v.product_name.trim();
  if (name.length < 2) e.product_name = "Tên sản phẩm tối thiểu 2 ký tự";
  else if (name.length > 200) e.product_name = "Tên sản phẩm tối đa 200 ký tự";
  if (!v.id_category) e.id_category = "Chọn loại mặt hàng";
  const filled = v.attributes.filter((a) => a.key.trim() || a.value.trim());
  if (filled.some((a) => !a.key.trim() || !a.value.trim())) e.attributes = "Mỗi thông số cần đủ tên và giá trị";
  else if (new Set(filled.map((a) => a.key.trim().toLowerCase())).size !== filled.length) e.attributes = "Tên thông số bị trùng";
  return e;
}

/** [{key,value}] → { key: value } (bỏ dòng trống) */
export function toAttributes(rows: ProductInfo["attributes"]) {
  return Object.fromEntries(rows.filter((a) => a.key.trim() && a.value.trim()).map((a) => [a.key.trim(), a.value.trim()]));
}

export function ProductInfoFields({
  value,
  onChange,
  errors,
}: {
  value: ProductInfo;
  onChange: (v: ProductInfo) => void;
  errors: InfoErrors;
}) {
  const set = (patch: Partial<ProductInfo>) => onChange({ ...value, ...patch });
  const setAttr = (i: number, patch: Partial<{ key: string; value: string }>) =>
    set({ attributes: value.attributes.map((a, j) => (j === i ? { ...a, ...patch } : a)) });

  return (
    <div className="space-y-4">
      <FormField id="product_name" label="Tên sản phẩm" required error={errors.product_name} hint={`${value.product_name.length}/200 ký tự`}>
        <Input
          id="product_name"
          className={FILLED_INPUT}
          value={value.product_name}
          maxLength={200}
          onChange={(e) => set({ product_name: e.target.value })}
          aria-invalid={!!errors.product_name}
        />
      </FormField>
      <FormField id="id_category" label="Loại mặt hàng" required error={errors.id_category} hint="Chọn loại cấp cuối, quyết định mức hoa hồng của sàn">
        <CategoryPicker id="id_category" value={value.id_category} onChange={(id) => set({ id_category: id })} invalid={!!errors.id_category} />
      </FormField>
      <FormField id="description" label="Mô tả sản phẩm" hint={`${value.description.length}/5000 ký tự`}>
        <Textarea
          id="description"
          rows={6}
          maxLength={5000}
          className="bg-surface-low"
          value={value.description}
          onChange={(e) => set({ description: e.target.value })}
          placeholder="Chất liệu, phom dáng, hướng dẫn bảo quản..."
        />
      </FormField>

      <div className="space-y-2">
        <p className="text-xs font-semibold">Thông số (hiện thành bảng ở trang sản phẩm)</p>
        {value.attributes.map((a, i) => (
          <div key={i} className="flex gap-2">
            <Input
              className={`${FILLED_INPUT} w-2/5`}
              placeholder="Tên, vd Chất liệu"
              value={a.key}
              maxLength={50}
              onChange={(e) => setAttr(i, { key: e.target.value })}
              aria-label={`Tên thông số ${i + 1}`}
            />
            <Input
              className={`${FILLED_INPUT} flex-1`}
              placeholder="Giá trị, vd Linen"
              value={a.value}
              maxLength={200}
              onChange={(e) => setAttr(i, { value: e.target.value })}
              aria-label={`Giá trị thông số ${i + 1}`}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => set({ attributes: value.attributes.filter((_, j) => j !== i) })}
              aria-label={`Xóa thông số ${i + 1}`}
            >
              <X className="size-4" />
            </Button>
          </div>
        ))}
        {errors.attributes && <p className="text-xs text-destructive">{errors.attributes}</p>}
        {value.attributes.length < MAX_ATTRIBUTES && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => set({ attributes: [...value.attributes, { key: "", value: "" }] })}
          >
            <Plus className="size-4" /> Thêm thông số
          </Button>
        )}
      </div>
    </div>
  );
}
