import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, CreditCard, Store, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { ShopFrame } from "@/components/layout/shop-frame";
import { ProductGridSkeleton } from "@/components/catalog/product-card";
import { FeaturedCategories, PlatformVouchers, ProductSection } from "@/components/home/home-sections";

// Trang chủ theo bố cục Stitch: banner, danh mục, voucher sàn, hàng mới về, bán chạy.
// Phần dữ liệu đặt trong <Suspense>: khung trang hiện ngay, từng khối hiện khi backend trả về.
const FEATURES = [
  { icon: Store, title: "Nhiều shop thời trang", text: "Mỗi shop được sàn duyệt trước khi mở bán" },
  { icon: CreditCard, title: "COD hoặc VNPay", text: "Thanh toán một lần cho đơn từ nhiều shop" },
  { icon: Truck, title: "Giao theo từng shop", text: "Theo dõi riêng từng kiện hàng" },
  { icon: BadgeCheck, title: "Voucher sàn và shop", text: "Áp đồng thời mã của sàn và của shop" },
];

export default function HomePage() {
  return (
    <ShopFrame>
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-3 lg:px-12">
        <div className="relative isolate flex min-h-[420px] flex-col justify-end overflow-hidden rounded-xl bg-[linear-gradient(160deg,#b9aaa3_0%,#55433e_70%,#32302f_100%)] p-8 text-white lg:col-span-2 lg:p-10">
          {/* Ảnh nền (public/images/bg1.jpg), phủ lớp tối từ trái sang phải để chữ dễ đọc */}
          <div aria-hidden className="absolute inset-0 -z-10">
            <Image
              src="/images/bg1.jpg"
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 66vw, 100vw"
              className="fx-hero-zoom object-cover object-center"
            />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(30,22,20,0.78)_0%,rgba(30,22,20,0.45)_55%,rgba(30,22,20,0.1)_100%)]" />
          </div>
          <span style={{ "--fx-delay": "100ms" } as React.CSSProperties} className="fx-fade-up mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold tracking-wider text-primary uppercase">
            <span className="fx-dot-pulse size-1.5 rounded-full bg-primary" /> Bộ sưu tập mới
          </span>
          <h1 style={{ "--fx-delay": "250ms" } as React.CSSProperties} className="fx-fade-up max-w-xl text-4xl font-medium tracking-tight text-balance sm:text-5xl">
            Chất riêng không thể trộn lẫn
          </h1>
          <p style={{ "--fx-delay": "400ms" } as React.CSSProperties} className="fx-fade-up mt-3 max-w-lg text-sm text-white/80">
            Khám phá những phong cách vượt thời gian, thể hiện cá tính riêng của bạn và để mỗi bộ trang phục kể lên câu chuyện của chính bạn.
          </p>
          <div style={{ "--fx-delay": "550ms" } as React.CSSProperties} className="fx-fade-up mt-6 flex flex-wrap gap-3">
            <Button size="lg" className="h-11 px-5" nativeButton={false} render={<Link href="/products" />}>
              Khám phá sản phẩm <ArrowRight />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-11 border-white/40 bg-white/90 px-5 text-foreground hover:bg-white"
              nativeButton={false}
              render={<Link href="/open-shop" />}
            >
              Mở shop của bạn
            </Button>
          </div>
        </div>
        <div className="grid gap-6">
          {[
            { href: "/products?sort=newest", tag: "Hàng mới về", title: "Thiết kế vừa lên kệ", text: "Sản phẩm mới nhất từ các shop", image: "/images/new_clothes.jpg", position: "object-center" },
            { href: "/products?sort=best_selling", tag: "Bán chạy", title: "Được mua nhiều nhất", text: "Xếp theo lượt bán thực tế", image: "/images/max_sell.jpg", position: "object-[center_25%]" },
          ].map((c, i) => (
            <Link
              key={c.href}
              href={c.href}
              style={{ "--fx-delay": `${300 + i * 150}ms` } as React.CSSProperties}
              className="fx-fade-up group relative isolate flex min-h-48 flex-col justify-end overflow-hidden rounded-xl bg-[linear-gradient(160deg,#e7e1df_0%,#88726c_100%)] p-6 text-white"
            >
              <div aria-hidden className="absolute inset-0 -z-10">
                <Image
                  src={c.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 33vw, 100vw"
                  className={`object-cover ${c.position} transition-transform duration-500 group-hover:scale-105`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/10" />
              </div>
              <span className="absolute top-5 left-5 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-foreground">
                {c.tag}
              </span>
              <p className="font-heading text-lg font-medium">{c.title}</p>
              <p className="text-sm text-white/80">{c.text}</p>
              <span className="mt-2 flex items-center gap-1 text-sm font-semibold">
                Xem ngay <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <Reveal>
        <Suspense fallback={<SectionSkeleton />}>
          <FeaturedCategories />
        </Suspense>
      </Reveal>
      <Reveal>
        <Suspense fallback={null}>
          <PlatformVouchers />
        </Suspense>
      </Reveal>
      <Reveal>
        <Suspense fallback={<SectionSkeleton />}>
          <ProductSection eyebrow="Hàng mới về" title="Thiết kế vừa lên kệ" sort="newest" />
        </Suspense>
      </Reveal>
      <Reveal>
        <Suspense fallback={<SectionSkeleton />}>
          <ProductSection eyebrow="Bán chạy" title="Được mua nhiều nhất" sort="best_selling" />
        </Suspense>
      </Reveal>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 pt-4 pb-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-12">
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={i * 100} className="group flex gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-soft text-primary transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-110">
              <f.icon className="size-5" />
            </span>
            <div>
              <p className="font-semibold">{f.title}</p>
              <p className="text-sm text-muted-foreground">{f.text}</p>
            </div>
          </Reveal>
        ))}
      </section>
    </ShopFrame>
  );
}

function SectionSkeleton() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 lg:px-12">
      <div className="mb-5 h-8 w-64 animate-pulse rounded bg-muted" />
      <ProductGridSkeleton count={4} />
    </section>
  );
}
