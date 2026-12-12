"use client";

// Đổi tài khoản ngân hàng nhận tiền: gửi OTP về email → nhập mật khẩu, mã OTP, tài khoản mới
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/form/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useCountdown } from "@/hooks/use-countdown";
import { errorMessage } from "@/lib/api/client";
import { sendBankOtp, updateBank, type SellerShop } from "@/lib/api/seller";
import { SK } from "@/lib/seller-queries";

const RESEND_SECONDS = 60;

export function BankDialog({ onClose, onSaved }: { onClose: () => void; onSaved: (s: SellerShop) => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ password: "", otp: "", bank_name: "", bank_account_number: "", bank_account_name: "" });
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useCountdown(0);

  const sendOtp = async () => {
    setBusy(true);
    try {
      await sendBankOtp();
      setSent(true);
      setSeconds(RESEND_SECONDS);
      toast.success("Đã gửi mã OTP tới email của bạn");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!f.password) return toast.error("Nhập mật khẩu đăng nhập");
    if (!/^\d{6}$/.test(f.otp)) return toast.error("Mã OTP gồm 6 chữ số");
    if (f.bank_name.trim().length < 2) return toast.error("Nhập tên ngân hàng");
    if (!/^\d{6,20}$/.test(f.bank_account_number.trim())) return toast.error("Số tài khoản gồm 6–20 chữ số");
    if (f.bank_account_name.trim().length < 2) return toast.error("Nhập tên chủ tài khoản");
    setBusy(true);
    try {
      const s = await updateBank({ ...f, bank_name: f.bank_name.trim(), bank_account_number: f.bank_account_number.trim(), bank_account_name: f.bank_account_name.trim() });
      toast.success("Đã đổi tài khoản ngân hàng. Rút tiền tạm khóa 24 giờ.");
      onSaved(s);
      qc.invalidateQueries({ queryKey: SK.wallet });
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
      setBusy(false);
    }
  };

  const input = "h-10 bg-surface-low";
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Đổi tài khoản nhận tiền</DialogTitle>
          <DialogDescription>Mã OTP gửi về email đăng nhập của chủ shop, hiệu lực 5 phút.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="b-name" label="Ngân hàng" required className="sm:col-span-2">
            <Input id="b-name" className={input} value={f.bank_name} maxLength={100} placeholder="Ví dụ: Vietcombank" onChange={(e) => setF({ ...f, bank_name: e.target.value })} />
          </FormField>
          <FormField id="b-number" label="Số tài khoản" required>
            <Input id="b-number" className={input} inputMode="numeric" value={f.bank_account_number} onChange={(e) => setF({ ...f, bank_account_number: e.target.value })} />
          </FormField>
          <FormField id="b-holder" label="Tên chủ tài khoản" required hint="Tự đổi thành chữ in hoa không dấu">
            <Input id="b-holder" className={input} value={f.bank_account_name} maxLength={100} onChange={(e) => setF({ ...f, bank_account_name: e.target.value })} />
          </FormField>
          <FormField id="b-pass" label="Mật khẩu đăng nhập" required>
            <Input id="b-pass" type="password" autoComplete="current-password" className={input} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          </FormField>
          <FormField id="b-otp" label="Mã OTP" required>
            <div className="flex gap-2">
              <Input id="b-otp" inputMode="numeric" maxLength={6} className={input} value={f.otp} onChange={(e) => setF({ ...f, otp: e.target.value.replace(/\D/g, "") })} />
              <Button type="button" variant="outline" className="h-10 shrink-0" onClick={sendOtp} disabled={busy || seconds > 0}>
                {seconds > 0 ? `Gửi lại (${seconds}s)` : sent ? "Gửi lại" : "Gửi mã"}
              </Button>
            </div>
          </FormField>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Hủy
          </Button>
          <Button onClick={submit} disabled={busy || !sent}>
            {busy && <Loader2 className="size-4 animate-spin" />} Đổi tài khoản
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
