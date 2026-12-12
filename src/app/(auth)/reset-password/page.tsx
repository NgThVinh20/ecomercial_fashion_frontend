import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Đặt lại mật khẩu" };

export default function ResetPasswordPage() {
  return (
    // Form đọc ?email=, ?cooldown= trên URL → đặt trong Suspense
    <Suspense fallback={<Skeleton className="h-[720px] w-full max-w-lg rounded-xl" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
