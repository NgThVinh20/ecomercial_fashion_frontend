import { Banknote, FolderTree, LayoutDashboard, Package, Receipt, Store, TicketPercent } from "lucide-react";
import type { NavGroup } from "@/components/layout/dashboard-shell";

// Menu Trang quản trị. Các trang được thêm dần ở nhánh feature/admin
export const ADMIN_NAV: NavGroup[] = [
  { title: "Tổng quan", items: [{ href: "/admin", label: "Bảng điều khiển", icon: LayoutDashboard }] },
  {
    title: "Kiểm duyệt",
    items: [
      { href: "/admin/shops", label: "Duyệt shop", icon: Store },
      { href: "/admin/products", label: "Kiểm duyệt sản phẩm", icon: Package },
    ],
  },
  {
    title: "Vận hành",
    items: [
      { href: "/admin/orders", label: "Đơn hàng, hoàn tiền", icon: Receipt },
      { href: "/admin/categories", label: "Danh mục sàn", icon: FolderTree },
      { href: "/admin/vouchers", label: "Voucher sàn", icon: TicketPercent },
    ],
  },
  { title: "Tài chính", items: [{ href: "/admin/withdrawals", label: "Duyệt rút tiền", icon: Banknote }] },
];
