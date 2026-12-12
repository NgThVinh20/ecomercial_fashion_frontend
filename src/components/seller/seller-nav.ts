import { LayoutDashboard, Package, PackagePlus, Receipt, Store, Tags, TicketPercent, Wallet } from "lucide-react";
import type { NavGroup } from "@/components/layout/dashboard-shell";

// Menu Kênh người bán (theo nhóm như Stitch). Các trang được thêm dần ở nhánh feature/seller
export const SELLER_NAV: NavGroup[] = [
  { title: "Tổng quan", items: [{ href: "/seller", label: "Bảng điều khiển", icon: LayoutDashboard }] },
  {
    title: "Quản lý sản phẩm",
    items: [
      { href: "/seller/products", label: "Tất cả sản phẩm", icon: Package },
      { href: "/seller/products/new", label: "Thêm sản phẩm mới", icon: PackagePlus },
      { href: "/seller/shop-categories", label: "Danh mục shop", icon: Tags },
    ],
  },
  { title: "Quản lý đơn hàng", items: [{ href: "/seller/orders", label: "Tất cả đơn hàng", icon: Receipt }] },
  { title: "Khuyến mãi", items: [{ href: "/seller/vouchers", label: "Voucher của shop", icon: TicketPercent }] },
  { title: "Tài chính", items: [{ href: "/seller/wallet", label: "Ví và rút tiền", icon: Wallet }] },
  { title: "Thiết lập shop", items: [{ href: "/seller/settings", label: "Hồ sơ cửa hàng", icon: Store }] },
];
