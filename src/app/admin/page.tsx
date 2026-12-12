import { ADMIN_NAV } from "@/components/admin/admin-nav";
import { SectionGrid } from "@/components/layout/section-grid";

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

// Tổng quan tạm thời; nhánh feature/admin thêm số shop chờ duyệt, lệnh rút chờ chuyển khoản
export default function AdminHomePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-medium tracking-tight">Bảng điều khiển</h1>
        <p className="text-sm text-muted-foreground">Duyệt shop, quản lý danh mục, đơn hàng và dòng tiền của sàn.</p>
      </div>
      <SectionGrid groups={ADMIN_NAV} />
    </div>
  );
}
