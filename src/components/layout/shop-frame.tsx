import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

// Khung trang của người mua: header + nội dung + footer
export function ShopFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
