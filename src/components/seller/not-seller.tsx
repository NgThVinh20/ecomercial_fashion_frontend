"use client";

import { useState } from "react";
import Link from "next/link";
import { Store } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-context";

// Tài khoản chưa phải SELLER mở /seller: chưa có shop, đang chờ duyệt,
// hoặc vừa được duyệt nhưng token cũ vẫn mang role CUSTOMER (cần làm mới token)
export function NotSeller() {
  const { reload } = useAuth();
  const [loading, setLoading] = useState(false);

  const refreshRole = async () => {
    setLoading(true);
    const me = await reload();
    setLoading(false);
    if (me?.role !== "SELLER") toast.info("Shop của bạn chưa được duyệt");
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-6 py-20 text-center">
      <Store className="size-10 text-muted-foreground" />
      <h1 className="text-xl font-semibold">Bạn chưa có shop đang hoạt động</h1>
      <p className="text-sm text-muted-foreground">
        Đăng ký mở shop và chờ quản trị viên duyệt. Nếu shop vừa được duyệt, bấm cập nhật quyền.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button nativeButton={false} render={<Link href="/open-shop" />}>
          Mở shop
        </Button>
        <Button variant="outline" onClick={refreshRole} disabled={loading}>
          {loading ? "Đang kiểm tra..." : "Cập nhật quyền"}
        </Button>
      </div>
    </div>
  );
}
