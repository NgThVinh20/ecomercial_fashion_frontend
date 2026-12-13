import { Banknote, FolderTree, LayoutDashboard, Package, Receipt, Star, Store, TicketPercent, Truck } from "lucide-react";
import type { NavGroup } from "@/components/layout/dashboard-shell";

// Menu Trang quản trị
export const ADMIN_NAV: NavGroup[] = [
  { title: "Tổng quan", items: [{ href: "/admin", label: "Bảng điều khiển", icon: LayoutDashboard }] },
  {
    title: "Kiểm duyệt",
    items: [
      { href: "/admin/shops", label: "Duyệt shop", icon: Store },
      { href: "/admin/products", label: "Kiểm duyệt sản phẩm", icon: Package },
      { href: "/admin/reviews", label: "Đánh giá", icon: Star },
    ],
  },
  {
    title: "Vận hành",
    items: [
      { href: "/admin/orders", label: "Đơn hàng, hoàn tiền", icon: Receipt },
      { href: "/admin/shipping", label: "Vận chuyển", icon: Truck },
      { href: "/admin/categories", label: "Danh mục sàn", icon: FolderTree },
      { href: "/admin/vouchers", label: "Voucher sàn", icon: TicketPercent },
    ],
  },
  { title: "Tài chính", items: [{ href: "/admin/withdrawals", label: "Duyệt rút tiền", icon: Banknote }] },
];
