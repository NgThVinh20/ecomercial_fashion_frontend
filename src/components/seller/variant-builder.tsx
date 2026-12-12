"use client";

// Tạo biến thể khi thêm sản phẩm (theo Stitch "Phân loại hàng & Quản lý SKU"):
// nhập danh sách màu và size → bảng mọi tổ hợp, điền nhanh giá / tồn kho cho tất cả, sửa từng dòng.
import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { NewSku } from "@/lib/api/seller";

export type VariantRow = { color: string; size: string; sku_code: string; price: string; stock: string };

const MAX_SKUS = 100;

export function validateVariants(rows: VariantRow[]) {
  if (rows.length === 0) return "Thêm ít nhất một màu và một size";
  if (rows.length > MAX_SKUS) return `Tối đa ${MAX_SKUS} biến thể`;
  for (const r of rows) {
    const label = `${r.color} / ${r.size}`;
    if (!r.sku_code.trim()) return `${label}: thiếu mã SKU`;
    const price = Number(r.price);
    if (!Number.isInteger(price) || price <= 0) return `${label}: giá phải là số nguyên dương`;
    const stock = Number(r.stock);
    if (r.stock === "" || !Number.isInteger(stock) || stock < 0) return `${label}: tồn kho phải là số nguyên ≥ 0`;
  }
  const codes = rows.map((r) => r.sku_code.trim());
  if (new Set(codes).size !== codes.length) return "Mã SKU bị trùng giữa các biến thể";
  return null;
}

export const toNewSkus = (rows: VariantRow[]): NewSku[] =>
  rows.map((r) => ({ sku_code: r.sku_code.trim(), size: r.size, color: r.color, price: Number(r.price), stock: Number(r.stock) }));

/** Mã SKU gợi ý: CHỮ-ĐẦU-TÊN-MÀU-SIZE, chỉ chữ và số không dấu */
function suggestCode(prefix: string, color: string, size: string) {
  const clean = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/gi, "d")
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "");
  return [clean(prefix).slice(0, 8) || "SP", clean(color).slice(0, 6), clean(size)].filter(Boolean).join("-").slice(0, 50);
}

function ChipInput({
  label,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
}) {
  const [text, setText] = useState("");
  const add = () => {
    const parts = text
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const next = [...values];
    for (const p of parts) if (!next.some((v) => v.toLowerCase() === p.toLowerCase()) && p.length <= 50) next.push(p);
    onChange(next);
    setText("");
  };
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold">{label}</p>
      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-surface-low p-2">
        {values.map((v) => (
          <span key={v} className="flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground">
            {v}
            <button type="button" onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`Bỏ ${v}`}>
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          placeholder={placeholder}
          aria-label={label}
          className="h-8 min-w-40 flex-1 bg-transparent px-1 text-sm outline-none"
        />
      </div>
    </div>
  );
}

export function VariantBuilder({
  productName,
  rows,
  onChange,
}: {
  productName: string;
  rows: VariantRow[];
  onChange: (rows: VariantRow[]) => void;
}) {
  const [colors, setColors] = useState<string[]>(() => [...new Set(rows.map((r) => r.color))]);
  const [sizes, setSizes] = useState<string[]>(() => [...new Set(rows.map((r) => r.size))]);
  const [bulk, setBulk] = useState({ price: "", stock: "" });

  // Dựng lại bảng khi đổi màu / size, giữ số đã nhập của tổ hợp cũ
  const rebuild = (cs: string[], ss: string[]) => {
    const next: VariantRow[] = [];
    for (const color of cs)
      for (const size of ss) {
        const old = rows.find((r) => r.color === color && r.size === size);
        next.push(old ?? { color, size, sku_code: suggestCode(productName, color, size), price: bulk.price, stock: bulk.stock });
      }
    onChange(next);
  };

  const setRow = (i: number, patch: Partial<VariantRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <ChipInput
          label="Màu sắc"
          values={colors}
          placeholder="Nhập màu rồi Enter, vd Be, Đen"
          onChange={(v) => {
            setColors(v);
            rebuild(v, sizes);
          }}
        />
        <ChipInput
          label="Kích cỡ"
          values={sizes}
          placeholder="Nhập size rồi Enter, vd S, M, L"
          onChange={(v) => {
            setSizes(v);
            rebuild(colors, v);
          }}
        />
      </div>

      {rows.length > 0 && (
        <>
          <div className="flex flex-wrap items-end gap-2 rounded-lg bg-brand-soft p-3">
            <p className="w-full text-xs font-semibold text-primary">Điền nhanh cho tất cả {rows.length} biến thể</p>
            <Input
              type="number"
              min={1}
              placeholder="Giá bán (₫)"
              value={bulk.price}
              onChange={(e) => setBulk({ ...bulk, price: e.target.value })}
              className="h-9 w-40 bg-background"
              aria-label="Giá bán cho tất cả"
            />
            <Input
              type="number"
              min={0}
              placeholder="Tồn kho"
              value={bulk.stock}
              onChange={(e) => setBulk({ ...bulk, stock: e.target.value })}
              className="h-9 w-32 bg-background"
              aria-label="Tồn kho cho tất cả"
            />
            <Button
              type="button"
              size="sm"
              className="h-9"
              onClick={() =>
                onChange(rows.map((r) => ({ ...r, price: bulk.price || r.price, stock: bulk.stock || r.stock })))
              }
            >
              Áp dụng cho tất cả
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-2 font-semibold">Màu</th>
                  <th className="py-2 pr-2 font-semibold">Size</th>
                  <th className="py-2 pr-2 font-semibold">Mã SKU</th>
                  <th className="py-2 pr-2 font-semibold">Giá bán (₫)</th>
                  <th className="py-2 font-semibold">Tồn kho</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.color}|${r.size}`} className="border-t border-border/60">
                    <td className="py-2 pr-2">{r.color}</td>
                    <td className="py-2 pr-2">{r.size}</td>
                    <td className="py-2 pr-2">
                      <Input value={r.sku_code} maxLength={50} onChange={(e) => setRow(i, { sku_code: e.target.value })} className="h-9" aria-label={`Mã SKU ${r.color} ${r.size}`} />
                    </td>
                    <td className="py-2 pr-2">
                      <Input type="number" min={1} value={r.price} onChange={(e) => setRow(i, { price: e.target.value })} className="h-9 w-32" aria-label={`Giá ${r.color} ${r.size}`} />
                    </td>
                    <td className="py-2">
                      <Input type="number" min={0} value={r.stock} onChange={(e) => setRow(i, { stock: e.target.value })} className="h-9 w-24" aria-label={`Tồn kho ${r.color} ${r.size}`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
