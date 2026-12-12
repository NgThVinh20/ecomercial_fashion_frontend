"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Clock, Loader2, Lock, Store, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiError, errorMessage } from "@/lib/api/client";
import { getShopApplication, type ShopApplication } from "@/lib/api/shop-application";
import { useAuth } from "@/lib/auth/auth-context";
import { formatDate } from "@/lib/format";
import { ShopApplicationFormView } from "./shop-application-form";

const KEY = ["shop-application"] as const;

export function OpenShopView() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: KEY,
    // 404 SHOP_NOT_FOUND = chưa đăng ký → trả null để hiện form
    queryFn: async () => {
      try {
        return await getShopApplication();
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
  });
  const [editing, setEditing] = useState(false);
  const saved = (shop: ShopApplication) => {
    qc.setQueryData(KEY, shop);
    setEditing(false);
  };

  if (query.isPending) return <div className="mx-auto h-96 max-w-3xl animate-pulse rounded-xl bg-muted" />;
  if (query.isError)
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="mb-4 text-muted-foreground">{errorMessage(query.error)}</p>
        <Button onClick={() => query.refetch()}>Thử lại</Button>
      </div>
    );

  const shop = query.data;
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">Bán hàng cùng Fashion Market TLU</p>
        <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">{shop ? "Hồ sơ mở shop" : "Đăng ký mở shop"}</h1>
      </div>

      {!shop ? (
        <>
          <ul className="grid gap-3 text-sm sm:grid-cols-3">
            {[
              "Điền thông tin shop, mã số thuế và tài khoản nhận tiền",
              "Sàn duyệt hồ sơ, kết quả hiện ngay tại trang này",
              "Được duyệt: đăng sản phẩm và nhận đơn trong Kênh người bán",
            ].map((t, i) => (
              <li key={t} className="rounded-xl bg-surface-low p-4">
                <span className="mb-1 block text-lg font-semibold text-primary">{i + 1}</span>
                {t}
              </li>
            ))}
          </ul>
          <ShopApplicationFormView mode="register" onSaved={saved} />
        </>
      ) : (
        <>
          <StatusCard shop={shop} onEdit={() => setEditing(true)} editing={editing} />
          {(editing || shop.status === "REJECTED") && (shop.status === "PENDING" || shop.status === "REJECTED") && (
            <ShopApplicationFormView
              mode={shop.status === "REJECTED" ? "resubmit" : "edit"}
              shop={shop}
              onSaved={saved}
              onCancel={shop.status === "PENDING" ? () => setEditing(false) : undefined}
            />
          )}
        </>
      )}
    </div>
  );
}

function StatusCard({ shop, onEdit, editing }: { shop: ShopApplication; onEdit: () => void; editing: boolean }) {
  const { user, reload } = useAuth();
  const router = useRouter();
  const [going, setGoing] = useState(false);

  // Shop vừa được duyệt: token cũ vẫn mang vai trò CUSTOMER → làm mới để nhận vai trò SELLER
  const goSeller = async () => {
    setGoing(true);
    const me = user?.role === "SELLER" ? user : await reload();
    if (me?.role === "SELLER") router.push("/seller");
    else {
      toast.error("Chưa cập nhật được quyền người bán, vui lòng đăng nhập lại.");
      setGoing(false);
    }
  };

  const view = {
    PENDING: { icon: Clock, cls: "bg-amber-50 border-amber-200 text-amber-900", title: "Hồ sơ đang chờ sàn duyệt", text: `Gửi ngày ${formatDate(shop.updated_at)}. Bạn vẫn có thể sửa hồ sơ trong lúc chờ.` },
    REJECTED: { icon: XCircle, cls: "bg-red-50 border-red-200 text-red-800", title: "Hồ sơ bị từ chối", text: shop.reject_reason ? `Lý do: ${shop.reject_reason}. Sửa lại thông tin bên dưới rồi gửi lại.` : "Sửa lại thông tin bên dưới rồi gửi lại." },
    ACTIVE: { icon: BadgeCheck, cls: "bg-emerald-50 border-emerald-200 text-emerald-900", title: "Shop đã được duyệt", text: "Bạn có thể đăng sản phẩm và nhận đơn trong Kênh người bán." },
    LOCKED: { icon: Lock, cls: "bg-muted border-border text-foreground", title: "Shop đang bị khóa", text: shop.lock_reason ? `Lý do: ${shop.lock_reason}. Liên hệ sàn để được hỗ trợ.` : "Liên hệ sàn để được hỗ trợ." },
  }[shop.status];

  return (
    <section className={`space-y-4 rounded-xl border p-5 ${view.cls}`}>
      <div className="flex items-start gap-3">
        <view.icon className="mt-0.5 size-6 shrink-0" />
        <div>
          <p className="font-semibold">{view.title}</p>
          <p className="text-sm">{view.text}</p>
        </div>
      </div>
      <dl className="grid gap-x-6 gap-y-1.5 rounded-lg bg-background/70 p-4 text-sm text-foreground sm:grid-cols-[9rem_1fr]">
        {[
          ["Tên shop", shop.shop_name],
          ["Địa chỉ", shop.address],
          ["Số điện thoại", shop.phone_number],
          ["Mã số thuế", shop.tax_code ?? ""],
          ["Ngân hàng", [shop.bank_name, shop.bank_account_number, shop.bank_account_name].filter(Boolean).join(" · ")],
        ].map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium break-words">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        {shop.status === "PENDING" && !editing && (
          <Button variant="outline" onClick={onEdit}>
            Sửa hồ sơ
          </Button>
        )}
        {shop.status === "ACTIVE" && (
          <>
            <Button onClick={goSeller} disabled={going}>
              {going ? <Loader2 className="size-4 animate-spin" /> : <Store className="size-4" />} Vào Kênh người bán
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link href={`/shops/${shop.slug}`} />}>
              Xem trang shop
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
