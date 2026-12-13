"use client";

// Thêm sản phẩm mới (theo Stitch "Thêm sản phẩm mới"): thông tin cơ bản, ảnh, phân loại màu / size và SKU.
// Ảnh riêng cho từng màu thêm ở trang sửa sau khi tạo (API tạo sản phẩm chưa nhận ảnh biến thể).
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ImagePicker } from "@/components/form/image-picker";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  DEFAULT_SHIPPING,
  ProductInfoFields,
  toShipping,
  toAttributes,
  validateInfo,
  type InfoErrors,
  type ProductInfo,
} from "@/components/seller/product-info-fields";
import { Section } from "@/components/dashboard/section";
import { toNewSkus, validateVariants, VariantBuilder, type VariantRow } from "@/components/seller/variant-builder";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/client";
import { createProduct } from "@/lib/api/seller";
import { SK } from "@/lib/seller-queries";

const MAX_IMAGES = 9;

const EMPTY_INFO: ProductInfo = { product_name: "", description: "", attributes: [{ key: "Chất liệu", value: "" }], ...DEFAULT_SHIPPING };

export function NewProductForm() {
  const router = useRouter();
  const qc = useQueryClient();
  const [info, setInfo] = useState<ProductInfo>(EMPTY_INFO);
  // Next.js giữ trang cũ khi chuyển trang: tạo xong phải xóa form, kẻo lần sau mở lại còn dữ liệu cũ
  const [formKey, setFormKey] = useState(0);
  const [images, setImages] = useState<File[]>([]);
  const [rows, setRows] = useState<VariantRow[]>([]);
  const [errors, setErrors] = useState<InfoErrors & { images?: string; variants?: string }>({});
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const e = {
      ...validateInfo(info),
      ...(images.length === 0 && { images: "Cần ít nhất 1 ảnh" }),
      ...(validateVariants(rows) && { variants: validateVariants(rows)! }),
    };
    setErrors(e);
    if (Object.keys(e).length > 0) {
      toast.error("Vui lòng kiểm tra lại các mục được đánh dấu");
      return;
    }
    setSaving(true);
    try {
      const product = await createProduct({
        product_name: info.product_name.trim(),
        id_category: info.id_category!,
        description: info.description.trim() || undefined,
        attributes: toAttributes(info.attributes),
        ...toShipping(info),
        skus: toNewSkus(rows),
        images,
      });
      qc.invalidateQueries({ queryKey: SK.products });
      toast.success("Đã đăng sản phẩm");
      setInfo(EMPTY_INFO);
      setImages([]);
      setRows([]);
      setErrors({});
      setSaving(false);
      setFormKey((k) => k + 1);
      router.replace(`/seller/products/${product.id_product}`);
    } catch (err) {
      toast.error(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <div className="pb-24">
      <PageHeader eyebrow="Quản lý sản phẩm" title="Thêm sản phẩm mới" description="Sản phẩm hiện trên sàn ngay sau khi đăng." />
      <div className="space-y-6">
        <Section step={1} title="Thông tin cơ bản">
          <ProductInfoFields value={info} onChange={setInfo} errors={errors} />
        </Section>
        <Section step={2} title="Hình ảnh" description={`1–${MAX_IMAGES} ảnh JPEG, PNG, WebP, mỗi ảnh ≤ 5 MB. Ảnh đầu tiên là ảnh bìa.`}>
          <ImagePicker files={images} onChange={setImages} max={MAX_IMAGES} />
          {errors.images && <p className="mt-2 text-xs text-destructive">{errors.images}</p>}
        </Section>
        <Section step={3} title="Phân loại hàng và SKU" description="Mỗi tổ hợp màu và size là một biến thể có giá và tồn kho riêng.">
          <VariantBuilder key={formKey} productName={info.product_name} rows={rows} onChange={setRows} />
          {errors.variants && <p className="mt-2 text-xs text-destructive">{errors.variants}</p>}
        </Section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border/60 bg-background/95 backdrop-blur lg:left-64">
        <div className="flex justify-end gap-2 px-4 py-3 lg:px-8">
          <Button variant="outline" nativeButton={false} render={<Link href="/seller/products" />}>
            Hủy
          </Button>
          <Button onClick={submit} disabled={saving} className="min-w-40">
            {saving && <Loader2 className="size-4 animate-spin" />} Lưu và đăng bán
          </Button>
        </div>
      </div>
    </div>
  );
}
