"use client";

// Nhập mã voucher hoặc chọn nhanh từ các voucher đang diễn ra (sàn: GET /vouchers, shop: GET /shops/:slug/vouchers).
// Gọi kèm token để backend bỏ các mã tài khoản này đã dùng (mỗi người mỗi mã 1 lần), tránh gợi ý mã bấm vào sẽ báo lỗi.
// Backend kiểm tra đủ điều kiện ở bước xem trước; lỗi thì báo và không áp.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TicketPercent, X } from "lucide-react";
import { voucherTitle } from "@/components/catalog/voucher-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Money, Voucher } from "@/lib/api/catalog-types";
import { api } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { formatVnd } from "@/lib/format";

export function VoucherPicker({
  label,
  slug,
  applied,
  discount,
  onApply,
  onRemove,
}: {
  label: string;
  /** Có slug = voucher của shop đó; không có = voucher sàn */
  slug?: string;
  applied?: string;
  discount: Money;
  onApply: (code: string) => Promise<boolean>;
  onRemove: () => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  const { data: vouchers } = useQuery({
    queryKey: ["vouchers", slug ?? "platform", user?.id_user],
    queryFn: () => api<Voucher[]>(slug ? `/shops/${slug}/vouchers` : "/vouchers"),
    staleTime: 60_000,
  });

  const apply = async (code: string) => {
    const c = code.trim().toUpperCase();
    if (!c) return;
    setBusy(true);
    if (await onApply(c)) setText("");
    setBusy(false);
  };

  if (applied) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-primary/40 bg-brand-soft px-3 py-2 text-sm">
        <span className="flex items-center gap-2">
          <TicketPercent className="size-4 text-primary" />
          <b>{applied}</b>
          {Number(discount) > 0 && <span className="text-emerald-700">-{formatVnd(discount)}</span>}
        </span>
        <button type="button" onClick={onRemove} className="text-muted-foreground hover:text-foreground" aria-label={`Bỏ mã ${applied}`}>
          <X className="size-4" />
        </button>
      </div>
    );
  }

  const suggestions = (vouchers ?? []).slice(0, 4);
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              apply(text);
            }
          }}
          placeholder={label}
          aria-label={label}
          className="h-9 bg-background uppercase placeholder:normal-case"
        />
        <Button type="button" variant="outline" className="h-9" disabled={busy || !text.trim()} onClick={() => apply(text)}>
          Áp dụng
        </Button>
      </div>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((v) => (
            <button
              key={v.code}
              type="button"
              disabled={busy}
              onClick={() => apply(v.code)}
              className="rounded-full border border-dashed border-primary/40 px-2.5 py-1 text-xs text-primary hover:bg-brand-soft"
              title={v.name}
            >
              {v.code} · {voucherTitle(v)}
              {Number(v.min_order_value) > 0 && ` · đơn từ ${formatVnd(v.min_order_value)}`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
