"use client";

// Hồ sơ cửa hàng (theo Stitch "Hồ sơ cửa hàng"): logo, ảnh bìa, tên, mô tả, địa chỉ, điện thoại; tài khoản ngân hàng.
// Tên shop đổi được 30 ngày một lần; mã số thuế muốn đổi phải liên hệ sàn.
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Landmark, Loader2, Store } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/form/form-field";
import { FILLED_INPUT } from "@/components/form/inputs";
import { PageHeader } from "@/components/dashboard/page-header";
import { Section } from "@/components/dashboard/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api/client";
import { getSellerShop, updateSellerShop, type SellerShop } from "@/lib/api/seller";
import { PROVINCES } from "@/lib/provinces";
import { formatDate } from "@/lib/format";
import { checkImage, IMAGE_TYPES } from "@/lib/images";
import { SK } from "@/lib/seller-queries";
import { BankDialog } from "./bank-dialog";
import { PickupCard } from "./pickup-card";

export function ShopSettings() {
  const q = useQuery({ queryKey: SK.shop, queryFn: getSellerShop });
  if (q.isPending) return <div className="h-96 animate-pulse rounded-xl bg-muted" />;
  if (q.isError)
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-muted-foreground">{errorMessage(q.error)}</p>
        <Button onClick={() => q.refetch()}>Thử lại</Button>
      </div>
    );
  return <SettingsForm shop={q.data} />;
}

function useObjectUrl(file: File | null) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);
  return url;
}

