"use client";

// Phần đầu trang chi tiết: bộ ảnh + khung mua hàng (chọn màu, size, số lượng, thêm vào giỏ).
// Chọn màu có ảnh riêng (image_url của biến thể) thì bộ ảnh chuyển sang ảnh đó.
import { useMemo, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ImageOff, Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import { toast } from "sonner";
import { RatingStars } from "@/components/catalog/rating-stars";
import { Button } from "@/components/ui/button";
import { useAddToCart } from "@/hooks/use-cart";
import type { ProductDetail, Sku } from "@/lib/api/catalog-types";
import { ApiError, errorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { formatCount, formatPriceRange, formatRating, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

const MAX_QTY = 99; // giới hạn số lượng một biến thể trong giỏ (theo backend)

const uniq = (xs: string[]) => [...new Set(xs)];

// Sắp size theo thứ tự quen thuộc (XS < S < M < L < XL...), size số theo giá trị, còn lại theo chữ
const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "4XL", "FREESIZE", "FREE SIZE"];
function sizeRank(s: string) {
  const i = SIZE_ORDER.indexOf(s.trim().toUpperCase());
  if (i >= 0) return i;
  const n = Number(s);
  return Number.isFinite(n) ? 100 + n : 10_000;
}
const sortSizes = (xs: string[]) =>
  [...xs].sort((a, b) => sizeRank(a) - sizeRank(b) || a.localeCompare(b, "vi"));

export function ProductPurchase({ product }: { product: ProductDetail }) {
  const skus = useMemo(() => product.skus.filter((s) => s.is_active), [product.skus]);
  const colors = useMemo(() => uniq(skus.map((s) => s.color)), [skus]);
  const sizes = useMemo(() => sortSizes(uniq(skus.map((s) => s.size))), [skus]);

  // Chỉ có một lựa chọn thì chọn sẵn
  const [color, setColor] = useState<string | null>(colors.length === 1 ? colors[0] : null);
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [qty, setQty] = useState(1);

  const find = (c: string | null, s: string | null): Sku | undefined =>
    skus.find((k) => k.color === c && k.size === s);
  const selected = find(color, size);
  const maxQty = selected ? Math.min(selected.stock, MAX_QTY) : MAX_QTY;
  const totalStock = skus.reduce((n, s) => n + s.stock, 0);

  // Ảnh: ảnh sản phẩm + ảnh riêng của biến thể (không trùng)
  const gallery = useMemo(
    () => uniq([...product.images, ...skus.map((s) => s.image_url).filter((x): x is string => !!x)]),
    [product.images, skus],
  );
  const [active, setActive] = useState(0);
  const colorImage = color ? skus.find((s) => s.color === color && s.image_url)?.image_url : undefined;
  const pickColor = (c: string) => {
    const next = c === color ? null : c;
    setColor(next);
    setQty(1);
    const img = next ? skus.find((s) => s.color === next && s.image_url)?.image_url : undefined;
    if (img) setActive(gallery.indexOf(img));
  };
  const shown = gallery[active] ?? colorImage ?? null;

  const router = useRouter();
  const pathname = usePathname();
  const { status, user } = useAuth();
  const add = useAddToCart();

  const submit = async (buyNow: boolean) => {
    if (status !== "authenticated" || !user) {
      toast.info("Vui lòng đăng nhập để mua hàng");
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (user.role === "ADMIN") {
      toast.error("Tài khoản quản trị không dùng giỏ hàng");
      return;
    }
    if (!selected) {
      toast.error(!color && colors.length > 1 ? "Vui lòng chọn màu sắc" : "Vui lòng chọn kích cỡ");
      return;
    }
    try {
      await add.mutateAsync({ id_sku: selected.id_sku, quantity: qty });
      if (buyNow) router.push("/cart");
      else
        toast.success("Đã thêm vào giỏ hàng", {
          action: { label: "Xem giỏ", onClick: () => router.push("/cart") },
        });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : errorMessage(err));
    }
  };

  const rating = Number(product.rating_avg);

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
      {/* Bộ ảnh */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        {gallery.length > 1 && (
          <div className="flex gap-2 overflow-x-auto sm:max-h-[640px] sm:flex-col sm:overflow-y-auto">
            {gallery.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Ảnh ${i + 1}`}
                className={cn(
                  "relative aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-lg bg-surface-low ring-offset-2 transition",
                  i === active ? "ring-2 ring-primary" : "opacity-70 hover:opacity-100",
                )}
              >
                <Image src={src} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
        <div className="relative aspect-[3/4] flex-1 overflow-hidden rounded-xl bg-surface-low">
          {shown ? (
            <Image src={shown} alt={product.product_name} fill priority sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
          ) : (
            <ImageOff className="absolute inset-0 m-auto size-10 text-muted-foreground" />
          )}
        </div>
      </div>

      {/* Khung mua hàng */}
      <div className="space-y-6">
        <div className="space-y-3">
          <h1 className="text-2xl leading-tight font-medium tracking-tight sm:text-3xl">{product.product_name}</h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {product.rating_count > 0 ? (
              <a href="#danh-gia" className="flex items-center gap-1.5 hover:text-primary">
                <span className="font-semibold text-foreground">{formatRating(rating)}</span>
                <RatingStars value={rating} />
                <span>({product.rating_count} đánh giá)</span>
              </a>
            ) : (
              <span>Chưa có đánh giá</span>
            )}
            <span aria-hidden>·</span>
            <span>Đã bán {formatCount(product.sold_count)}</span>
          </div>
        </div>

        <div className="rounded-xl bg-surface-low p-4">
          <p className="text-3xl font-semibold text-primary">
            {selected ? formatVnd(selected.price) : formatPriceRange(product.min_price, product.max_price)}
          </p>
        </div>

        {colors.length > 0 && (
          <OptionGroup
            label="Màu sắc"
            value={color}
            options={colors}
            isAvailable={(c) => skus.some((s) => s.color === c && s.stock > 0 && (!size || s.size === size))}
            onPick={pickColor}
          />
        )}
        {sizes.length > 0 && (
          <OptionGroup
            label="Kích cỡ"
            value={size}
            options={sizes}
            isAvailable={(z) => skus.some((s) => s.size === z && s.stock > 0 && (!color || s.color === color))}
            onPick={(z) => {
              setSize(z === size ? null : z);
              setQty(1);
            }}
          />
        )}

        <div className="flex flex-wrap items-center gap-4">
          <span className="w-20 text-sm text-muted-foreground">Số lượng</span>
          <div className="flex items-center rounded-lg border">
            <button
              type="button"
              className="flex size-9 items-center justify-center hover:bg-muted disabled:opacity-40"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              aria-label="Giảm số lượng"
            >
              <Minus className="size-4" />
            </button>
            <input
              value={qty}
              inputMode="numeric"
              aria-label="Số lượng"
              onChange={(e) => {
                const n = Number(e.target.value.replace(/\D/g, "")) || 1;
                setQty(Math.min(Math.max(1, n), Math.max(1, maxQty)));
              }}
              className="h-9 w-12 border-x bg-transparent text-center text-sm outline-none"
            />
            <button
              type="button"
              className="flex size-9 items-center justify-center hover:bg-muted disabled:opacity-40"
              onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
              disabled={qty >= maxQty}
              aria-label="Tăng số lượng"
            >
              <Plus className="size-4" />
            </button>
          </div>
          <span className="text-sm text-muted-foreground">
            {selected
              ? selected.stock > 0
                ? `Còn ${selected.stock} sản phẩm`
                : "Phân loại này đã hết hàng"
              : totalStock > 0
                ? `Còn ${totalStock} sản phẩm`
                : "Sản phẩm đã hết hàng"}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Button
            variant="outline"
            className="h-12 border-primary text-primary hover:bg-brand-soft hover:text-primary"
            disabled={add.isPending || totalStock === 0 || selected?.stock === 0}
            onClick={() => submit(false)}
          >
            <ShoppingBag className="size-4" /> Thêm vào giỏ
          </Button>
          <Button
            className="h-12"
            disabled={add.isPending || totalStock === 0 || selected?.stock === 0}
            onClick={() => submit(true)}
          >
            <Zap className="size-4" /> Mua ngay
          </Button>
        </div>
      </div>
    </div>
  );
}

function OptionGroup({
  label,
  value,
  options,
  isAvailable,
  onPick,
}: {
  label: string;
  value: string | null;
  options: string[];
  isAvailable: (o: string) => boolean;
  onPick: (o: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-start gap-4">
      <span className="w-20 pt-2 text-sm text-muted-foreground">{label}</span>
      <div className="flex flex-1 flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map((o) => {
          const ok = isAvailable(o);
          const on = value === o;
          return (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={!ok && !on}
              onClick={() => onPick(o)}
              className={cn(
                "min-w-12 rounded-lg border px-3.5 py-2 text-sm transition-colors",
                on ? "border-primary bg-brand-soft font-semibold text-primary" : "hover:border-primary/60",
                !ok && !on && "cursor-not-allowed border-dashed text-muted-foreground/60 line-through",
              )}
            >
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}
