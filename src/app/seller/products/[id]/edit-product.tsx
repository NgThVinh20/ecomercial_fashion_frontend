"use client";

// Sửa sản phẩm: thông tin, ảnh (giữ / bỏ / đổi thứ tự / thêm), biến thể (giá, tồn kho, mã, ngừng bán, ảnh riêng, thêm mới).
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ExternalLink, Eye, EyeOff, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { ImagePicker } from "@/components/form/image-picker";
import { StatusBadge } from "@/components/order/status-badge";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  ProductInfoFields,
  toShipping,
  toAttributes,
  validateInfo,
  type InfoErrors,
  type ProductInfo,
} from "@/components/seller/product-info-fields";
import { Section } from "@/components/dashboard/section";
import { SkuTable } from "@/components/seller/sku-table";
import { Button } from "@/components/ui/button";
import { ApiError, errorMessage } from "@/lib/api/client";
import { getSellerProduct, setProductStatus, updateProduct, type SellerProduct } from "@/lib/api/seller";
import { SK } from "@/lib/seller-queries";

const MAX_IMAGES = 9;

export function EditProduct({ id }: { id: number }) {
  const query = useQuery({
    queryKey: SK.product(id),
    queryFn: () => getSellerProduct(id),
    enabled: Number.isInteger(id) && id > 0,
  });

  if (!Number.isInteger(id) || id <= 0 || (query.error instanceof ApiError && query.error.status === 404)) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-muted-foreground">Không tìm thấy sản phẩm.</p>
        <Button nativeButton={false} render={<Link href="/seller/products" />}>
          Về danh sách sản phẩm
        </Button>
      </div>
    );
  }
  if (query.isPending) return <div className="h-96 animate-pulse rounded-xl bg-muted" />;
  if (query.isError) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-muted-foreground">{errorMessage(query.error)}</p>
        <Button onClick={() => query.refetch()}>Thử lại</Button>
      </div>
    );
  }
  // Phần thông tin và ảnh giữ giá trị đang sửa khi dữ liệu tải lại; bảng biến thể luôn theo dữ liệu mới
  return <EditForm key={query.data.id_product} product={query.data} />;
}

const STATUS = {
  ACTIVE: { label: "Đang bán", tone: "success" },
  HIDDEN: { label: "Đang ẩn", tone: "muted" },
  BANNED: { label: "Bị cấm", tone: "danger" },
} as const;

