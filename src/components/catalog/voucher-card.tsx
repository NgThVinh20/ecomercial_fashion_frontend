"use client";

import { useState } from "react";
import { Check, Copy, TicketPercent } from "lucide-react";
import { toast } from "sonner";
import type { Voucher } from "@/lib/api/catalog-types";
import { formatDate, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

/** "Giảm 50.000₫" / "Giảm 10% tối đa 100.000₫" */
export function voucherTitle(v: Voucher) {
  if (v.discount_type === "PERCENT") {
    return `Giảm ${Number(v.discount_value)}%${v.max_discount ? ` tối đa ${formatVnd(v.max_discount)}` : ""}`;
  }
  return `Giảm ${formatVnd(v.discount_value)}`;
}

// Thẻ voucher: không có kho "lưu mã" nên khách sao chép mã rồi dán khi thanh toán
export function VoucherCard({ voucher, label, compact }: { voucher: Voucher; label: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(voucher.code);
      setCopied(true);
      toast.success(`Đã sao chép mã ${voucher.code}`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Không sao chép được, hãy ghi lại mã " + voucher.code);
    }
  };

  return (
    <div className={cn("flex items-center gap-3 rounded-xl border border-dashed border-primary/30 bg-card p-3", compact && "p-2.5")}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
        <TicketPercent className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <span className="rounded bg-secondary/70 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-secondary-foreground uppercase">
          {label}
        </span>
        <p className="mt-1 truncate text-sm font-semibold">{voucherTitle(voucher)}</p>
        <p className="text-xs text-muted-foreground">
          {Number(voucher.min_order_value) > 0 ? `Đơn từ ${formatVnd(voucher.min_order_value)} · ` : ""}HSD{" "}
          {formatDate(voucher.end_at)} · còn {voucher.remaining} lượt
        </p>
      </div>
      <button
        type="button"
        onClick={copy}
        className="flex shrink-0 items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        aria-label={`Sao chép mã ${voucher.code}`}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        {voucher.code}
      </button>
    </div>
  );
}
