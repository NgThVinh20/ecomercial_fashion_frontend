"use client";

// Cấu hình phương thức vận chuyển: phí cơ bản theo cân nặng, phí vượt mức, phụ phí loại hàng, giới hạn, thời gian giao.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { PageHeader } from "@/components/dashboard/page-header";
import { Section } from "@/components/dashboard/section";
import { FormField } from "@/components/form/form-field";
import { FILLED_INPUT } from "@/components/form/inputs";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { AK } from "@/lib/admin-queries";
import { errorMessage } from "@/lib/api/client";
import {
  createShippingMethod, deleteShippingMethod, formatEta, formatWeight, listAdminShippingMethods, updateShippingMethod,
  type ShippingMethod, type ShippingMethodInput,
} from "@/lib/api/shipping";
import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

const KEY = [...AK.orders, "shipping-methods"] as const;

export function ShippingManager() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: KEY, queryFn: listAdminShippingMethods });
  const [editing, setEditing] = useState<ShippingMethod | "new" | null>(null);
  const [removing, setRemoving] = useState<ShippingMethod | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });

  const toggle = useMutation({
    mutationFn: (m: ShippingMethod) => updateShippingMethod(m.id_shipping_method, { is_active: !m.is_active }),
    onSuccess: refresh,
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Vận hành"
        title="Phương thức vận chuyển"
        description="Phí tính cho từng kiện (mỗi shop một kiện) theo cân nặng tính phí, kích thước và loại hàng của sản phẩm. Người mua chọn phương thức khi thanh toán."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus className="size-4" /> Thêm phương thức
          </Button>
        }
      />

      {q.isPending && <div className="h-48 animate-pulse rounded-xl bg-muted" />}
      {q.isError && (
        <div className="py-16 text-center">
          <p className="mb-4 text-muted-foreground">{errorMessage(q.error)}</p>
          <Button onClick={() => q.refetch()}>Thử lại</Button>
        </div>
      )}
      {q.data && (
        <div className="space-y-6">
          {q.data.length === 0 && (
            <p className="rounded-xl bg-card p-6 text-sm text-muted-foreground shadow-sm">
              Chưa có phương thức nào, hệ thống đang dùng phí cố định cho mọi đơn. Thêm phương thức để tính phí theo cân nặng.
            </p>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            {q.data.map((m) => (
              <section key={m.id_shipping_method} className={cn("space-y-3 rounded-xl bg-card p-5 shadow-sm", !m.is_active && "opacity-70")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="flex flex-wrap items-center gap-2 text-lg font-medium">
                      <Truck className="size-5 text-primary" /> {m.name}
                      <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground">{m.code}</span>
                      {m.is_default && <span className="rounded bg-brand-soft px-1.5 py-0.5 text-xs font-medium text-primary">Mặc định</span>}
                      {!m.is_active && <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-normal">Đang tắt</span>}
                    </h2>
                    {m.description && <p className="text-xs text-muted-foreground">{m.description}</p>}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setEditing(m)} aria-label={`Sửa ${m.name}`}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setRemoving(m)} aria-label={`Xóa ${m.name}`}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
                  <Item label="Phí cơ bản" value={`${formatVnd(m.base_fee)} (đến ${formatWeight(m.base_weight_g)})`} />
                  <Item label="Mỗi 500g vượt" value={formatVnd(m.extra_fee_per_500g)} />
                  <Item label="Phụ phí dễ vỡ" value={formatVnd(m.fragile_surcharge)} />
                  <Item label="Phụ phí cồng kềnh" value={formatVnd(m.bulky_surcharge)} />
                  <Item label="Tối đa mỗi kiện" value={formatWeight(m.max_weight_g)} />
                  <Item label="Thời gian giao" value={formatEta(m.est_days_min, m.est_days_max)} />
                  <Item label="Đã dùng" value={`${m.used_count ?? 0} đơn`} />
                </dl>
                <label className="flex cursor-pointer items-center gap-2 border-t border-border/60 pt-3 text-sm">
                  <input type="checkbox" className="accent-[var(--primary)]" checked={m.is_active} disabled={toggle.isPending} onChange={() => toggle.mutate(m)} />
                  Cho phép người mua chọn
                </label>
              </section>
            ))}
          </div>
          <Calculator methods={q.data.filter((m) => m.is_active)} />
        </div>
      )}

      {editing && (
        <MethodDialog
          method={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            refresh();
          }}
        />
      )}
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={`Xóa phương thức "${removing?.name}"?`}
        description="Chỉ xóa được khi chưa có đơn nào dùng. Đã có đơn thì hãy tắt phương thức."
        confirmLabel="Xóa"
        destructive
        onConfirm={async () => {
          try {
            await deleteShippingMethod(removing!.id_shipping_method);
            toast.success("Đã xóa phương thức");
            refresh();
          } catch (err) {
            toast.error(errorMessage(err));
          }
          setRemoving(null);
        }}
      />
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

/** Máy tính phí thử: cùng công thức với backend (src/lib/shipping-fee.ts) */
function Calculator({ methods }: { methods: ShippingMethod[] }) {
  const [w, setW] = useState("1200");
  const [type, setType] = useState<"NORMAL" | "FRAGILE" | "BULKY">("NORMAL");
  const grams = Number(w);
  const valid = Number.isFinite(grams) && grams > 0;
  const fee = (m: ShippingMethod) => {
    if (!valid || grams > m.max_weight_g) return null;
    const steps = Math.max(0, Math.ceil((grams - m.base_weight_g) / 500));
    return (
      Number(m.base_fee) + Number(m.extra_fee_per_500g) * steps +
      (type === "FRAGILE" ? Number(m.fragile_surcharge) : type === "BULKY" ? Number(m.bulky_surcharge) : 0)
    );
  };
  if (methods.length === 0) return null;
  return (
    <Section title="Tính phí thử" description="Nhập cân nặng tính phí của một kiện để xem phí từng phương thức.">
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <FormField id="calc_w" label="Cân nặng tính phí (gram)">
          <Input id="calc_w" className={`${FILLED_INPUT} w-40`} inputMode="numeric" value={w} onChange={(e) => setW(e.target.value)} />
        </FormField>
        <FormField id="calc_t" label="Loại hàng">
          <select id="calc_t" className={`${FILLED_INPUT} w-40 border`} value={type} onChange={(e) => setType(e.target.value as typeof type)}>
            <option value="NORMAL">Hàng thường</option>
            <option value="FRAGILE">Dễ vỡ</option>
            <option value="BULKY">Cồng kềnh</option>
          </select>
        </FormField>
      </div>
      <ul className="space-y-1 text-sm">
        {methods.map((m) => {
          const f = fee(m);
          return (
            <li key={m.id_shipping_method} className="flex justify-between gap-4">
              <span>{m.name}</span>
              <span className="font-medium">{f === null ? `Vượt ${formatWeight(m.max_weight_g)}` : formatVnd(f)}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">
        Cân nặng tính phí = số lớn hơn giữa cân nặng thực và cân nặng quy đổi (dài × rộng × cao / 6000, tính theo kg).
      </p>
    </Section>
  );
}

type Form = Record<keyof Omit<ShippingMethodInput, "is_active" | "is_default" | "description">, string> & {
  description: string;
  is_active: boolean;
  is_default: boolean;
};

const toForm = (m: ShippingMethod | null): Form => ({
  code: m?.code ?? "",
  name: m?.name ?? "",
  description: m?.description ?? "",
  base_fee: String(m ? Number(m.base_fee) : 22000),
  base_weight_g: String(m?.base_weight_g ?? 1000),
  extra_fee_per_500g: String(m ? Number(m.extra_fee_per_500g) : 5000),
  fragile_surcharge: String(m ? Number(m.fragile_surcharge) : 0),
  bulky_surcharge: String(m ? Number(m.bulky_surcharge) : 0),
  max_weight_g: String(m?.max_weight_g ?? 30000),
  est_days_min: String(m?.est_days_min ?? 2),
  est_days_max: String(m?.est_days_max ?? 4),
  sort_order: String(m?.sort_order ?? 0),
  is_active: m?.is_active ?? true,
  is_default: m?.is_default ?? false,
});

function MethodDialog({ method, onClose, onSaved }: { method: ShippingMethod | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<Form>(() => toForm(method));
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const set = (patch: Partial<Form>) => setF((cur) => ({ ...cur, ...patch }));

  const save = useMutation({
    mutationFn: () => {
      const body = {
        name: f.name.trim(),
        description: f.description.trim() || null,
        base_fee: Number(f.base_fee),
        base_weight_g: Number(f.base_weight_g),
        extra_fee_per_500g: Number(f.extra_fee_per_500g),
        fragile_surcharge: Number(f.fragile_surcharge),
        bulky_surcharge: Number(f.bulky_surcharge),
        max_weight_g: Number(f.max_weight_g),
        est_days_min: Number(f.est_days_min),
        est_days_max: Number(f.est_days_max),
        sort_order: Number(f.sort_order),
        is_active: f.is_active,
        is_default: f.is_default,
      };
      return method ? updateShippingMethod(method.id_shipping_method, body) : createShippingMethod({ ...body, code: f.code.trim() });
    },
    onSuccess: () => {
      toast.success(method ? "Đã lưu phương thức" : "Đã thêm phương thức");
      onSaved();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const submit = () => {
    const e: typeof errors = {};
    const int = (s: string, min: number, max: number) => /^\d+$/.test(s.trim()) && Number(s) >= min && Number(s) <= max;
    if (!method && !/^[A-Za-z0-9_]{2,30}$/.test(f.code.trim())) e.code = "Mã gồm chữ, số, gạch dưới (2-30 ký tự)";
    if (f.name.trim().length < 2) e.name = "Tên tối thiểu 2 ký tự";
    (["base_fee", "extra_fee_per_500g", "fragile_surcharge", "bulky_surcharge"] as const).forEach((k) => {
      if (!int(f[k], 0, 10_000_000)) e[k] = "Số tiền từ 0 đến 10.000.000";
    });
    if (!int(f.base_weight_g, 100, 30000)) e.base_weight_g = "Từ 100 đến 30000 gram";
    if (!int(f.max_weight_g, 500, 100000)) e.max_weight_g = "Từ 500 đến 100000 gram";
    else if (Number(f.max_weight_g) < Number(f.base_weight_g)) e.max_weight_g = "Phải lớn hơn hoặc bằng mức phí cơ bản";
    if (!int(f.est_days_min, 0, 30)) e.est_days_min = "Từ 0 đến 30 ngày";
    if (!int(f.est_days_max, 0, 30)) e.est_days_max = "Từ 0 đến 30 ngày";
    else if (Number(f.est_days_max) < Number(f.est_days_min)) e.est_days_max = "Phải lớn hơn hoặc bằng số ngày tối thiểu";
    if (!int(f.sort_order, 0, 1000)) e.sort_order = "Từ 0 đến 1000";
    setErrors(e);
    if (Object.keys(e).length === 0) save.mutate();
  };

  const field = (k: keyof Form, label: string, hint?: string, mode: "numeric" | "text" = "numeric") => (
    <FormField id={`sm_${k}`} label={label} hint={hint} error={errors[k]}>
      <Input
        id={`sm_${k}`}
        className={FILLED_INPUT}
        inputMode={mode}
        value={String(f[k])}
        onChange={(e) => set({ [k]: e.target.value } as Partial<Form>)}
        aria-invalid={!!errors[k]}
      />
    </FormField>
  );

  return (
    <Dialog open onOpenChange={(o) => !o && !save.isPending && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{method ? `Sửa ${method.name}` : "Thêm phương thức vận chuyển"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          {method ? (
            <FormField id="sm_code" label="Mã">
              <Input id="sm_code" className={FILLED_INPUT} value={f.code} disabled />
            </FormField>
          ) : (
            field("code", "Mã", "Vd STANDARD, EXPRESS", "text")
          )}
          {field("name", "Tên hiển thị", undefined, "text")}
          <div className="sm:col-span-2">{field("description", "Mô tả ngắn", undefined, "text")}</div>
          {field("base_fee", "Phí cơ bản (đồng)")}
          {field("base_weight_g", "Cân nặng của phí cơ bản (gram)", "Phí cơ bản áp dụng đến mức này")}
          {field("extra_fee_per_500g", "Phí mỗi 500g vượt mức (đồng)", "Làm tròn lên mỗi 500g")}
          {field("max_weight_g", "Cân nặng tối đa mỗi kiện (gram)")}
          {field("fragile_surcharge", "Phụ phí hàng dễ vỡ (đồng)")}
          {field("bulky_surcharge", "Phụ phí hàng cồng kềnh (đồng)")}
          {field("est_days_min", "Giao nhanh nhất (ngày)")}
          {field("est_days_max", "Giao chậm nhất (ngày)")}
          {field("sort_order", "Thứ tự hiển thị", "Số nhỏ hiện trước")}
        </div>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" className="accent-[var(--primary)]" checked={f.is_active} onChange={(e) => set({ is_active: e.target.checked, is_default: e.target.checked ? f.is_default : false })} />
            Đang bật
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" className="accent-[var(--primary)]" checked={f.is_default} disabled={!f.is_active} onChange={(e) => set({ is_default: e.target.checked })} />
            Phương thức mặc định
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={save.isPending}>
            Hủy
          </Button>
          <Button onClick={submit} disabled={save.isPending}>
            {save.isPending && <Loader2 className="size-4 animate-spin" />}
            Lưu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
