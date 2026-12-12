"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth/auth-context";
import { ROLE_LABEL } from "@/lib/auth/roles";

export function AccountView() {
  const { user } = useAuth();
  if (!user) return null;

  const rows = [
    ["Họ và tên", user.fullname],
    ["Email", user.email],
    ["Số điện thoại", user.phone_number || "Chưa có"],
    ["Ngày tạo", new Date(user.created_at).toLocaleDateString("vi-VN")],
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-semibold">Tài khoản của tôi</h1>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {user.fullname} <Badge variant="secondary">{ROLE_LABEL[user.role]}</Badge>
          </CardTitle>
          <CardDescription>Thông tin đăng ký tài khoản.</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-3 text-sm sm:grid-cols-[10rem_1fr]">
            {rows.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium break-all">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" nativeButton={false} render={<Link href="/orders" />}>
          Đơn mua của tôi
        </Button>
        {user.role === "SELLER" ? (
          <Button nativeButton={false} render={<Link href="/seller" />}>
            Vào Kênh người bán
          </Button>
        ) : (
          <Button nativeButton={false} render={<Link href="/open-shop" />}>
            Mở shop
          </Button>
        )}
      </div>
    </div>
  );
}
