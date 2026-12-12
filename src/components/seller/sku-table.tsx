"use client";

// Bảng biến thể ở trang sửa sản phẩm: sửa giá / tồn kho / mã, bật tắt đang bán, ảnh riêng; thêm biến thể mới.
import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { errorMessage } from "@/lib/api/client";
import { addSku, updateSku, type SellerProduct, type SellerSku } from "@/lib/api/seller";
import { checkImage, IMAGE_TYPES } from "@/lib/images";
import { sortSizes } from "@/lib/sizes";

export function SkuTable({ product, onChanged }: { product: SellerProduct; onChanged: () => void }) {
  // Sắp theo màu rồi size quen thuộc
  const sizeOrder = sortSizes([...new Set(product.skus.map((s) => s.size))]);
  const skus = [...product.skus].sort(
    (a, b) => a.color.localeCompare(b.color, "vi") || sizeOrder.indexOf(a.size) - sizeOrder.indexOf(b.size),
  );
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="py-2 pr-2 font-semibold">Ảnh</th>
              <th className="py-2 pr-2 font-semibold">Màu / Size</th>
              <th className="py-2 pr-2 font-semibold">Mã SKU</th>
              <th className="py-2 pr-2 font-semibold">Giá bán (₫)</th>
              <th className="py-2 pr-2 font-semibold">Tồn kho</th>
              <th className="py-2 pr-2 font-semibold">Đang bán</th>
              <th className="py-2 font-semibold" />
            </tr>
          </thead>
          <tbody>
            {skus.map((s) => (
              <SkuRow key={`${s.id_sku}-${s.price}-${s.stock}-${s.sku_code}-${s.is_active}-${s.image_url}`} productId={product.id_product} sku={s} onChanged={onChanged} />
            ))}
          </tbody>
        </table>
      </div>
      <AddSkuForm productId={product.id_product} onChanged={onChanged} />
    </div>
  );
}

function SkuRow({ productId, sku, onChanged }: { productId: number; sku: SellerSku; onChanged: () => void }) {
  const [code, setCode] = useState(sku.sku_code);
  const [price, setPrice] = useState(String(Number(sku.price)));
  const [stock, setStock] = useState(String(sku.stock));
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = code !== sku.sku_code || Number(price) !== Number(sku.price) || Number(stock) !== sku.stock;

  const run = async (fields: Parameters<typeof updateSku>[2], image?: File | null, msg = "Đã lưu biến thể") => {
    setBusy(true);
    try {
      await updateSku(productId, sku.id_sku, fields, image);
      toast.success(msg);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const p = Number(price);
    const st = Number(stock);
    if (!code.trim()) return toast.error("Mã SKU không được để trống");
    if (!Number.isInteger(p) || p <= 0) return toast.error("Giá phải là số nguyên dương");
    if (stock === "" || !Number.isInteger(st) || st < 0) return toast.error("Tồn kho phải là số nguyên ≥ 0");
    run({
      ...(code !== sku.sku_code && { sku_code: code.trim() }),
      ...(p !== Number(sku.price) && { price: p }),
      ...(st !== sku.stock && { stock: st }),
    });
  };

  return (
    <tr className={`border-t border-border/60 ${sku.is_active ? "" : "opacity-60"}`}>
      <td className="py-2 pr-2">
        <div className="relative size-12 overflow-hidden rounded-lg bg-surface-low">
          {sku.image_url ? (
            <>
              <Image src={sku.image_url} alt={`${sku.color} ${sku.size}`} fill sizes="48px" className="object-cover" />
              <button
                type="button"
                onClick={() => run({ remove_image: true }, null, "Đã bỏ ảnh biến thể")}
                disabled={busy}
                className="absolute top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-black/60 text-white"
                aria-label={`Bỏ ảnh ${sku.color} ${sku.size}`}
              >
                <X className="size-2.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="flex size-full items-center justify-center text-muted-foreground hover:text-primary"
              aria-label={`Thêm ảnh ${sku.color} ${sku.size}`}
              title="Ảnh riêng của màu này"
            >
              <ImagePlus className="size-4" />
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            hidden
            accept={IMAGE_TYPES.join(",")}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              const err = checkImage(f);
              if (err) return toast.error(err);
              run({}, f, "Đã thêm ảnh biến thể");
            }}
          />
        </div>
      </td>
      <td className="py-2 pr-2 whitespace-nowrap">
        {sku.color} / {sku.size}
      </td>
      <td className="py-2 pr-2">
        <Input value={code} maxLength={50} onChange={(e) => setCode(e.target.value)} className="h-9 w-40" aria-label={`Mã SKU ${sku.color} ${sku.size}`} />
      </td>
      <td className="py-2 pr-2">
        <Input type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} className="h-9 w-32" aria-label={`Giá ${sku.color} ${sku.size}`} />
      </td>
      <td className="py-2 pr-2">
        <Input type="number" min={0} value={stock} onChange={(e) => setStock(e.target.value)} className={`h-9 w-24 ${sku.stock === 0 ? "text-destructive" : ""}`} aria-label={`Tồn kho ${sku.color} ${sku.size}`} />
      </td>
      <td className="py-2 pr-2">
        <Switch
          checked={sku.is_active}
          disabled={busy}
          onCheckedChange={(v) => run({ is_active: v }, null, v ? "Biến thể đã mở bán lại" : "Đã ngừng bán biến thể")}
          aria-label={`Đang bán ${sku.color} ${sku.size}`}
        />
      </td>
      <td className="py-2 text-right">
        <Button size="sm" onClick={save} disabled={!dirty || busy}>
          {busy && <Loader2 className="size-3.5 animate-spin" />} Lưu
        </Button>
      </td>
    </tr>
  );
}

