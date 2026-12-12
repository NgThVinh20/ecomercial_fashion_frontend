import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function LoginPage() {
  return (
    // LoginForm đọc ?next=, ?email= trên URL → đặt trong Suspense
    <Suspense fallback={<Skeleton className="h-[640px] w-full max-w-7xl rounded-xl" />}>
      <LoginForm />
    </Suspense>
  );
}
