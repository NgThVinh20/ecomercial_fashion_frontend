"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, ShoppingBag, Store, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ItemThumb } from "@/components/order/item-thumb";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useCart } from "@/hooks/use-cart";
import {
  CART_KEY,
  removeCartItem,
  UNAVAILABLE_LABEL,
  updateCartItem,
  type Cart,
  type CartItem,
} from "@/lib/api/cart";
import { errorMessage } from "@/lib/api/client";
import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { VariantDialog } from "./variant-dialog";

const MAX_QTY = 99;

export function CartView() {
  const { data: cart, isPending, isError, refetch } = useCart();
  const params = useSearchParams();
  // "Mua ngay" chuyển sang /cart?select=<id món> → chỉ chọn sẵn món đó
  const preselect = params.get("select");

  // null = chưa đụng tới → mặc định chọn tất cả món mua được (hoặc món "Mua ngay")
  const [picked, setPicked] = useState<Set<number> | null>(null);

  const availableIds = useMemo(
    () => cart?.shops.flatMap((g) => g.items.filter((i) => i.available).map((i) => i.id_cart_item)) ?? [],
    [cart],
  );
  const selected = useMemo(() => {
    const base =
      picked ??
      new Set(preselect && availableIds.includes(Number(preselect)) ? [Number(preselect)] : availableIds);
    // Món vừa bị xóa / hết hàng thì tự bỏ chọn
    return new Set([...base].filter((id) => availableIds.includes(id)));
  }, [picked, preselect, availableIds]);

  const toggle = (ids: number[], on: boolean) => {
    const next = new Set(selected);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    setPicked(next);
  };

  const items = cart?.shops.flatMap((g) => g.items) ?? [];
  const chosen = items.filter((i) => selected.has(i.id_cart_item));
  const total = chosen.reduce((s, i) => s + Number(i.line_total), 0);
  const quantity = chosen.reduce((s, i) => s + i.quantity, 0);
  const router = useRouter();

  if (isPending) return <CartSkeleton />;
  if (isError)
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="mb-4 text-muted-foreground">Không tải được giỏ hàng.</p>
        <Button onClick={() => refetch()}>Thử lại</Button>
      </div>
    );
  if (!cart || cart.shops.length === 0) return <EmptyCart />;

  const allOn = availableIds.length > 0 && availableIds.every((id) => selected.has(id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-12">
      <h1 className="mb-6 text-2xl font-medium tracking-tight sm:text-3xl">Giỏ hàng</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <label className="flex items-center gap-3 rounded-xl bg-card px-4 py-3 text-sm shadow-sm">
            <Checkbox checked={allOn} onCheckedChange={(v) => toggle(availableIds, !!v)} disabled={availableIds.length === 0} />
            Chọn tất cả ({availableIds.length})
          </label>

          {cart.shops.map((group) => {
            const ids = group.items.filter((i) => i.available).map((i) => i.id_cart_item);
            const shopOn = ids.length > 0 && ids.every((id) => selected.has(id));
            return (
              <section key={group.shop.id_shop} className="overflow-hidden rounded-xl bg-card shadow-sm">
                <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
                  <Checkbox
                    checked={shopOn}
                    onCheckedChange={(v) => toggle(ids, !!v)}
                    disabled={ids.length === 0}
                    aria-label={`Chọn tất cả sản phẩm của ${group.shop.shop_name}`}
                  />
                  <Store className="size-4 text-primary" />
                  <Link href={`/shops/${group.shop.slug}`} className="text-sm font-semibold hover:text-primary">
                    {group.shop.shop_name}
                  </Link>
                </div>
                <ul className="divide-y divide-border/60">
                  {group.items.map((item) => (
                    <CartRow
                      key={item.id_cart_item}
                      item={item}
                      checked={selected.has(item.id_cart_item)}
                      onCheck={(on) => toggle([item.id_cart_item], on)}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <aside className="h-fit space-y-4 rounded-xl bg-card p-5 shadow-sm lg:sticky lg:top-32">
          <h2 className="text-lg font-medium">Tóm tắt</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Đã chọn</dt>
              <dd>{quantity} sản phẩm</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Tạm tính</dt>
              <dd className="text-lg font-semibold text-primary">{formatVnd(total)}</dd>
            </div>
          </dl>
          <p className="text-xs text-muted-foreground">
            Phí vận chuyển và voucher được tính ở bước thanh toán. Mỗi shop giao thành một kiện riêng.
          </p>
          <Button
            className="h-11 w-full"
            disabled={chosen.length === 0}
            onClick={() => router.push(`/checkout?items=${chosen.map((i) => i.id_cart_item).join(",")}`)}
          >
            Mua hàng ({chosen.length})
          </Button>
        </aside>
      </div>
    </div>
  );
}

function CartRow({ item, checked, onCheck }: { item: CartItem; checked: boolean; onCheck: (on: boolean) => void }) {
  const qc = useQueryClient();
  const [qtyText, setQtyText] = useState<string | null>(null);
  const update = useMutation({
    mutationFn: (body: { quantity?: number; id_sku?: number }) => updateCartItem(item.id_cart_item, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: CART_KEY }),
    onError: (err) => toast.error(errorMessage(err)),
    onSettled: () => setQtyText(null),
  });
  const remove = useMutation({
    mutationFn: () => removeCartItem(item.id_cart_item),
    onSuccess: () => {
      // Bỏ món khỏi giỏ ngay trên giao diện rồi tải lại
      qc.setQueryData<Cart>(CART_KEY, (old) =>
        old
          ? {
              ...old,
              shops: old.shops
                .map((g) => ({ ...g, items: g.items.filter((i) => i.id_cart_item !== item.id_cart_item) }))
                .filter((g) => g.items.length > 0),
            }
          : old,
      );
      qc.invalidateQueries({ queryKey: CART_KEY });
      toast.success("Đã xóa khỏi giỏ hàng");
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const busy = update.isPending || remove.isPending;
  const max = Math.min(MAX_QTY, Math.max(item.sku.stock, 1));
  const setQty = (q: number) => {
    const n = Math.min(Math.max(1, q), MAX_QTY);
    if (n !== item.quantity) update.mutate({ quantity: n });
    else setQtyText(null);
  };
  const outOfStock = item.unavailable_reason === "INSUFFICIENT_STOCK";

  return (
    <li className={cn("flex gap-3 p-4", !item.available && !outOfStock && "opacity-60")}>
      <Checkbox
        className="mt-8"
        checked={checked}
        onCheckedChange={(v) => onCheck(!!v)}
        disabled={!item.available}
        aria-label={`Chọn ${item.product.product_name}`}
      />
      <Link href={`/products/${item.product.id_product}`}>
        <ItemThumb src={item.sku.image_url ?? item.product.image} alt={item.product.product_name} />
      </Link>
      <div className="min-w-0 flex-1 space-y-1.5">
        <Link href={`/products/${item.product.id_product}`} className="line-clamp-2 text-sm font-medium hover:text-primary">
          {item.product.product_name}
        </Link>
        <VariantDialog item={item} disabled={busy} onPick={(id_sku) => update.mutate({ id_sku })} />
        {item.unavailable_reason && (
          <p className="text-xs font-medium text-destructive">
            {UNAVAILABLE_LABEL[item.unavailable_reason]}
            {outOfStock && ` (còn ${item.sku.stock})`}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center rounded-lg border">
            <button
              type="button"
              className="flex size-8 items-center justify-center hover:bg-muted disabled:opacity-40"
              onClick={() => setQty(item.quantity - 1)}
              disabled={busy || item.quantity <= 1}
              aria-label="Giảm số lượng"
            >
              <Minus className="size-3.5" />
            </button>
            <input
              value={qtyText ?? String(item.quantity)}
              inputMode="numeric"
              aria-label="Số lượng"
              disabled={busy}
              onChange={(e) => setQtyText(e.target.value.replace(/\D/g, ""))}
              onBlur={() => qtyText !== null && setQty(Number(qtyText) || 1)}
              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
              className="h-8 w-10 border-x bg-transparent text-center text-sm outline-none"
            />
            <button
              type="button"
              className="flex size-8 items-center justify-center hover:bg-muted disabled:opacity-40"
              onClick={() => setQty(item.quantity + 1)}
              disabled={busy || item.quantity >= max}
              aria-label="Tăng số lượng"
            >
              <Plus className="size-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="font-semibold text-primary">{formatVnd(item.line_total)}</p>
              {item.quantity > 1 && <p className="text-xs text-muted-foreground">{formatVnd(item.sku.price)} / cái</p>}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => remove.mutate()}
              disabled={busy}
              aria-label={`Xóa ${item.product.product_name} khỏi giỏ`}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </li>
  );
}

function EmptyCart() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-20 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-primary">
        <ShoppingBag className="size-7" />
      </span>
      <h1 className="text-xl font-medium">Giỏ hàng đang trống</h1>
      <p className="text-sm text-muted-foreground">Khám phá sản phẩm từ các shop và thêm vào giỏ nhé.</p>
      <Button nativeButton={false} render={<Link href="/products" />}>
        Xem sản phẩm
      </Button>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 lg:px-12" aria-busy="true">
      <div className="h-9 w-40 animate-pulse rounded bg-muted" />
      <div className="h-40 animate-pulse rounded-xl bg-muted" />
      <div className="h-40 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}