function AddSkuForm({ productId, onChanged }: { productId: number; onChanged: () => void }) {
  const empty = { color: "", size: "", sku_code: "", price: "", stock: "" };
  const [v, setV] = useState(empty);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus className="size-4" /> Thêm biến thể
      </Button>
    );
  }
  const submit = async () => {
    const price = Number(v.price);
    const stock = Number(v.stock);
    if (!v.color.trim() || !v.size.trim() || !v.sku_code.trim()) return toast.error("Nhập đủ màu, size và mã SKU");
    if (!Number.isInteger(price) || price <= 0) return toast.error("Giá phải là số nguyên dương");
    if (v.stock === "" || !Number.isInteger(stock) || stock < 0) return toast.error("Tồn kho phải là số nguyên ≥ 0");
    setBusy(true);
    try {
      await addSku(productId, { color: v.color.trim(), size: v.size.trim(), sku_code: v.sku_code.trim(), price, stock });
      toast.success("Đã thêm biến thể");
      setV(empty);
      setOpen(false);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-wrap items-end gap-2 rounded-lg bg-surface-low p-3">
      {(
        [
          ["color", "Màu", "w-28"],
          ["size", "Size", "w-20"],
          ["sku_code", "Mã SKU", "w-40"],
          ["price", "Giá (₫)", "w-32"],
          ["stock", "Tồn kho", "w-24"],
        ] as const
      ).map(([k, label, w]) => (
        <label key={k} className="grid gap-1 text-xs font-semibold">
          {label}
          <Input
            type={k === "price" || k === "stock" ? "number" : "text"}
            value={v[k]}
            onChange={(e) => setV({ ...v, [k]: e.target.value })}
            className={`h-9 bg-background ${w}`}
          />
        </label>
      ))}
      <Button size="sm" className="h-9" onClick={submit} disabled={busy}>
        {busy && <Loader2 className="size-3.5 animate-spin" />} Thêm
      </Button>
      <Button size="sm" variant="ghost" className="h-9" onClick={() => setOpen(false)}>
        Hủy
      </Button>
    </div>
  );
}