function EditForm({ product }: { product: SellerProduct }) {
  const qc = useQueryClient();
  const saved = (p?: SellerProduct) => {
    if (p) qc.setQueryData(SK.product(product.id_product), { ...product, ...p });
    qc.invalidateQueries({ queryKey: SK.products });
  };

  // ---- Thông tin ----
  const [info, setInfo] = useState<ProductInfo>({
    product_name: product.product_name,
    id_category: product.id_category,
    description: product.description ?? "",
    attributes: Object.entries(product.attributes ?? {}).map(([key, value]) => ({ key, value: String(value) })),
    weight_g: String(product.weight_g),
    length_cm: String(product.length_cm),
    width_cm: String(product.width_cm),
    height_cm: String(product.height_cm),
    goods_type: product.goods_type,
  });
  const [errors, setErrors] = useState<InfoErrors>({});
  const saveInfo = useMutation({
    mutationFn: () =>
      updateProduct(product.id_product, {
        product_name: info.product_name.trim(),
        id_category: info.id_category,
        description: info.description.trim(),
        attributes: toAttributes(info.attributes),
        ...toShipping(info),
      }),
    onSuccess: (p) => {
      toast.success("Đã lưu thông tin sản phẩm");
      saved(p);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  // ---- Ảnh ----
  const [keep, setKeep] = useState<string[]>(product.images);
  const [added, setAdded] = useState<File[]>([]);
  const imagesChanged = added.length > 0 || keep.join("|") !== product.images.join("|");
  const saveImages = useMutation({
    mutationFn: () => updateProduct(product.id_product, { keep_images: keep, images: added }),
    onSuccess: (p) => {
      toast.success("Đã lưu ảnh sản phẩm");
      setAdded([]);
      saved(p);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const move = (i: number, d: -1 | 1) => {
    const next = [...keep];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setKeep(next);
  };

  const status = useMutation({
    mutationFn: () => setProductStatus(product.id_product, product.status === "ACTIVE" ? "HIDDEN" : "ACTIVE"),
    onSuccess: () => {
      toast.success(product.status === "ACTIVE" ? "Đã ẩn sản phẩm" : "Sản phẩm đã hiện trở lại");
      qc.invalidateQueries({ queryKey: ["seller", "products"] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <Link href="/seller/products" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-4" /> Tất cả sản phẩm
      </Link>
      <PageHeader
        eyebrow="Sửa sản phẩm"
        title={product.product_name}
        description={`Đã bán ${product.sold_count} · Loại: ${product.category.category_name}`}
        actions={
          <>
            <StatusBadge tone={STATUS[product.status].tone} className="self-center">
              {STATUS[product.status].label}
            </StatusBadge>
            {product.status === "ACTIVE" && (
              <Button variant="outline" nativeButton={false} render={<Link href={`/products/${product.id_product}`} target="_blank" />}>
                <ExternalLink className="size-4" /> Xem trên sàn
              </Button>
            )}
            {product.status !== "BANNED" && (
              <Button variant="outline" onClick={() => status.mutate()} disabled={status.isPending}>
                {product.status === "ACTIVE" ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                {product.status === "ACTIVE" ? "Ẩn sản phẩm" : "Hiện sản phẩm"}
              </Button>
            )}
          </>
        }
      />

      {product.status === "BANNED" && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <b>Sản phẩm bị sàn cấm bán.</b> {product.ban_reason && `Lý do: ${product.ban_reason}. `}Sửa nội dung theo yêu cầu rồi liên hệ sàn để
          được xem xét lại.
        </div>
      )}

      <Section
        step={1}
        title="Thông tin cơ bản"
        actions={
          <Button
            onClick={() => {
              const e = validateInfo(info);
              setErrors(e);
              if (Object.keys(e).length === 0) saveInfo.mutate();
            }}
            disabled={saveInfo.isPending}
          >
            {saveInfo.isPending && <Loader2 className="size-4 animate-spin" />} Lưu thông tin
          </Button>
        }
      >
        <ProductInfoFields value={info} onChange={setInfo} errors={errors} />
      </Section>

      <Section
        step={2}
        title="Hình ảnh"
        description={`Tổng 1–${MAX_IMAGES} ảnh. Ảnh đầu tiên là ảnh bìa; dùng mũi tên để đổi thứ tự.`}
        actions={
          <Button onClick={() => saveImages.mutate()} disabled={!imagesChanged || saveImages.isPending || keep.length + added.length === 0}>
            {saveImages.isPending && <Loader2 className="size-4 animate-spin" />} Lưu ảnh
          </Button>
        }
      >
        <div className="flex flex-wrap gap-2">
          {keep.map((src, i) => (
            <div key={src} className="group relative size-24 overflow-hidden rounded-lg bg-surface-low">
              <Image src={src} alt={`Ảnh ${i + 1}`} fill sizes="96px" className="object-cover" />
              {i === 0 && (
                <span className="absolute bottom-1 left-1 rounded bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">Bìa</span>
              )}
              <div className="absolute inset-x-1 top-1 flex justify-between">
                <span className="flex gap-0.5">
                  {i > 0 && (
                    <button type="button" onClick={() => move(i, -1)} className="flex size-5 items-center justify-center rounded-full bg-black/60 text-white" aria-label={`Đưa ảnh ${i + 1} lên trước`}>
                      <ArrowLeft className="size-3" />
                    </button>
                  )}
                  {i < keep.length - 1 && (
                    <button type="button" onClick={() => move(i, 1)} className="flex size-5 items-center justify-center rounded-full bg-black/60 text-white" aria-label={`Đưa ảnh ${i + 1} ra sau`}>
                      <ArrowRight className="size-3" />
                    </button>
                  )}
                </span>
                <button type="button" onClick={() => setKeep(keep.filter((x) => x !== src))} className="flex size-5 items-center justify-center rounded-full bg-black/60 text-white" aria-label={`Bỏ ảnh ${i + 1}`}>
                  <X className="size-3" />
                </button>
              </div>
            </div>
          ))}
          {keep.length < MAX_IMAGES && (
            <ImagePicker files={added} onChange={setAdded} max={MAX_IMAGES - keep.length} label="Thêm ảnh" />
          )}
        </div>
        {keep.length + added.length === 0 && <p className="mt-2 text-xs text-destructive">Sản phẩm cần ít nhất 1 ảnh.</p>}
      </Section>

      <Section step={3} title="Biến thể (màu, size)" description="Sửa xong từng dòng thì bấm Lưu ở dòng đó. Size và màu không đổi được: ngừng bán biến thể cũ rồi thêm biến thể mới.">
        <SkuTable product={product} onChanged={() => qc.invalidateQueries({ queryKey: ["seller", "products"] })} />
      </Section>
    </div>
  );
}
