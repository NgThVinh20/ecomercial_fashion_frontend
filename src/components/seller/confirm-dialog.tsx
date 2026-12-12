"use client";

// Hộp xác nhận dùng chung (xóa, ẩn, hủy...). Có thể kèm ô nhập lý do (bắt buộc tối thiểu N ký tự).
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Xác nhận",
  destructive,
  reason,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  /** Ô lý do: minLength > 0 là bắt buộc */
  reason?: { label: string; minLength: number; placeholder?: string };
  onConfirm: (reason: string) => Promise<unknown> | void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const tooShort = !!reason && text.trim().length < reason.minLength;

  const run = async () => {
    setBusy(true);
    try {
      await onConfirm(text.trim());
      setText("");
      onOpenChange(false);
    } catch {
      /* nơi gọi tự báo lỗi (toast) */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {reason && (
          <div className="space-y-1.5">
            <label htmlFor="confirm-reason" className="text-xs font-semibold">
              {reason.label}
              {reason.minLength > 0 && <span className="text-destructive"> *</span>}
            </label>
            <Textarea
              id="confirm-reason"
              rows={3}
              maxLength={500}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={reason.placeholder}
            />
            {reason.minLength > 0 && <p className="text-xs text-muted-foreground">Tối thiểu {reason.minLength} ký tự.</p>}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Đóng
          </Button>
          <Button variant={destructive ? "destructive" : "default"} onClick={run} disabled={busy || tooShort}>
            {busy && <Loader2 className="size-4 animate-spin" />} {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
