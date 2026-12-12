"use client";

// Chặn trang theo trạng thái đăng nhập / vai trò (chỉ là lớp giao diện; backend vẫn kiểm tra quyền thật).
import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Role } from "@/lib/api/auth";
import { useAuth } from "@/lib/auth/auth-context";

export function RequireRole({
  roles,
  children,
  fallback,
}: {
  /** Bỏ trống = chỉ cần đăng nhập */
  roles?: Role[];
  children: React.ReactNode;
  /** Hiển thị khi đã đăng nhập nhưng sai vai trò */
  fallback?: React.ReactNode;
}) {
  const { status, user, loggedOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Vừa bấm đăng xuất thì menu tự đưa về trang chủ, không chuyển sang trang đăng nhập
    if (status === "anonymous" && !loggedOut) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, loggedOut, pathname, router]);

  if (status !== "authenticated" || !user) return <PageSkeleton />;
  if (roles && !roles.includes(user.role)) return fallback ?? <Forbidden />;
  return children;
}

export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 p-6" aria-busy="true" aria-label="Đang tải">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-80" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export function Forbidden({ message }: { message?: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-6 py-20 text-center">
      <ShieldAlert className="size-10 text-muted-foreground" />
      <h1 className="text-xl font-semibold">Không có quyền truy cập</h1>
      <p className="text-sm text-muted-foreground">
        {message ?? "Tài khoản của bạn không được phép mở trang này."}
      </p>
      <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
        Về trang chủ
      </Button>
    </div>
  );
}
