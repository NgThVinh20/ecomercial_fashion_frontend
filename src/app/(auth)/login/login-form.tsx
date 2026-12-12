"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowRight, AtSign, Lock, MailWarning, ShieldCheck, ShoppingBag, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AuthVisual, FeatureTile, FormError } from "@/components/auth/auth-visual";
import { FormField } from "@/components/form/form-field";
import { IconInput, PasswordInput } from "@/components/form/inputs";
import { sendEmailOtp } from "@/lib/api/auth";
import { ApiError, errorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { homeOf, safeNext } from "@/lib/auth/roles";
import { loginSchema, type LoginValues } from "@/lib/auth/schemas";
import { SiteTitle } from "@/components/layout/site-title";
import { AUTH_IMAGES, BRAND } from "@/lib/brand";

// Next.js 16 giữ lại trạng thái trang đã mở (Activity): khi quay lại cùng trang với tham số URL khác
// (vd /login?email=...) form cũ vẫn giữ giá trị cũ → dùng key theo tham số để tạo form mới.
export function LoginForm() {
  const params = useSearchParams();
  return <LoginFormInner key={params.toString()} />;
}

function LoginFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { status, user, login } = useAuth();
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: params.get("email") ?? "", password: "", remember: true },
  });
  const { errors, isSubmitting } = form.formState;

  // Đã đăng nhập rồi thì không ở lại trang đăng nhập
  useEffect(() => {
    if (status === "authenticated" && user && !isSubmitting) {
      router.replace(next ?? homeOf(user.role));
    }
  }, [status, user, next, router, isSubmitting]);

  const onSubmit = form.handleSubmit(async (values) => {
    setUnverifiedEmail(null);
    try {
      const me = await login(values.email, values.password, values.remember);
      toast.success(`Xin chào, ${me.fullname}`);
      router.replace(next ?? homeOf(me.role));
    } catch (err) {
      if (err instanceof ApiError && err.code === "EMAIL_NOT_VERIFIED") {
        setUnverifiedEmail(values.email);
        return;
      }
      form.setError("root", { message: errorMessage(err) });
    }
  });

  // Tài khoản chưa xác thực email: gửi mã rồi chuyển sang trang nhập mã
  const goVerify = async () => {
    if (!unverifiedEmail) return;
    setSendingOtp(true);
    let cooldown = "60";
    try {
      const info = await sendEmailOtp(unverifiedEmail);
      toast.success(info.message);
    } catch (err) {
      // Vừa gửi mã gần đây (429): vẫn chuyển sang trang nhập mã
      if (!(err instanceof ApiError && err.code === "OTP_TOO_FREQUENT")) {
        toast.error(errorMessage(err));
        setSendingOtp(false);
        return;
      }
      cooldown = err.message.match(/\d+/)?.[0] ?? "60";
    }
    router.push(`/verify-email?email=${encodeURIComponent(unverifiedEmail)}&cooldown=${cooldown}`);
  };

  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-stretch gap-8 py-4 lg:grid-cols-12 lg:gap-12 lg:py-8">
      <SiteTitle className="lg:col-span-12" />
      <AuthVisual image={AUTH_IMAGES.login} badge="Mặc chất riêng" className="hidden lg:col-span-5 lg:flex">
        <div>
          <span className="mb-2 block text-[11px] font-semibold tracking-widest text-primary uppercase">
            {BRAND.full}
          </span>
          <p className="font-heading text-lg leading-snug font-semibold">
            Khám phá thế giới thời trang, tìm kiếm phong cách riêng và tự tin tỏa sáng mỗi ngày
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <FeatureTile icon={ShoppingBag} title="Tiện lợi" text="Nhiều shop, chung một giỏ" />
          <FeatureTile icon={Zap} title="Nhanh chóng" text="Đặt hàng chỉ vài bước" />
          <FeatureTile icon={ShieldCheck} title="An tâm" text="Shop được sàn kiểm duyệt" />
        </div>
      </AuthVisual>

      <div className="flex flex-col justify-center rounded-xl bg-card px-5 py-8 shadow-sm sm:px-10 lg:col-span-7 lg:px-12">
        <div className="mx-auto w-full max-w-lg space-y-7">
          <div className="space-y-2">
            <h1 className="text-3xl font-medium tracking-tight">Chào mừng trở lại</h1>
            <p className="text-sm text-muted-foreground">
              Đăng nhập tài khoản {BRAND.full} để tiếp tục mua sắm và theo dõi đơn hàng.
            </p>
          </div>

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            {unverifiedEmail && (
              <Alert>
                <MailWarning />
                <AlertTitle>Email chưa được xác thực</AlertTitle>
                <AlertDescription>
                  <p>Cần nhập mã OTP gửi tới {unverifiedEmail} trước khi đăng nhập.</p>
                  <Button type="button" size="sm" className="mt-2" onClick={goVerify} disabled={sendingOtp}>
                    {sendingOtp ? "Đang gửi mã..." : "Gửi mã và xác thực"}
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            <FormError message={errors.root?.message} />

            <FormField id="email" label="Email" error={errors.email?.message}>
              <IconInput
                id="email"
                icon={AtSign}
                type="email"
                autoComplete="email"
                placeholder="ten@email.com"
                aria-invalid={!!errors.email}
                {...form.register("email")}
              />
            </FormField>
            <FormField
              id="password"
              label="Mật khẩu"
              error={errors.password?.message}
              aside={
                <Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">
                  Quên mật khẩu?
                </Link>
              }
            >
              <PasswordInput
                id="password"
                icon={Lock}
                autoComplete="current-password"
                placeholder="Nhập mật khẩu"
                aria-invalid={!!errors.password}
                {...form.register("password")}
              />
            </FormField>

            <Controller
              control={form.control}
              name="remember"
              render={({ field }) => (
                <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-[13px] text-muted-foreground select-none hover:text-foreground">
                  <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                  Ghi nhớ đăng nhập trên thiết bị này
                </label>
              )}
            />

            <Button type="submit" size="lg" className="group h-12 w-full text-sm tracking-wide" disabled={isSubmitting}>
              {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}
              {!isSubmitting && <ArrowRight className="transition-transform group-hover:translate-x-1" />}
            </Button>
          </form>

          <div className="flex flex-col items-center justify-center gap-1 rounded-lg bg-surface-low p-4 text-sm sm:flex-row sm:gap-2">
            <span className="text-muted-foreground">Chưa có tài khoản?</span>
            <Link href="/register" className="font-semibold text-primary hover:underline">
              Đăng ký ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
