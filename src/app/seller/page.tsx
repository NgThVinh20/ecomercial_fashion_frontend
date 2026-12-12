import { SectionGrid } from "@/components/layout/section-grid";
import { SELLER_NAV } from "@/components/seller/seller-nav";

// Tổng quan tạm thời; nhánh feature/seller thêm số dư ví, đơn chờ xác nhận
export default function SellerHomePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-medium tracking-tight">Bảng điều khiển</h1>
        <p className="text-sm text-muted-foreground">Quản lý shop, sản phẩm, đơn hàng và doanh thu.</p>
      </div>
      <SectionGrid groups={SELLER_NAV} />
    </div>
  );
}
