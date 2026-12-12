"use client";

// Danh mục sàn: cây tối đa 3 cấp, sửa tên và tỷ lệ hoa hồng, thêm danh mục con, xóa.
// Sản phẩm chỉ gắn vào danh mục cấp cuối, nên danh mục đang có sản phẩm thì không thêm con được.
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { PageHeader } from "@/components/dashboard/page-header";
import { FormField } from "@/components/form/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { createCategory, deleteCategory, updateCategory } from "@/lib/api/admin";
import { api, errorMessage } from "@/lib/api/client";
import { AK } from "@/lib/admin-queries";

const MAX_LEVEL = 3;

/** Cây danh mục của API công khai GET /categories, kèm tỷ lệ hoa hồng cho admin */
export type AdminCategoryNode = {
  id_category: number;
  category_name: string;
  level: number;
  id_categories_parent: number | null;
  commission_rate: string | number;
  children: AdminCategoryNode[];
};

type FormState = { parent?: AdminCategoryNode; node?: AdminCategoryNode };

export function AdminCategories() {
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: AK.categories,
    queryFn: () => api<AdminCategoryNode[]>("/categories", { anonymous: true }),
  });
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [form, setForm] = useState<FormState | null>(null);
  const [deleting, setDeleting] = useState<AdminCategoryNode | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: AK.categories });

  const rows = (nodes: AdminCategoryNode[], depth = 0): React.ReactNode =>
    nodes.map((c) => {
      const hasChildren = c.children.length > 0;
      const expanded = open[c.id_category] ?? depth === 0;
      return (
        <li key={c.id_category}>
          <div
            className="flex flex-wrap items-center gap-2 border-b border-border/60 px-3 py-2.5 hover:bg-muted/40"
            style={{ paddingLeft: `${depth * 24 + 12}px` }}
          >
            <button
              type="button"
              onClick={() => setOpen({ ...open, [c.id_category]: !expanded })}
              className={hasChildren ? "text-muted-foreground" : "invisible"}
              aria-label={expanded ? `Thu gọn ${c.category_name}` : `Mở rộng ${c.category_name}`}
            >
              {expanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
            </button>

            <span className="min-w-0 flex-1 font-medium">{c.category_name}</span>

            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs tabular-nums">
              Hoa hồng {Number(c.commission_rate)}%
            </span>
            <span className="text-xs text-muted-foreground">Cấp {c.level}</span>

            <div className="flex gap-1">
              {c.level < MAX_LEVEL && (
                <Button size="icon" variant="ghost" title="Thêm danh mục con" aria-label={`Thêm danh mục con cho ${c.category_name}`} onClick={() => setForm({ parent: c })}>
                  <Plus className="size-4" />
                </Button>
              )}
              <Button size="icon" variant="ghost" title="Sửa" aria-label={`Sửa ${c.category_name}`} onClick={() => setForm({ node: c })}>
                <Pencil className="size-4" />
              </Button>
              <Button size="icon" variant="ghost" title="Xóa" aria-label={`Xóa ${c.category_name}`} onClick={() => setDeleting(c)}>
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
          {hasChildren && expanded && <ul>{rows(c.children, depth + 1)}</ul>}
        </li>
      );
    });

  return (
    <>
      <PageHeader
        eyebrow="Vận hành"
        title="Danh mục sàn"
        description="Tối đa 3 cấp. Người bán chọn danh mục cấp cuối khi đăng sản phẩm; tỷ lệ hoa hồng của danh mục đó được dùng để tính tiền sàn thu."
        actions={
          <Button onClick={() => setForm({})}>
            <Plus className="size-4" /> Thêm danh mục gốc
          </Button>
        }
      />

      <div className="rounded-xl bg-card shadow-sm">
        {isPending ? (
          <div className="m-4 h-56 animate-pulse rounded-lg bg-muted" />
        ) : isError ? (
          <div className="p-10 text-center">
            <Button onClick={() => refetch()}>Thử lại</Button>
          </div>
        ) : data.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted-foreground">Chưa có danh mục nào.</p>
        ) : (
          <ul>{rows(data)}</ul>
        )}
      </div>

      {form && <CategoryFormDialog state={form} onClose={() => setForm(null)} onSaved={refresh} />}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Xóa danh mục ${deleting?.category_name ?? ""}?`}
        description="Chỉ xóa được danh mục không có danh mục con và chưa từng có sản phẩm nào."
        confirmLabel="Xóa"
        destructive
        onConfirm={async () => {
          try {
            await deleteCategory(deleting!.id_category);
            toast.success("Đã xóa danh mục");
            refresh();
          } catch (err) {
            toast.error(errorMessage(err));
            throw err;
          }
        }}
      />
    </>
  );
}

function CategoryFormDialog({ state, onClose, onSaved }: { state: FormState; onClose: () => void; onSaved: () => void }) {
  const { node, parent } = state;
  const [name, setName] = useState(node?.category_name ?? "");
  const [rate, setRate] = useState(node ? String(Number(node.commission_rate)) : "0");
  const [errors, setErrors] = useState<{ name?: string; rate?: string }>({});
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const e: typeof errors = {};
    if (name.trim().length < 1) e.name = "Nhập tên danh mục";
    const r = Number(rate);
    if (!(r >= 0 && r <= 100)) e.rate = "Hoa hồng từ 0 đến 100";
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSaving(true);
    try {
      if (node) await updateCategory(node.id_category, { category_name: name.trim(), commission_rate: r });
      else
        await createCategory({
          category_name: name.trim(),
          commission_rate: r,
          ...(parent ? { id_categories_parent: parent.id_category } : {}),
        });
      toast.success(node ? "Đã lưu danh mục" : "Đã thêm danh mục");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
      setSaving(false);
    }
  };

  const title = node ? `Sửa ${node.category_name}` : parent ? `Thêm danh mục con của ${parent.category_name}` : "Thêm danh mục gốc";

  return (
    <Dialog open onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4">
          <FormField id="c-name" label="Tên danh mục" required error={errors.name}>
            <Input id="c-name" className="h-10 bg-surface-low" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField id="c-rate" label="Hoa hồng (%)" error={errors.rate} hint="Sàn thu trên tiền hàng trước giảm giá">
            <Input id="c-rate" type="number" step="0.1" className="h-10 bg-surface-low" value={rate} onChange={(e) => setRate(e.target.value)} />
          </FormField>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />} {node ? "Lưu" : "Thêm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