function SettingsForm({ shop }: { shop: SellerShop }) {
  const qc = useQueryClient();
  const [f, setF] = useState({
    shop_name: shop.shop_name,
    description: shop.description ?? "",
    address: shop.address,
    province: shop.province ?? "",
    phone_number: shop.phone_number,
  });
  const [logo, setLogo] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const logoUrl = useObjectUrl(logo) ?? shop.logo_url;
  const coverUrl = useObjectUrl(cover) ?? shop.cover_url;
  const logoRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const [bankOpen, setBankOpen] = useState(false);

  const changed = {
    ...(f.shop_name.trim() !== shop.shop_name && { shop_name: f.shop_name.trim() }),
    ...(f.description.trim() !== (shop.description ?? "") && { description: f.description.trim() }),
    ...(f.address.trim() !== shop.address && { address: f.address.trim() }),
    ...(f.province && f.province !== (shop.province ?? "") ? { province: f.province } : {}),
    ...(f.phone_number.trim() !== shop.phone_number && { phone_number: f.phone_number.trim() }),
  };
  const dirty = Object.keys(changed).length > 0 || !!logo || !!cover;

  const save = useMutation({
    mutationFn: () => updateSellerShop(changed, { logo, cover }),
    onSuccess: (s) => {
      toast.success("Đã lưu hồ sơ cửa hàng");
      qc.setQueryData(SK.shop, s);
      setLogo(null);
      setCover(null);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const validate = () => {
    if (f.shop_name.trim().length < 2) return "Tên shop tối thiểu 2 ký tự";
    if (f.address.trim().length < 5) return "Địa chỉ tối thiểu 5 ký tự";
    if (!f.province) return "Vui lòng chọn tỉnh/thành của shop";
    if (!/^0\d{9,10}$/.test(f.phone_number.trim())) return "Số điện thoại gồm 10–11 số, bắt đầu bằng 0";
    return null;
  };

  const pick = (setter: (f: File | null) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const err = checkImage(file);
    if (err) return toast.error(err);
    setter(file);
  };

  const nameLockedUntil = shop.name_updated_at ? new Date(new Date(shop.name_updated_at).getTime() + 30 * 86_400_000) : null;

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        eyebrow="Thiết lập shop"
        title="Hồ sơ cửa hàng"
        description={`Tham gia từ ${formatDate(shop.created_at)}. Thông tin này hiện trên trang shop của bạn.`}
        actions={
          <Button
            onClick={() => {
              const err = validate();
              if (err) return toast.error(err);
              save.mutate();
            }}
            disabled={!dirty || save.isPending}
          >
            {save.isPending && <Loader2 className="size-4 animate-spin" />} Lưu thay đổi
          </Button>
        }
      />

      <Section title="Ảnh bìa và logo" description="JPEG, PNG, WebP, tối đa 5 MB. Ảnh bìa nên ngang (khoảng 1600 × 500).">
        <div className="relative h-40 overflow-hidden rounded-xl bg-[linear-gradient(135deg,#e9ddd7_0%,#b9aaa3_55%,#7a5e55_100%)] sm:h-52">
          {coverUrl && <Image src={coverUrl} alt="Ảnh bìa" fill sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover" unoptimized={!!cover} />}
          <Button type="button" variant="outline" size="sm" className="absolute right-3 bottom-3 bg-background/90" onClick={() => coverRef.current?.click()}>
            <ImagePlus className="size-4" /> Đổi ảnh bìa
          </Button>
          <input ref={coverRef} type="file" hidden accept={IMAGE_TYPES.join(",")} onChange={pick(setCover)} />
        </div>
        <div className="-mt-10 ml-5 flex items-end gap-3">
          <button
            type="button"
            onClick={() => logoRef.current?.click()}
            className="relative flex size-24 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-brand-soft text-primary shadow-sm"
            aria-label="Đổi logo"
            title="Đổi logo"
          >
            {logoUrl ? <Image src={logoUrl} alt="Logo" fill sizes="96px" className="object-cover" unoptimized={!!logo} /> : <Store className="size-8" />}
          </button>
          <input ref={logoRef} type="file" hidden accept={IMAGE_TYPES.join(",")} onChange={pick(setLogo)} />
          <p className="pb-1 text-xs text-muted-foreground">Bấm vào logo để đổi.{(logo || cover) && " Ảnh mới chưa lưu."}</p>
        </div>
      </Section>

      <Section title="Thông tin cơ bản">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="shop_name"
            label="Tên shop"
            required
            hint={
              nameLockedUntil && nameLockedUntil > new Date()
                ? `Vừa đổi tên, đổi lại được từ ${formatDate(nameLockedUntil)}`
                : "Đổi được 30 ngày một lần"
            }
          >
            <Input id="shop_name" className={FILLED_INPUT} value={f.shop_name} maxLength={100} onChange={(e) => setF({ ...f, shop_name: e.target.value })} />
          </FormField>
          <FormField id="phone_number" label="Số điện thoại" required>
            <Input id="phone_number" className={FILLED_INPUT} inputMode="tel" value={f.phone_number} onChange={(e) => setF({ ...f, phone_number: e.target.value })} />
          </FormField>
          <FormField id="address" label="Địa chỉ shop" required className="sm:col-span-2">
            <Input id="address" className={FILLED_INPUT} value={f.address} maxLength={255} onChange={(e) => setF({ ...f, address: e.target.value })} />
          </FormField>
          <FormField id="province" label="Tỉnh/thành phố" required hint="Khách lọc sản phẩm theo nơi shop ở" className="sm:col-span-2">
            <select id="province" className={`${FILLED_INPUT} w-full border`} value={f.province} onChange={(e) => setF({ ...f, province: e.target.value })}>
              <option value="">Chọn tỉnh/thành phố</option>
              {PROVINCES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="description" label="Giới thiệu shop" hint={`${f.description.length}/2000 ký tự`} className="sm:col-span-2">
            <Textarea id="description" rows={4} maxLength={2000} className="bg-surface-low" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          </FormField>
          <FormField id="tax_code" label="Mã số thuế" hint="Muốn đổi mã số thuế, liên hệ sàn">
            <Input id="tax_code" className={FILLED_INPUT} value={shop.tax_code ?? ""} disabled />
          </FormField>
        </div>
      </Section>

      <PickupCard key={`${shop.pickup_address}|${shop.pickup_phone}|${shop.pickup_province}`} shop={shop} />

      <Section
        title="Tài khoản nhận tiền"
        description="Đổi tài khoản cần mật khẩu và mã OTP gửi về email; 30 ngày đổi một lần, sau khi đổi tạm khóa rút tiền 24 giờ."
        actions={
          <Button variant="outline" onClick={() => setBankOpen(true)}>
            Đổi tài khoản
          </Button>
        }
      >
        {shop.bank_account_number ? (
          <p className="flex items-center gap-2 text-sm">
            <Landmark className="size-4 text-primary" />
            {shop.bank_name} · {"*".repeat(Math.max(0, shop.bank_account_number.length - 4))}
            {shop.bank_account_number.slice(-4)} · {shop.bank_account_name}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Chưa có tài khoản ngân hàng.</p>
        )}
      </Section>

      {bankOpen && <BankDialog onClose={() => setBankOpen(false)} onSaved={(s) => qc.setQueryData(SK.shop, s)} />}
    </div>
  );
}
