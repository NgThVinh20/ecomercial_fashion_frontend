import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { VerifyEmailForm } from "./verify-email-form";

export const metadata: Metadata = { title: "Xác thực email" };

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[560px] w-full max-w-xl rounded-xl" />}>
      <VerifyEmailForm />
    </Suspense>
  );
}
