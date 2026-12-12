"use client";

// 6 ô nhập mã OTP tách rời (3 - 3) theo Stitch
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";

const SLOT =
  "size-12 rounded-lg border border-transparent bg-surface-low text-lg font-semibold first:rounded-lg first:border-l last:rounded-lg sm:size-14 data-[active=true]:border-primary data-[active=true]:bg-card data-[active=true]:ring-primary/20";

export function OtpBoxes({
  id,
  value,
  onChange,
  invalid,
  autoFocus,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <InputOTP
      id={id}
      maxLength={6}
      inputMode="numeric"
      pattern="^[0-9]*$"
      autoComplete="one-time-code"
      autoFocus={autoFocus}
      value={value}
      onChange={onChange}
      aria-invalid={invalid}
      containerClassName="justify-center gap-2"
    >
      <InputOTPGroup className="gap-2">
        {[0, 1, 2].map((i) => (
          <InputOTPSlot key={i} index={i} className={SLOT} aria-invalid={invalid} />
        ))}
      </InputOTPGroup>
      <InputOTPSeparator className="text-muted-foreground" />
      <InputOTPGroup className="gap-2">
        {[3, 4, 5].map((i) => (
          <InputOTPSlot key={i} index={i} className={SLOT} aria-invalid={invalid} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}

/** Đếm ngược theo giây, trả về số giây còn lại */
export function formatClock(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
