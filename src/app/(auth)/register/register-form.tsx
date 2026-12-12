"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowRight, CreditCard, Lock, Mail, RotateCcw, Store, Truck, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthVisual, FormError } from "@/components/auth/auth-visual";
import { FormField } from "@/components/form/form-field";
import { FILLED_INPUT, IconInput, PasswordInput } from "@/components/form/inputs";
import { PasswordStrength } from "@/components/form/password-strength";
import { Input } from "@/components/ui/input";
import { register as registerApi } from "@/lib/api/auth";
import { ApiError, errorMessage } from "@/lib/api/client";
import { registerSchema, toE164, type RegisterInputValues, type RegisterValues } from "@/lib/auth/schemas";
import { SiteTitle } from "@/components/layout/site-title";
import { AUTH_IMAGES, BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

const BENEFITS = [
  { icon: Store, title: "Mua từ nhiều shop", text: "Các shop thời trang đã được sàn duyệt" },
  { icon: CreditCard, title: "COD hoặc VNPay", text: "Thanh toán một lần cho cả giỏ hàng" },
  { icon: Truck, title: "Mở shop của riêng bạn", text: "Đăng ký bán hàng ngay trên tài khoản này" },
];

export function RegisterForm() {
  const router = useRouter();
  const form = useForm<RegisterInputValues, unknown, RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullname: "",
      phone_number: "",
      email: "",
      password: "",
      confirm_password: "",
      agree: false,
    },
  });
  const { errors, isSubmitting } = form.formState;
  const passwordValue = useWatch({ control: form.control, name: "password" }) ?? "";

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const { verification } = await registerApi({
        fullname: values.fullname,
        email: values.email,
        password: values.password,
        phone_number: toE164(values.phone_number),
      });
      toast.success(verification.message);
      // Backend đã gửi mã: sang trang nhập mã, đếm ngược trước khi cho gửi lại
      const cooldown = verification.retry_after ?? 60;
      router.push(`/verify-email?email=${encodeURIComponent(values.email)}&cooldown=${cooldown}`);
    } catch (err) {
      if (err instanceof ApiError && err.code === "EMAIL_EXISTS") {
        form.setError("email", { message: err.message });
        return;
      }
      form.setError("root", { message: errorMessage(err) });
    }
  });

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-stretch gap-8 py-4 lg:grid-cols-12 lg:gap-10 lg:py-8">
      <SiteTitle className="lg:col-span-12" />
      <AuthVisual image={AUTH_IMAGES.register} badge="Thành viên mới" className="hidden lg:col-span-5 lg:flex">
        <ul className="grid gap-4 rounded-lg bg-foreground/85 p-5 text-background">
          {BENEFITS.map((b) => (
            <li key={b.title} className="flex gap-3">
              <b.icon className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">{b.title}</p>
                <p className="text-xs text-background/75">{b.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </AuthVisual>

      <div className="flex flex-col justify-center rounded-xl bg-surface-low px-5 py-8 shadow-sm sm:px-10 lg:col-span-7">
        <div className="mx-auto w-full max-w-xl space-y-6">
          <div className="space-y-2">
            <span className="flex items-center gap-3 text-xs font-semibold tracking-widest text-primary uppercase">
              <span className="h-px w-10 bg-primary" /> Tài khoản thành viên
            </span>
            <h1 className="text-3xl font-medium tracking-tight">Tạo tài khoản {BRAND.full}</h1>
            <p className="text-sm text-muted-foreground">
              Sau khi đăng ký, nhập mã OTP gửi về email để kích hoạt tài khoản.
            </p>
          </div>

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <FormError message={errors.root?.message} />

            <FormField id="fullname" label="Họ và tên" required error={errors.fullname?.message}>
              <IconInput
                id="fullname"
                icon={User}
                autoComplete="name"
                placeholder="Nguyễn Văn A"
                aria-invalid={!!errors.fullname}
                className="bg-card"
                {...form.register("fullname")}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="phone_number" label="Số điện thoại" required error={errors.phone_number?.message}>
                <div className="flex">
                  <span className="flex h-12 items-center rounded-l-lg bg-muted px-3 text-sm text-muted-foreground">
                    +84
                  </span>
                  <Input
                    id="phone_number"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="912 345 678"
                    aria-invalid={!!errors.phone_number}
                    className={cn(FILLED_INPUT, "rounded-l-none bg-card")}
                    {...form.register("phone_number")}
                  />
                </div>
              </FormField>
              <FormField id="email" label="Email" required error={errors.email?.message}>
                <IconInput
                  id="email"
                  icon={Mail}
                  type="email"
                  autoComplete="email"
                  placeholder="ten@email.com"
                  aria-invalid={!!errors.email}
                  className="bg-card"
                  {...form.register("email")}
                />
              </FormField>
            </div>

            <FormField id="password" label="Mật khẩu" required error={errors.password?.message}>
              <PasswordInput
                id="password"
                icon={Lock}
                autoComplete="new-password"
                placeholder="Tối thiểu 8 ký tự"
                aria-invalid={!!errors.password}
                className="bg-card"
                {...form.register("password")}
              />
            </FormField>
            <PasswordStrength value={passwordValue} />

            <FormField id="confirm_password" label="Xác nhận mật khẩu" required error={errors.confirm_password?.message}>
              <PasswordInput
                id="confirm_password"
                icon={RotateCcw}
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu vừa tạo"
                aria-invalid={!!errors.confirm_password}
                className="bg-card"
                {...form.register("confirm_password")}
              />
            </FormField>

            <Controller
              control={form.control}
              name="agree"
              render={({ field }) => (
                <div>
                  <label className="flex cursor-pointer items-start gap-2.5 text-sm select-none">
                    <Checkbox
                      className="mt-0.5"
                      checked={field.value}
                      onCheckedChange={(v) => field.onChange(v === true)}
                      aria-invalid={!!errors.agree}
                    />
                    <span>
                      Tôi đồng ý với <span className="text-primary">Điều khoản dịch vụ</span> và{" "}
                      <span className="text-primary">Chính sách bảo mật</span> của {BRAND.full}.
                    </span>
                  </label>
                  {errors.agree && (
                    <p role="alert" className="mt-1 text-xs text-destructive">
                      {errors.agree.message}
                    </p>
                  )}
                </div>
              )}
            />

            <Button type="submit" size="lg" className="group h-12 w-full tracking-wide uppercase" disabled={isSubmitting}>
              {isSubmitting ? "Đang tạo tài khoản..." : "Đăng ký"}
              {!isSubmitting && <ArrowRight className="transition-transform group-hover:translate-x-1" />}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Bạn đã có tài khoản?{" "}
            <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
              Đăng nhập ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
