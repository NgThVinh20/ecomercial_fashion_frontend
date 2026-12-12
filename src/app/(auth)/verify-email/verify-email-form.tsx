"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowRight, Clock, LockKeyhole, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CenteredCard } from "@/components/auth/centered-card";
import { FormField } from "@/components/form/form-field";
import { IconInput } from "@/components/form/inputs";
import { formatClock, OtpBoxes } from "@/components/form/otp-boxes";
import { useCountdown } from "@/hooks/use-countdown";
import { sendEmailOtp, verifyEmail } from "@/lib/api/auth";
import { ApiError, errorMessage } from "@/lib/api/client";
import { verifySchema, type VerifyValues } from "@/lib/auth/schemas";

const OTP_TTL = 300; // mã sống 5 phút (backend)

// Next.js 16 giữ lại trạng thái trang đã mở (Activity): khi quay lại cùng trang với tham số URL khác
// (vd /login?email=...) form cũ vẫn giữ giá trị cũ → dùng key theo tham số để tạo form mới.
export function VerifyEmailForm() {
  const params = useSearchParams();
  return <VerifyEmailFormInner key={params.toString()} />;
}

function VerifyEmailFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const emailFromUrl = params.get("email") ?? "";
  const cooldownFromUrl = Number(params.get("cooldown")) || 0;
  const [editingEmail, setEditingEmail] = useState(!emailFromUrl);
  const [cooldown, setCooldown] = useCountdown(cooldownFromUrl);
  // Vừa gửi mã (đến từ trang đăng ký / đăng nhập) thì đếm hiệu lực 5 phút
  const [validity, setValidity] = useCountdown(cooldownFromUrl > 0 ? OTP_TTL - (60 - cooldownFromUrl) : 0);
  const [sending, setSending] = useState(false);

  const form = useForm<VerifyValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: { email: emailFromUrl, otp: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const email = useWatch({ control: form.control, name: "email" });

  const goLogin = (value: string) => router.replace(`/login?email=${encodeURIComponent(value)}`);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await verifyEmail(values.email, values.otp);
      toast.success("Xác thực email thành công, mời bạn đăng nhập");
      goLogin(values.email);
    } catch (err) {
      if (err instanceof ApiError && err.code === "EMAIL_ALREADY_VERIFIED") {
        toast.info(err.message);
        goLogin(values.email);
        return;
      }
      form.setValue("otp", "");
      form.setError("otp", { message: errorMessage(err) });
    }
  });

  const resend = async () => {
    const valid = await form.trigger("email");
    if (!valid) return;
    setSending(true);
    try {
      const info = await sendEmailOtp(form.getValues("email"));
      toast.success(info.message);
      setCooldown(60);
      setValidity(OTP_TTL);
      setEditingEmail(false);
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
    <CenteredCard
      accent
      icon={LockKeyhole}
      step="Bước 2 / 2 • Xác thực email"
      title="Xác thực tài khoản"
      description={
        editingEmail ? (
          "Nhập email đã đăng ký rồi bấm gửi mã."
        ) : (
          <>
            Mã xác thực 6 chữ số đã được gửi tới hộp thư
            <br />
            <span className="font-medium text-foreground">{email}</span>{" "}
            <button
              type="button"
              onClick={() => setEditingEmail(true)}
              className="text-primary underline underline-offset-4"
            >
              Thay đổi email
            </button>
          </>
        )
      }
      footer={
        <Link href="/login" className="text-muted-foreground hover:text-foreground">
          Quay lại đăng nhập
        </Link>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-6">
        {editingEmail && (
          <FormField id="email" label="Email" error={errors.email?.message}>
            <IconInput
              id="email"
              icon={Mail}
              type="email"
              autoComplete="email"
              placeholder="ten@email.com"
              aria-invalid={!!errors.email}
              {...form.register("email")}
            />
          </FormField>
        )}

        <div className="grid gap-2">
          <Controller
            control={form.control}
            name="otp"
            render={({ field }) => (
              <OtpBoxes
                id="otp"
                value={field.value}
                onChange={field.onChange}
                invalid={!!errors.otp}
                autoFocus={!editingEmail}
              />
            )}
          />
          {errors.otp && (
            <p role="alert" className="text-center text-xs text-destructive">
              {errors.otp.message}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
          {validity > 0 && (
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="size-4 text-primary" /> Hiệu lực còn{" "}
              <span className="font-semibold text-primary tabular-nums">{formatClock(validity)}</span>
            </span>
          )}
          <span className="text-muted-foreground">
            Chưa nhận được mã?{" "}
            {cooldown > 0 ? (
              <span className="tabular-nums">Gửi lại ({cooldown}s)</span>
            ) : (
              <button
                type="button"
                onClick={resend}
                disabled={sending}
                className="font-semibold text-primary hover:underline disabled:opacity-50"
              >
                {sending ? "Đang gửi..." : "Gửi lại mã"}
              </button>
            )}
          </span>
        </div>

        <Button type="submit" size="lg" className="group h-12 w-full" disabled={isSubmitting}>
          {isSubmitting ? "Đang kiểm tra..." : "Xác nhận và kích hoạt tài khoản"}
          {!isSubmitting && <ArrowRight className="transition-transform group-hover:translate-x-1" />}
        </Button>
      </form>
    </CenteredCard>
  );
}
