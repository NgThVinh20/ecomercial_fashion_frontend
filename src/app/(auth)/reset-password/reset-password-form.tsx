"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/auth/auth-visual";
import { FormField } from "@/components/form/form-field";
import { IconInput, PasswordInput } from "@/components/form/inputs";
import { OtpBoxes } from "@/components/form/otp-boxes";
import { PasswordStrength } from "@/components/form/password-strength";
import { Label } from "@/components/ui/label";
import { useCountdown } from "@/hooks/use-countdown";
import { forgotPassword, resetPassword } from "@/lib/api/auth";
import { ApiError, errorMessage } from "@/lib/api/client";
import { resetSchema, type ResetValues } from "@/lib/auth/schemas";
import { BRAND } from "@/lib/brand";

// Next.js 16 giữ lại trạng thái trang đã mở (Activity): khi quay lại cùng trang với tham số URL khác
// (vd /login?email=...) form cũ vẫn giữ giá trị cũ → dùng key theo tham số để tạo form mới.
export function ResetPasswordForm() {
  const params = useSearchParams();
  return <ResetPasswordFormInner key={params.toString()} />;
}

function ResetPasswordFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const emailFromUrl = params.get("email") ?? "";
  const [cooldown, setCooldown] = useCountdown(Number(params.get("cooldown")) || 0);
  const [sending, setSending] = useState(false);

  const form = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { email: emailFromUrl, otp: "", new_password: "", confirm_password: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const newPassword = useWatch({ control: form.control, name: "new_password" }) ?? "";

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const res = await resetPassword(values.email, values.otp, values.new_password);
      toast.success(res.message);
      router.replace(`/login?email=${encodeURIComponent(values.email)}`);
    } catch (err) {
      if (err instanceof ApiError && err.code.startsWith("OTP_")) {
        form.setValue("otp", "");
        form.setError("otp", { message: err.message });
        return;
      }
      form.setError("root", { message: errorMessage(err) });
    }
  });

  const resend = async () => {
    if (!(await form.trigger("email"))) return;
    setSending(true);
    try {
      const info = await forgotPassword(form.getValues("email"));
      toast.success(info.message);
      setCooldown(60);
    } catch (err) {
      if (err instanceof ApiError && err.code === "OTP_TOO_FREQUENT") {
        setCooldown(Number(err.message.match(/\d+/)?.[0]) || 60);
      }
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-8 py-8">
      <div className="text-center">
        <p className="font-heading text-2xl font-medium tracking-[0.15em] uppercase">{BRAND.full}</p>
        <p className="mt-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">Bảo mật tài khoản</p>
      </div>

      <div className="w-full rounded-xl bg-card p-8 shadow-sm sm:p-12">
        <h1 className="text-3xl font-medium tracking-tight">Đặt lại mật khẩu mới</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Nhập mã OTP vừa gửi tới email và tạo mật khẩu mới. Sau khi đổi, mọi thiết bị đang đăng nhập sẽ bị đăng xuất.
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
          <FormError message={errors.root?.message} />

          <FormField id="email" label="Email" error={errors.email?.message}>
            <IconInput
              id="email"
              icon={Mail}
              type="email"
              autoComplete="email"
              readOnly={!!emailFromUrl}
              aria-invalid={!!errors.email}
              {...form.register("email")}
            />
          </FormField>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="otp" className="text-xs font-semibold">
                Mã OTP
              </Label>
              {cooldown > 0 ? (
                <span className="text-xs text-muted-foreground tabular-nums">Gửi lại ({cooldown}s)</span>
              ) : (
                <button
                  type="button"
                  onClick={resend}
                  disabled={sending}
                  className="text-xs font-semibold text-primary hover:underline disabled:opacity-50"
                >
                  {sending ? "Đang gửi..." : "Gửi lại mã"}
                </button>
              )}
            </div>
            <Controller
              control={form.control}
              name="otp"
              render={({ field }) => (
                <OtpBoxes id="otp" value={field.value} onChange={field.onChange} invalid={!!errors.otp} autoFocus />
              )}
            />
            {errors.otp && (
              <p role="alert" className="text-center text-xs text-destructive">
                {errors.otp.message}
              </p>
            )}
          </div>

          <FormField id="new_password" label="Mật khẩu mới" error={errors.new_password?.message}>
            <PasswordInput
              id="new_password"
              autoComplete="new-password"
              placeholder="Nhập mật khẩu mới"
              aria-invalid={!!errors.new_password}
              {...form.register("new_password")}
            />
          </FormField>
          <PasswordStrength value={newPassword} checklist />

          <FormField id="confirm_password" label="Xác nhận mật khẩu mới" error={errors.confirm_password?.message}>
            <PasswordInput
              id="confirm_password"
              autoComplete="new-password"
              placeholder="Nhập lại mật khẩu mới"
              aria-invalid={!!errors.confirm_password}
              {...form.register("confirm_password")}
            />
          </FormField>

          <Button type="submit" size="lg" className="h-12 w-full" disabled={isSubmitting}>
            {isSubmitting ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
          </Button>
        </form>

        <Link
          href="/login"
          className="mt-8 flex items-center justify-center gap-1 text-sm font-medium hover:text-primary"
        >
          <ArrowLeft className="size-4" /> Quay lại trang đăng nhập
        </Link>
      </div>
    </div>
  );
}
