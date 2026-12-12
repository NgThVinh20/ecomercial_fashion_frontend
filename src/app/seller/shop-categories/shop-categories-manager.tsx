"use client";

// Danh mục riêng của shop (tab trên trang shop): thêm, đổi tên, ẩn / hiện, sắp xếp, xóa, gắn sản phẩm.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Eye, EyeOff, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api/client";
import {
  createShopCategory,
  deleteShopCategory,
  listShopCategories,
  reorderShopCategories,
  updateShopCategory,
  type ShopCategoryRow,
} from "@/lib/api/seller";
import { SK } from "@/lib/seller-queries";
import { cn } from "@/lib/utils";
import { CategoryProductsDialog } from "./category-products-dialog";

const MAX = 20;

export function ShopCategoriesManager() {
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: SK.categories, queryFn: listShopCategories });
  const refresh = () => qc.invalidateQueries({ queryKey: SK.categories });
  const onError = (err: unknown) => toast.error(errorMessage(err));

  const [name, setName] = useState("");
  const create = useMutation({
    mutationFn: () => createShopCategory(name.trim()),
    onSuccess: () => {
      toast.success("Đã thêm danh mục");
      setName("");
      refresh();
    },
    onError,
  });
  const update = useMutation({
    mutationFn: (v: { id: number; body: { name?: string; is_visible?: boolean } }) => updateShopCategory(v.id, v.body),
    onSuccess: () => refresh(),
    onError,
  });
  const reorder = useMutation({
    mutationFn: reorderShopCategories,
    onSuccess: (rows) => qc.setQueryData(SK.categories, rows),
    onError,
  });

  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  const [deleting, setDeleting] = useState<ShopCategoryRow | null>(null);
  const [managing, setManaging] = useState<ShopCategoryRow | null>(null);

  const rows = data ?? [];
  const move = (i: number, d: -1 | 1) => {
    const ids = rows.map((r) => r.id_shop_category);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    reorder.mutate(ids);
  };

  return (
    <>
      <PageHeader
        eyebrow="Quản lý sản phẩm"
        title="Danh mục shop"
        description={`Mỗi danh mục là một tab trên trang shop, giúp khách lọc sản phẩm. Tối đa ${MAX} danh mục; danh mục ẩn không hiện với khách.`}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) create.mutate();
        }}
        className="mb-4 flex flex-wrap gap-2 rounded-xl bg-card p-4 shadow-sm"
      >
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          placeholder="Tên danh mục mới, vd Bộ sưu tập hè"
          aria-label="Tên danh mục mới"
          className="h-10 flex-1 bg-surface-low"
          disabled={rows.length >= MAX}
        />
        <Button type="submit" className="h-10" disabled={!name.trim() || create.isPending || rows.length >= MAX}>
          {create.isPending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Thêm danh mục
        </Button>
      </form>

      <div className="overflow-hidden rounded-xl bg-card shadow-sm">
        {isPending ? (
          <div className="m-4 h-40 animate-pulse rounded-lg bg-muted" />
        ) : isError ? (
          <div className="p-10 text-center">
            <Button onClick={() => refetch()}>Thử lại</Button>
          </div>
        ) : rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted-foreground">Chưa có danh mục nào.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {rows.map((c, i) => (
              <li key={c.id_shop_category} className={cn("flex flex-wrap items-center gap-3 px-4 py-3", !c.is_visible && "bg-muted/40")}>
                <div className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0 || reorder.isPending}
                    className="text-muted-foreground hover:text-primary disabled:opacity-30"
                    aria-label={`Đưa ${c.name} lên`}
                  >
                    <ArrowUp className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === rows.length - 1 || reorder.isPending}
                    className="text-muted-foreground hover:text-primary disabled:opacity-30"
                    aria-label={`Đưa ${c.name} xuống`}
                  >
                    <ArrowDown className="size-4" />
                  </button>
                </div>
                <div className="min-w-0 flex-1">
                  {editing?.id === c.id_shop_category ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!editing.name.trim()) return;
                        update.mutate(
                          { id: c.id_shop_category, body: { name: editing.name.trim() } },
                          { onSuccess: () => setEditing(null) },
                        );
                      }}
                      className="flex gap-2"
                    >
                      <Input
                        autoFocus
                        value={editing.name}
                        maxLength={100}
                        onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                        className="h-9"
                        aria-label="Tên danh mục"
                      />
                      <Button type="submit" size="sm" className="h-9">
                        Lưu
                      </Button>
                      <Button type="button" size="sm" variant="ghost" className="h-9" onClick={() => setEditing(null)}>
                        Hủy
                      </Button>
                    </form>
                  ) : (
                    <>
                      <p className="font-medium">
                        {c.name} {!c.is_visible && <span className="text-xs font-normal text-muted-foreground">(đang ẩn)</span>}
                      </p>
                      <p className="text-xs text-muted-foreground">{c.product_count} sản phẩm</p>
                    </>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => setManaging(c)}>
                    Sản phẩm
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setEditing({ id: c.id_shop_category, name: c.name })}
                    aria-label={`Đổi tên ${c.name}`}
                    title="Đổi tên"
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => update.mutate({ id: c.id_shop_category, body: { is_visible: !c.is_visible } })}
                    aria-label={c.is_visible ? `Ẩn ${c.name}` : `Hiện ${c.name}`}
                    title={c.is_visible ? "Ẩn khỏi trang shop" : "Hiện trên trang shop"}
                  >
                    {c.is_visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => setDeleting(c)} aria-label={`Xóa ${c.name}`} title="Xóa">
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Xóa danh mục “${deleting?.name ?? ""}”?`}
        description="Sản phẩm trong danh mục không bị xóa, chỉ bỏ khỏi danh mục này."
        confirmLabel="Xóa danh mục"
        destructive
        onConfirm={async () => {
          try {
            await deleteShopCategory(deleting!.id_shop_category);
            toast.success("Đã xóa danh mục");
            refresh();
          } catch (err) {
            onError(err);
            throw err;
          }
        }}
      />
      {managing && <CategoryProductsDialog category={managing} onClose={() => setManaging(null)} onChanged={refresh} />}
    </>
  );
}
