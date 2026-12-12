"use client";

import { useRouter } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut, Package, Shield, Star, Store, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth/auth-context";
import { ROLE_LABEL } from "@/lib/auth/roles";
import Link from "next/link";
import { toast } from "sonner";

// Hai chữ cái đầu của họ tên (vd "Nguyễn Văn Vinh" → "NV")
function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function UserMenu() {
  const { status, user, logout } = useAuth();
  const router = useRouter();

  if (status === "loading") return <Skeleton className="h-8 w-24" />;

  if (!user) {
    return (
      <div className="flex items-center gap-1">
        <Button variant="ghost" nativeButton={false} render={<Link href="/login" />}>
          Đăng nhập
        </Button>
        <Button nativeButton={false} render={<Link href="/register" />} className="hidden sm:inline-flex">
          Đăng ký
        </Button>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    toast.success("Đã đăng xuất");
    router.replace("/");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" className="h-10 max-w-52 gap-2 px-2" aria-label={`Tài khoản ${user.fullname}`}>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
              {initials(user.fullname)}
            </span>
            <span className="hidden truncate text-xs font-semibold lg:inline">{user.fullname}</span>
            <ChevronDown className="hidden size-4 text-muted-foreground lg:inline" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <div className="truncate text-sm font-medium text-foreground">{user.fullname}</div>
            <div className="truncate">{user.email}</div>
            <div className="mt-0.5">{ROLE_LABEL[user.role]}</div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {user.role === "ADMIN" ? (
            <DropdownMenuItem onClick={() => router.push("/admin")}>
              <Shield /> Trang quản trị
            </DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuItem onClick={() => router.push("/account")}>
                <UserIcon /> Tài khoản của tôi
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push("/orders")}>
                <Package /> Đơn mua
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push("/reviews")}>
                <Star /> Đánh giá của tôi
              </DropdownMenuItem>
              {user.role === "SELLER" ? (
                <DropdownMenuItem onClick={() => router.push("/seller")}>
                  <LayoutDashboard /> Kênh người bán
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => router.push("/open-shop")}>
                  <Store /> Mở shop
                </DropdownMenuItem>
              )}
            </>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={handleLogout}>
          <LogOut /> Đăng xuất
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
