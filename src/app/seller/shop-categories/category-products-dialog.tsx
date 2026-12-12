"use client";

// Gắn / gỡ sản phẩm của một danh mục shop
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { ItemThumb } from "@/components/order/item-thumb";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { errorMessage } from "@/lib/api/client";
import {
  addShopCategoryProducts,
  listSellerProducts,
  listShopCategoryProducts,
  removeShopCategoryProducts,
  type ShopCategoryRow,
} from "@/lib/api/seller";
import { formatPriceRange } from "@/lib/format";
import { cn } from "@/lib/utils";

export function CategoryProductsDialog({
  category,
  onClose,
  onChanged,
}: {
  category: ShopCategoryRow;
  onClose: () => void;
  onChanged: () => void;
}) {
  const qc = useQueryClient();
  const key = ["seller", "shop-categories", category.id_shop_category, "products"];
  const inCat = useQuery({ queryKey: key, queryFn: () => listShopCategoryProducts(category.id_shop_category) });
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const all = useQuery({
    queryKey: ["seller", "products", "picker", search],
    queryFn: () => listSellerProducts({ q: search || undefined, limit: 50 }),
  });
  const [busy, setBusy] = useState<number | null>(null);
  const inIds = new Set(inCat.data?.map((p) => p.id_product));

  const toggle = async (id: number, on: boolean) => {
    setBusy(id);
    try {
      if (on) await addShopCategoryProducts(category.id_shop_category, [id]);
      else await removeShopCategoryProducts(category.id_shop_category, [id]);
      await qc.invalidateQueries({ queryKey: key });
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Sản phẩm trong “{category.name}”</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Đang có <b className="text-foreground">{inCat.data?.length ?? "…"}</b> sản phẩm. Tích để thêm, bỏ tích để gỡ khỏi danh mục.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(q.trim());
          }}
          className="flex items-center gap-2 rounded-lg bg-surface-low px-3"
        >
          <Search className="size-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm sản phẩm của shop"
            aria-label="Tìm sản phẩm"
            className="h-10 flex-1 bg-transparent text-sm outline-none"
          />
        </form>
        <ul className="max-h-[50vh] divide-y divide-border/60 overflow-y-auto">
          {all.isPending || inCat.isPending ? (
            <li className="p-6 text-center">
              <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />
            </li>
          ) : all.data?.data.length === 0 ? (
            <li className="p-6 text-center text-sm text-muted-foreground">Không có sản phẩm phù hợp.</li>
          ) : (
            all.data?.data.map((p) => {
              const on = inIds.has(p.id_product);
              return (
                <li key={p.id_product}>
                  <label className={cn("flex cursor-pointer items-center gap-3 px-2 py-2 hover:bg-muted/50", busy === p.id_product && "opacity-60")}>
                    <Checkbox
                      checked={on}
                      disabled={busy !== null}
                      onCheckedChange={(v) => toggle(p.id_product, !!v)}
                      aria-label={`${on ? "Gỡ" : "Thêm"} ${p.product_name}`}
                    />
                    <ItemThumb src={p.images[0] ?? null} alt={p.product_name} className="size-10" />
                    <span className="min-w-0 flex-1 truncate text-sm">{p.product_name}</span>
                    <span className="text-xs text-muted-foreground">{formatPriceRange(p.min_price, p.max_price)}</span>
                  </label>
                </li>
              );
            })
          )}
        </ul>
        <div className="flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Xong
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
