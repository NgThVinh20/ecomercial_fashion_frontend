"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Mail, RotateCcwKey } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/auth/auth-visual";
import { FormField } from "@/components/form/form-field";
import { IconInput } from "@/components/form/inputs";
import { forgotPassword } from "@/lib/api/auth";
import { ApiError, errorMessage } from "@/lib/api/client";
import { forgotSchema, type ForgotValues } from "@/lib/auth/schemas";
import { BRAND } from "@/lib/brand";

export function ForgotPasswordForm() {
  const router = useRouter();
  const form = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" } });
  const { errors, isSubmitting } = form.formState;

  const goReset = (email: string, cooldown: number | string) =>
    router.push(`/reset-password?email=${encodeURIComponent(email)}&cooldown=${cooldown}`);

  const onSubmit = form.handleSubmit(async ({ email }) => {
    try {
      const info = await forgotPassword(email);
      // Backend luôn trả cùng một thông báo (không cho biết email có tồn tại hay không)
      toast.success(info.message);
      goReset(email, 60);
    } catch (err) {
      // Vừa gửi mã gần đây: vẫn sang trang nhập mã
      if (err instanceof ApiError && err.code === "OTP_TOO_FREQUENT") {
        toast.info(err.message);
        goReset(email, err.message.match(/\d+/)?.[0] ?? 60);
        return;
      }
      form.setError("root", { message: errorMessage(err) });
    }
  });

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-8 py-8">
      <div className="text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-muted-foreground uppercase">Khôi phục tài khoản</p>
        <p className="mt-2 font-heading text-3xl font-medium tracking-tight uppercase">{BRAND.full}</p>
      </div>

      <div className="w-full rounded-xl bg-card p-8 shadow-sm sm:p-10">
        <div className="mb-6 flex size-14 items-center justify-center rounded-xl bg-muted text-primary">
          <RotateCcwKey className="size-6" />
        </div>
        <h1 className="text-2xl font-medium">Quên mật khẩu?</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Nhập email đã đăng ký tài khoản. Chúng tôi sẽ gửi mã OTP để bạn đặt lại mật khẩu mới.
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
          <FormError message={errors.root?.message} />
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
          <Button type="submit" size="lg" className="group h-12 w-full" disabled={isSubmitting}>
            {isSubmitting ? "Đang gửi..." : "Gửi mã xác thực"}
            {!isSubmitting && <ArrowRight className="transition-transform group-hover:translate-x-1" />}
          </Button>
        </form>
      </div>

      <Link href="/login" className="flex items-center gap-2 text-sm font-medium hover:text-primary">
        <ArrowLeft className="size-4" /> Quay lại trang đăng nhập
      </Link>
    </div>
  );
}
