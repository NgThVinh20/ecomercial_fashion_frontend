"use client";

// Đổi màu / size của một món ngay trong giỏ (PATCH /cart/items/:id { id_sku })
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { CartItem } from "@/lib/api/cart";
import type { ProductDetail } from "@/lib/api/catalog-types";
import { api } from "@/lib/api/client";
import { formatVnd } from "@/lib/format";
import { sortSizes } from "@/lib/sizes";
import { cn } from "@/lib/utils";

export function VariantDialog({
  item,
  disabled,
  onPick,
}: {
  item: CartItem;
  disabled?: boolean;
  onPick: (id_sku: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState(item.sku.color);
  const [size, setSize] = useState(item.sku.size);
  const { data: product, isPending, isError } = useQuery({
    queryKey: ["product", item.product.id_product],
    queryFn: () => api<ProductDetail>(`/products/${item.product.id_product}`, { anonymous: true }),
    enabled: open,
  });
  const skus = product?.skus.filter((s) => s.is_active) ?? [];
  const colors = [...new Set(skus.map((s) => s.color))];
  const sizes = sortSizes([...new Set(skus.map((s) => s.size))]);
  const target = skus.find((s) => s.color === color && s.size === size);
  const changed = target && target.id_sku !== item.sku.id_sku;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setColor(item.sku.color);
          setSize(item.sku.size);
        }
      }}
    >
      <DialogTrigger
        disabled={disabled}
        className="inline-flex items-center gap-1 rounded-md bg-surface-low px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
      >
        Phân loại: {item.sku.color}, {item.sku.size} <ChevronDown className="size-3" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Đổi phân loại</DialogTitle>
        </DialogHeader>
        {isPending ? (
          <div className="h-24 animate-pulse rounded-lg bg-muted" />
        ) : isError ? (
          <p className="text-sm text-muted-foreground">Không tải được các phân loại của sản phẩm.</p>
        ) : (
          <div className="space-y-4">
            <Options label="Màu sắc" options={colors} value={color} onPick={setColor} ok={(c) => skus.some((s) => s.color === c && s.stock > 0)} />
            <Options label="Kích cỡ" options={sizes} value={size} onPick={setSize} ok={(z) => skus.some((s) => s.size === z && s.color === color && s.stock > 0)} />
            <p className="text-sm">
              {target
                ? target.stock > 0
                  ? `${formatVnd(target.price)} · còn ${target.stock}`
                  : "Phân loại này đã hết hàng"
                : "Không có phân loại này"}
            </p>
          </div>
        )}
        <DialogFooter>
          <Button
            disabled={!changed || !target || target.stock === 0}
            onClick={() => {
              if (target) onPick(target.id_sku);
              setOpen(false);
            }}
          >
            Xác nhận
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Options({
  label,
  options,
  value,
  onPick,
  ok,
}: {
  label: string;
  options: string[];
  value: string;
  onPick: (v: string) => void;
  ok: (v: string) => boolean;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onPick(o)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm",
              o === value ? "border-primary bg-brand-soft font-semibold text-primary" : "hover:border-primary/60",
              !ok(o) && "border-dashed text-muted-foreground",
            )}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
