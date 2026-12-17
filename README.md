# Fashion Market TLU — Frontend

Giao diện Next.js cho backend sàn thương mại điện tử thời trang (repo `ecomerce_fashion_website`).
Link figma: [text](https://www.figma.com/design/xiwICmyTVkbCYTX1J6D6fd/Comercial_Fashion_Website?node-id=0-1&p=f&t=SEebi8e09Nwxb8vK-0)
## Công nghệ

- Next.js 16.5 (App Router, TypeScript, Cache Components), Yarn 1
- Tailwind CSS 4 + shadcn/ui (preset base-nova, dùng Base UI)
- TanStack Query 5, React Hook Form + Zod 4, sonner, lucide-react
- Giao diện theo bản thiết kế Stitch "Warm Architectural Commerce" (nền kem, điểm nhấn đất nung `#94452c`)
- Phông tự lưu trữ, đủ dấu tiếng Việt: Plus Jakarta Sans (nội dung), Bricolage Grotesque (tiêu đề, thay Syne vì Syne không có dấu tiếng Việt)

## Chạy

1. Chạy backend trước (`yarn dev` trong thư mục backend, cổng 3000).
2. Tạo `.env.local` từ `.env.example` (cần backend có API quên mật khẩu, nhánh `feature/forgot-password`):
   ```
   BACKEND_URL=http://localhost:3000
   ```
3. Cài và chạy:
   ```
   yarn install
   yarn dev
   ```
   Mở http://localhost:3001.
4. Thanh toán VNPay: trong `.env` của backend đặt `VNP_RETURN_URL=http://localhost:3001/payment/vnpay-return` để VNPay đưa trình duyệt về trang kết quả của frontend.

Lệnh khác: `yarn build` (bản chạy thật), `yarn start`, `yarn lint`, `yarn typecheck`.

Ảnh trang đăng nhập / đăng ký: đặt ảnh dọc 3:4 vào `public/images/` rồi khai báo đường dẫn trong `src/lib/brand.ts` (`AUTH_IMAGES`). Chưa có ảnh thì hiện khối màu thay thế.

## Cách frontend nói chuyện với backend

- **Rewrites:** trình duyệt gọi `/api/v1/...` cùng địa chỉ với frontend, Next.js chuyển tiếp sang `BACKEND_URL`. Backend không cần bật CORS.
- **Đăng nhập:** route handler `/api/session` (đăng nhập, đăng xuất) và `/api/session/refresh` (làm mới) đứng giữa trình duyệt và backend.
  - Refresh token nằm trong cookie `fm_rt` (httpOnly, SameSite=Lax, chỉ gửi tới `/api/session`): JavaScript trên trang không đọc được.
  - "Ghi nhớ đăng nhập": có tick → cookie sống 7 ngày; bỏ tick → cookie phiên, đóng trình duyệt là đăng xuất.
  - Access token (15 phút) chỉ giữ trong bộ nhớ, không lưu localStorage.
  - Gặp 401 thì tự làm mới một lần rồi gửi lại. Các request cùng lúc dùng chung một lần làm mới; nhiều tab làm mới lần lượt (Web Locks), vì refresh token xoay vòng chỉ dùng được một lần.
- Phân quyền giao diện: `/seller` chỉ cho SELLER, `/admin` chỉ cho ADMIN. Backend vẫn kiểm tra quyền thật.

## Cấu trúc thư mục

```
src/
├── app/
│   ├── page.tsx                 Trang chủ
│   ├── (auth)/                  Đăng nhập, đăng ký, xác thực email, quên / đặt lại mật khẩu
│   ├── (shop)/                  Trang người mua (header + footer)
│   │   ├── products/            Danh sách / tìm kiếm / lọc, chi tiết sản phẩm
│   │   ├── shops/[slug]/        Trang shop
│   │   ├── cart/, checkout/     Giỏ hàng, thanh toán
│   │   ├── orders/              Đơn mua, chi tiết đơn
│   │   ├── payment/vnpay-return/ Kết quả thanh toán VNPay
│   │   ├── reviews/             Đánh giá sản phẩm đã mua
│   │   └── open-shop/           Đăng ký mở shop
│   ├── seller/                  Kênh người bán: tổng quan, sản phẩm, danh mục shop, đơn, voucher, ví, hồ sơ shop
│   ├── admin/                   Trang quản trị: duyệt shop, danh mục sàn, kiểm duyệt sản phẩm, đơn và hoàn tiền, voucher sàn, rút tiền, đánh giá
│   └── api/session/             Route handler giữ refresh token trong cookie
├── components/
│   ├── ui/                      Thành phần shadcn/ui
│   ├── layout/                  Header, footer, khung trang người bán / admin
│   ├── catalog/                 Thẻ sản phẩm, voucher, sao đánh giá, phân trang
│   ├── home/                    Các khối dữ liệu của trang chủ
│   ├── product/                 Chọn biến thể + thêm giỏ, đánh giá sản phẩm
│   ├── order/                   Nhãn trạng thái, ảnh món hàng
│   ├── seller/                  Khung trang người bán: tiêu đề, ô số liệu, form sản phẩm, bảng biến thể, nút xử lý đơn
│   ├── dashboard/               Dùng chung cho hai trang quản lý: tiêu đề, ô số liệu, phân trang, hộp xác nhận, thanh lọc, quản lý voucher
│   ├── auth/, form/, admin/
├── hooks/                       use-cart, use-countdown, use-now
└── lib/
    ├── api/                     Hàm gọi API (client.ts dùng chung, mỗi mô-đun một file)
    ├── auth/                    Trạng thái đăng nhập, quy tắc form
    ├── format.ts                Định dạng tiền, ngày, số
    └── server/                  Chỉ chạy phía server
```
