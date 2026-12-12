# CLAUDE.md — Frontend sàn thương mại điện tử thời trang (Next.js)

> Tài liệu bàn giao cho Claude Code. Đọc hết file này trước khi làm bất cứ việc gì.
> Cập nhật: 10/12/2026 (sau nhánh `feature/auth`).

## 1. Bối cảnh

- Người làm: **Vinh**, sinh viên Trường Đại học Thăng Long. Giảng viên hướng dẫn: thầy Cao Đình Hoàng Minh.
- Đề tài thực tập tốt nghiệp: **"Xây dựng hệ thống Backend cho sàn thương mại điện tử thời trang"** (đa người bán, tách đơn theo shop, thanh toán VNPay, giao hàng, ví người bán).
- **Backend đã xong** (repo `ecomerce_fashion_website`, thư mục `D:\projects_thuctap\ecomerce_fashion_website`). Repo này (`ecomerce_fashion_frontend`, thư mục `D:\projects_thuctap\ecomerce_fashion_frontend`, **repo GitHub riêng**) là **frontend Next.js** để demo toàn bộ nghiệp vụ của backend.
- Hạn: xong frontend trước **17/12/2026**; 18–20/12 viết báo cáo. Ưu tiên chạy đúng, đủ luồng; không sa đà vào hiệu ứng.

## 2. Quy tắc làm việc (bắt buộc)

1. **Luôn trả lời bằng tiếng Việt.** Toàn bộ chữ trên giao diện bằng tiếng Việt có dấu. Chú thích code bằng tiếng Việt.
2. **Không làm trên nhánh chính.** Nhánh chính của repo frontend là **`main`**. Mỗi giai đoạn một nhánh `feature/...` tạo từ `main` mới nhất. Vinh tự review và merge qua Pull request trên GitHub. Không tự merge, không push lên `main`, không `push --force`.
3. **Trước mỗi nhánh:** trình bày danh sách file sẽ tạo / sửa và chờ Vinh đồng ý rồi mới viết.
4. **Không bao giờ đọc file `.env`** (của cả backend lẫn frontend). Cần thêm biến môi trường thì đưa dòng cần thêm để Vinh tự điền. Có `.env.example` để tham khảo.
5. **Không xóa file** của Vinh. Không sửa code backend; nếu frontend cần backend đổi gì, ghi rõ đề xuất để Vinh quyết định.
6. **Bí mật** (`JWT_SECRET`, `VNP_HASH_SECRET`, `SHIPPING_WEBHOOK_SECRET`, mật khẩu, token) không được đưa vào code, log, ảnh chụp, commit. `VNP_TMN_CODE` không bí mật.
7. Thuật ngữ trong giao diện / báo cáo: dùng **"loại mặt hàng"** (không dùng "ngành hàng").
8. Không sao chép thiết kế của Canifa hay sàn khác; chỉ lấy cảm hứng phong cách.
9. Commit message tiếng Việt không dấu hoặc có dấu đều được, ngắn gọn, luôn có `-m`.
10. Trước khi báo xong một nhánh: `yarn build` không lỗi, `yarn lint` sạch, tự chạy thử các luồng của nhánh với backend thật.

## 3. Backend cần biết

### 3.1 Chạy backend
- Express 5 + TypeScript, Prisma 6 + PostgreSQL 16, Redis, Zod 4, BullMQ 5. Quản lý gói: **Yarn 1**.
- `yarn dev` trong thư mục backend → `http://localhost:3000`. Mọi API dưới **`/api/v1`**.
- **Swagger:** `http://localhost:3000/api-docs`, JSON đầy đủ (schema từng request): `http://localhost:3000/api-docs/openapi.json`. **Khi cần biết body / query của một API, đọc openapi.json**, đừng đoán.
- Backend **chưa bật CORS** → frontend gọi qua rewrites của Next.js (mục 4.2).

### 3.2 Định dạng phản hồi
- Thành công: `{ "data": ... }`. Danh sách có phân trang: `{ "data": [...], "meta": { page, limit, total, total_pages } }`. Query phân trang `page` (≥1), `limit` (thường tối đa 50).
- Lỗi: `{ "error": { "code": "MA_LOI", "message": "Thông báo tiếng Việt" } }`. **Hiển thị `message` cho người dùng**; dùng `code` khi cần xử lý riêng.
- Ý nghĩa mã HTTP:
  - 400 sai dữ liệu (`VALIDATION_ERROR`, lỗi file ảnh...), 401 chưa đăng nhập / token hết hạn, 403 không đủ quyền (`EMAIL_NOT_VERIFIED`, `ACCOUNT_LOCKED`, `SHOP_NOT_ACTIVE`, `FORBIDDEN`), 404 không thấy (cả dữ liệu của người khác).
  - 409 trùng hoặc dữ liệu vừa bị người khác đổi (`EMAIL_EXISTS`, `CART_CHANGED`, `ORDER_STATUS_CHANGED`, `REQUEST_IN_PROGRESS`...) → báo và tải lại dữ liệu.
  - 422 vi phạm nghiệp vụ (`INSUFFICIENT_STOCK`, `VOUCHER_EXPIRED`, `ORDER_NOT_CANCELLABLE`, `INSUFFICIENT_BALANCE`...).
  - 429 gọi quá nhiều (`OTP_TOO_FREQUENT`, `OTP_TOO_MANY_ATTEMPTS`), 503 chưa cấu hình VNPay / giao hàng.
- Tiền: số nguyên đồng (VND), có thể trả về dạng chuỗi (Decimal). Hiển thị bằng `Intl.NumberFormat('vi-VN')` + "₫". Thời gian ISO 8601, hiển thị theo giờ Việt Nam.

### 3.3 Xác thực
- `POST /auth/register` `{ fullname, email, password (8–72), phone_number }` (số điện thoại **bắt buộc** từ nhánh backend `feature/forgot-password`: 10 số bắt đầu 0, hoặc `+84` + 9 số) → tự gửi OTP 6 số về email. **Chưa xác thực email thì không đăng nhập được** (login trả 403 `EMAIL_NOT_VERIFIED`).
- `POST /auth/email/verify` `{ email, otp }` → xác thực xong **không tự đăng nhập**, chuyển sang trang đăng nhập. `POST /auth/email/send-otp` `{ email }` gửi lại (60 giây / lần, sai tối đa 5 lần, mã sống 5 phút).
- `POST /auth/login` `{ email, password }` → `{ data: { accessToken, refreshToken } }`. Access token JWT 15 phút, payload `{ sub: id_user, role }`. Refresh token 7 ngày, **xoay vòng** (mỗi lần refresh trả cặp mới, token cũ mất hiệu lực).
- `POST /auth/refresh` `{ refreshToken }`, `POST /auth/logout` `{ refreshToken }` (204).
- Quên mật khẩu: `POST /auth/password/forgot { email }` (luôn trả cùng thông báo; 429 nếu gửi lại trong 60 giây), `POST /auth/password/reset { email, otp, new_password }` (đăng xuất mọi thiết bị). `GET /auth/me` (Bearer) → thông tin người dùng (`id_user, fullname, email, role, status...`).
- Gửi token: header `Authorization: Bearer <accessToken>`.
- Vai trò: `CUSTOMER`, `SELLER` (có mọi quyền mua hàng của CUSTOMER), `ADMIN` (không mua hàng). Sau khi admin duyệt shop, người dùng phải **refresh token** để nhận role `SELLER`.

### 3.4 Nghiệp vụ ảnh hưởng tới giao diện
- **Danh mục sàn:** cây tối đa 3 cấp, có `commission_rate`. Sản phẩm phải thuộc **danh mục cấp cuối**. Admin quản lý. Danh mục shop (`shop_categories`) do người bán tự tạo, tối đa 20, chỉ hiện trên trang shop.
- **Sản phẩm:** 1–9 ảnh (JPEG / PNG / WebP, ≤ 5 MB), nhiều SKU theo (size, màu), mỗi SKU có giá, tồn kho, ảnh, `is_active`. Trạng thái `ACTIVE / HIDDEN / BANNED / DELETED`. Nổi bật tối đa 10 / shop. Có `min_price`, `max_price`, `sold_count`.
- **Upload ảnh:** gửi `multipart/form-data` ngay trong API tạo / sửa sản phẩm (trường `images`; SKU dùng trường `image`); **các trường lồng nhau (mảng SKU...) gửi dạng chuỗi JSON**. Xem chính xác trong openapi.json.
- **Giỏ hàng:** mỗi dòng là một SKU, trùng thì cộng dồn, 1–99 / món, tối đa 100 món. `GET /cart` gom theo shop; món không mua được có `available: false` + `unavailable_reason` (`SHOP_UNAVAILABLE, PRODUCT_UNAVAILABLE, SKU_INACTIVE, OUT_OF_STOCK, INSUFFICIENT_STOCK`) → hiển thị mờ, không cho chọn. Đổi màu / size ngay trong giỏ: `PATCH /cart/items/:id { id_sku }`. Không mua được hàng của shop mình (`CANNOT_BUY_OWN_PRODUCT`).
- **Đặt hàng:**
  - `POST /orders/preview` để tính tiền trước (không ghi gì), `POST /orders` để đặt. Đặt hàng **bắt buộc header `Idempotency-Key`** (8–100 ký tự): sinh `crypto.randomUUID()` **một lần cho mỗi lần mở trang thanh toán**, bấm lại (mạng lỗi) thì dùng lại đúng key đó.
  - Body gồm các món chọn từ giỏ (`cart_item_ids`), người nhận (`receiver_name`, `receiver_phone`, `shipping_address`, `note`), `payment_method` (`COD` / `VNPAY`), `voucher_codes`. Kiểm tra chính xác trong openapi.json.
  - Một đơn tổng tách thành **đơn con theo từng shop** (mã `DHyyMMddXXXXXX-1`, `-2`). Phí ship cố định 30.000đ / đơn con.
  - Voucher: tối đa **1 mã sàn + 1 mã mỗi shop**; FIXED hoặc PERCENT (có giảm tối đa), có đơn tối thiểu, số lượt, thời gian; **mỗi người dùng một voucher 1 lần**. Không giảm phí ship.
- **Trạng thái đơn con:** `PENDING_PAYMENT → PENDING → CONFIRMED → SHIPPING → DELIVERED → COMPLETED`, nhánh phụ `CANCELLED`, `RETURNED` (giao thất bại). Nhãn tiếng Việt gợi ý: Chờ thanh toán, Chờ xác nhận, Đã xác nhận, Đang giao, Đã giao, Hoàn tất, Đã hủy, Giao thất bại.
  - Người mua hủy: `PENDING_PAYMENT` (hủy cả đơn tổng) hoặc `PENDING`; đơn đã thanh toán thì **bắt buộc lý do ≥ 5 ký tự** và chờ admin duyệt hoàn tiền.
  - Người mua bấm "Đã nhận hàng" khi `DELIVERED` (`PATCH /orders/sub-orders/:id/complete`); không bấm thì hệ thống tự hoàn tất sau 3 ngày.
  - Người bán: xác nhận (`PENDING`), hủy (`PENDING`/`CONFIRMED`, lý do 5–500 ký tự), giao hàng (`CONFIRMED → SHIPPING`, sinh mã vận đơn `VD...`).
  - Kết quả giao hàng do **đơn vị vận chuyển giả lập** báo qua webhook ký HMAC (`POST /shipping/webhook`), **frontend không gọi** (cần secret). Khi demo dùng Postman (collection `shipping-tests`).
- **Thanh toán VNPay (sandbox):**
  - Đơn VNPAY có hạn thanh toán 15 phút (`payment_expires_at`); quá hạn tự hủy. Hiển thị đồng hồ đếm ngược.
  - `POST /orders/:id/payments/vnpay` → link thanh toán → `window.location.href = link`.
  - VNPay đưa trình duyệt về **Return URL**. Trang này chỉ hiển thị: gọi `GET /api/v1/payments/vnpay/return?<toàn bộ query VNPay gửi về>` để backend kiểm chữ ký rồi hiện kết quả. **Trạng thái đơn chỉ đổi khi IPN tới** (máy local không nhận được IPN nếu không có đường hầm) → sau đó tải lại đơn và báo "đang chờ xác nhận thanh toán" nếu chưa `PAID`.
  - Hoàn tiền: `refund_status` của đơn con (`REQUESTED, APPROVED, PROCESSING, REFUNDED, FAILED, REJECTED`). Trên sandbox thường `FAILED` (giao dịch giả lập) — đó không phải lỗi frontend.
- **Shop:** CUSTOMER đã xác thực email đăng ký `POST /shops` (thông tin shop, mã số thuế 10 số hoặc 10-3 số, ngân hàng) → `PENDING`. Bị `REJECTED` thì sửa qua `PATCH /shops/info` (tự gửi lại). Xem trạng thái / lý do qua `GET /shops/info` (404 `SHOP_NOT_FOUND` = chưa đăng ký). Shop `LOCKED` → `/seller/...` trả 403 `SHOP_NOT_ACTIVE`. Đổi tên shop 30 ngày 1 lần. Đổi ngân hàng: OTP email + mật khẩu, 30 ngày 1 lần, không đổi khi có lệnh rút chờ, sau khi đổi khóa rút 24 giờ.
- **Ví người bán:** số dư **tạm giữ** (cộng khi giao thành công) và **khả dụng** (chuyển sang khi đơn hoàn tất). Rút tiền: tối thiểu 50.000đ, lần đầu mỗi tháng miễn phí, từ lần 2 phí 5.000đ, hạn mức 50 triệu / ngày. **Tạo lệnh rút bắt buộc `Idempotency-Key`.** `GET /seller/wallet` trả sẵn số dư, hạn mức còn lại hôm nay, phí lần tới, khóa rút. Đơn của người bán có `money_status` (`NOT_YET / PENDING / AVAILABLE / NONE`).
- Người bán không thấy đơn `PENDING_PAYMENT`, không thấy email người mua.

### 3.5 Danh sách API (102 thao tác, tiền tố `/api/v1`)

`public` = không cần token. Còn lại cần Bearer token; `/seller/*` cần role SELLER và shop ACTIVE; `/admin/*` cần ADMIN; `/cart`, `/orders` cần CUSTOMER hoặc SELLER.

| Nhóm | Phương thức và đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| Xác thực | POST /auth/register | public | Đăng ký (tự gửi OTP) |
| | POST /auth/password/forgot | public | Quên mật khẩu: gửi OTP |
| | POST /auth/password/reset | public | Đặt lại mật khẩu bằng OTP |
| | POST /auth/email/send-otp | public | Gửi lại OTP |
| | POST /auth/email/verify | public | Xác thực email |
| | POST /auth/login | public | Đăng nhập |
| | POST /auth/refresh | public | Làm mới token (xoay vòng) |
| | POST /auth/logout | public | Đăng xuất |
| | GET /auth/me | token | Tài khoản hiện tại |
| Công khai | GET /categories | public | Cây danh mục sàn |
| | GET /products | public | Tìm `q`, lọc `category` (gồm con), `shop`, khoảng giá; `sort` = newest / best_selling / price_asc / price_desc; phân trang |
| | GET /products/{id} | public | Chi tiết, breadcrumb `category.path`, SKU |
| | GET /shops/{slug} | public | Trang shop |
| | GET /shops/{slug}/products | public | Sản phẩm shop (`shop_category=`) |
| | GET /shops/{slug}/products/featured | public | Sản phẩm nổi bật |
| | GET /shops/{slug}/categories | public | Danh mục shop |
| | GET /shops/{slug}/vouchers | public | Voucher shop còn dùng được |
| | GET /vouchers | public | Voucher sàn còn dùng được |
| | GET /payments/vnpay/return | public | Kiểm chữ ký Return URL |
| Mở shop | POST /shops | token | Đăng ký mở shop |
| | GET /shops/info | token | Hồ sơ shop của tôi |
| | PATCH /shops/info | token | Sửa hồ sơ khi PENDING / REJECTED |
| Giỏ hàng | GET /cart, DELETE /cart | token | Xem / xóa cả giỏ |
| | POST /cart/items | token | Thêm SKU |
| | PATCH /cart/items/{id}, DELETE /cart/items/{id} | token | Đổi số lượng / biến thể, xóa món |
| Đơn (người mua) | POST /orders/preview | token | Tính tiền trước |
| | POST /orders | token | Đặt hàng (Idempotency-Key) |
| | GET /orders, GET /orders/{id} | token | Đơn của tôi (theo đơn con), chi tiết đơn tổng |
| | PATCH /orders/sub-orders/{id}/cancel | token | Hủy đơn con |
| | PATCH /orders/sub-orders/{id}/complete | token | Đã nhận hàng |
| | POST /orders/{id}/payments/vnpay | token | Tạo link VNPay |
| Người bán: shop | GET /seller/shop, PATCH /seller/shop | SELLER | Xem / sửa shop |
| | POST /seller/shop/bank/otp, PATCH /seller/shop/bank | SELLER | Đổi ngân hàng |
| Người bán: sản phẩm | GET, POST /seller/products | SELLER | Danh sách / tạo (multipart) |
| | GET, PATCH, DELETE /seller/products/{id} | SELLER | Chi tiết / sửa / xóa mềm |
| | PATCH /seller/products/{id}/status, /featured | SELLER | Ẩn hiện / nổi bật |
| | POST /seller/products/{id}/skus, PATCH /seller/products/{id}/skus/{skuId} | SELLER | Thêm / sửa SKU |
| Người bán: danh mục shop | GET, POST /seller/shop-categories; PATCH /seller/shop-categories/reorder; PATCH, DELETE /seller/shop-categories/{id}; GET, POST, DELETE /seller/shop-categories/{id}/products | SELLER | Quản lý danh mục, gắn / gỡ sản phẩm |
| Người bán: đơn | GET /seller/orders, GET /seller/orders/{id} | SELLER | Danh sách, chi tiết (hoa hồng, thực nhận) |
| | PATCH /seller/orders/{id}/confirm, /ship, /cancel | SELLER | Xác nhận / giao / hủy |
| Người bán: voucher | GET, POST /seller/vouchers; GET, PATCH, DELETE /seller/vouchers/{id}; PATCH /seller/vouchers/{id}/end | SELLER | Quản lý voucher shop |
| Người bán: ví | GET /seller/wallet, GET /seller/wallet/transactions | SELLER | Số dư, lịch sử bút toán |
| | GET, POST /seller/withdrawals; GET /seller/withdrawals/{id}; PATCH /seller/withdrawals/{id}/cancel | SELLER | Lệnh rút (POST cần Idempotency-Key) |
| Admin: danh mục | POST /admin/categories; PATCH, DELETE /admin/categories/{id} | ADMIN | Thêm / sửa (tên, hoa hồng) / xóa |
| Admin: shop | GET /admin/shops, GET /admin/shops/{id} | ADMIN | Danh sách (lọc `status`, tìm `q`), hồ sơ |
| | PATCH /admin/shops/{id}/approve, /reject, /lock, /unlock | ADMIN | Duyệt / từ chối (lý do) / khóa (lý do) / mở |
| Admin: sản phẩm | GET /admin/products, GET /admin/products/{id} | ADMIN | Danh sách, chi tiết |
| | PATCH /admin/products/{id}/ban, /unban | ADMIN | Cấm (lý do) / gỡ cấm |
| Admin: đơn | GET /admin/orders, GET /admin/orders/{id} | ADMIN | Đơn toàn sàn (lọc trạng thái, `refund_status`, tìm mã / email) |
| | PATCH /admin/orders/sub-orders/{id}/refund/approve, /reject, /retry | ADMIN | Xử lý hoàn tiền |
| Admin: voucher sàn | giống người bán, tiền tố /admin/vouchers | ADMIN | Quản lý voucher sàn |
| Admin: rút tiền | GET /admin/withdrawals, GET /admin/withdrawals/{id} | ADMIN | Danh sách, chi tiết |
| | PATCH /admin/withdrawals/{id}/paid, /reject | ADMIN | Đã chuyển khoản (`transfer_ref`) / từ chối |

Không dùng ở frontend: `GET /payments/vnpay/ipn` (VNPay gọi), `POST /shipping/webhook` (đơn vị vận chuyển gọi).

## 4. Kiến trúc frontend (đã chốt)

### 4.1 Công nghệ
- **Next.js 16.5** (App Router, TypeScript, `src/`, alias `@/*`), **Yarn 1**, chạy cổng **3001** (`next dev -p 3001`, `next start -p 3001`).
- **Tailwind CSS 4 + shadcn/ui**, preset **base-nova (Base UI, không phải Radix)**. 27 thành phần có sẵn trong `src/components/ui/`, đọc trước khi dùng. Khác Radix:
  - Không có `asChild`. Nút là link: `<Button nativeButton={false} render={<Link href="/x" />}>Chữ</Button>`.
  - Trigger của menu / dialog: `<DropdownMenuTrigger render={<Button variant="ghost" />} />`. Mục menu điều hướng bằng `onClick={() => router.push(...)}`.
  - `cn` lấy từ gói `cn` (`@/lib/utils` export lại).
- **Thiết kế theo Stitch** (file xuất Vinh gửi, chủ đề "Warm Architectural Commerce"): nền kem `#fef8f6`, chữ `#1d1b1a`, điểm nhấn đất nung `#94452c`, thẻ trắng bo 12px, ô nhập nền kem nhạt không viền cao 48px (`components/form/inputs.tsx`: `IconInput`, `PasswordInput`, `FILLED_INPUT`). Màu khai báo trong `globals.css` (biến shadcn + `surface-low`, `surface-high`, `brand-soft`).
- Tên sàn: **Fashion Market TLU** (`src/lib/brand.ts`). Ảnh trang đăng nhập / đăng ký: `AUTH_IMAGES` trong `brand.ts` (chưa có ảnh → khối màu).
- Phông tự lưu trữ (`@fontsource-variable/plus-jakarta-sans` cho nội dung, `@fontsource-variable/bricolage-grotesque` cho tiêu đề `h1–h3` / class `font-heading`; Stitch dùng Syne nhưng Syne không có dấu tiếng Việt). Không dùng `next/font/google` (cần mạng lúc build).
- **Không đưa thông tin giả** từ Stitch vào giao diện (hotline, "SSL 256-bit", "50.000+ khách", freeship, đổi trả 15 ngày, quà tân thành viên...). Tính năng backend chưa có (đăng nhập Google, yêu thích, đánh giá, flash sale, chat, thông báo...) → **báo Vinh để Vinh quyết định**, không tự bỏ hay tự làm.
- Next.js 16 giữ trạng thái trang đã mở (Activity): form đọc tham số URL phải bọc component con với `key={params.toString()}` (xem `login-form.tsx`), nếu không quay lại cùng trang với tham số khác vẫn giữ giá trị cũ.
- Không truyền component (vd icon lucide) từ Server Component sang Client Component (lỗi build). Ví dụ `DashboardShell` nhận `section="seller" | "admin"` rồi tự lấy menu.
- **TanStack Query 5** cho dữ liệu phía trình duyệt; **React Hook Form + Zod 4** cho form (quy tắc kiểm tra khớp backend); **sonner** cho thông báo; **lucide-react** cho icon.
- **Next.js 16.5 khác nhiều so với bản cũ:** dự án tạo ra có `cacheComponents: true`, `partialPrefetching: true` (giữ nguyên). **Trước khi viết code, đọc tài liệu kèm theo trong `node_modules/next/dist/docs/`** (đặc biệt: caching / Cache Components, `use cache`, Suspense, `proxy.ts` thay cho `middleware.ts`, rewrites, route handlers, `cookies()`, params / searchParams là Promise). Theo `AGENTS.md` của dự án.

### 4.2 Gọi backend: rewrites, không cần CORS
- `next.config.ts`: rewrites `/api/v1/:path*` → `${BACKEND_URL}/api/v1/:path*` (`BACKEND_URL=http://localhost:3000` trong `.env.local`; tạo `.env.example` cho frontend). Trình duyệt chỉ gọi cùng origin `localhost:3001`.
- Server Component (trang công khai) gọi thẳng `BACKEND_URL` từ server.
- Nếu có `proxy.ts`, **loại `/api` khỏi matcher** (không chặn / đệm body upload ảnh).
- Ảnh Cloudinary: thêm `images.remotePatterns` cho `res.cloudinary.com` khi dùng `next/image`.

### 4.3 Đăng nhập: refresh token trong cookie httpOnly (đã làm ở `feature/auth`)
- 3 route handler của Next (`src/app/api/session/route.ts`, `src/app/api/session/refresh/route.ts`, cookie `fm_rt`, helper ở `src/lib/server/`):
  - Đăng nhập: gọi backend `/auth/login`, lưu `refreshToken` vào **cookie httpOnly** (`SameSite=Lax`, `path=/api/session`, `Secure` khi production, hạn 7 ngày), chỉ trả `accessToken` cho trình duyệt.
  - Làm mới: đọc cookie, gọi `/auth/refresh`, ghi cookie mới (xoay vòng), trả `accessToken` mới.
  - Đăng xuất: gọi `/auth/logout`, xóa cookie.
- **Access token chỉ giữ trong bộ nhớ** (React context / biến module), không lưu localStorage. JS trên trang không đọc được refresh token → giảm rủi ro XSS (ghi vào báo cáo).
- Hàm gọi API dùng chung: gắn Bearer; gặp 401 thì làm mới **một lần** (gộp các request đồng thời vào cùng một lần refresh, vì refresh token xoay vòng chỉ dùng được một lần) rồi gửi lại; refresh thất bại → về trang đăng nhập kèm `?next=`.
- Mở trang lần đầu: gọi làm mới để khôi phục phiên, rồi `GET /auth/me` lấy role.
- Chi tiết đã chốt:
  - Chưa có cookie → `/api/session/refresh` trả **200 `{ data: { accessToken: null } }`** (không phải lỗi).
  - Làm mới thất bại **không xóa cookie** (tab khác có thể vừa ghi cookie mới).
  - Nhiều tab làm mới lần lượt bằng `navigator.locks` (`fm-refresh-token`).
  - Sau khi bấm đăng xuất, `loggedOut = true` để `RequireRole` không chuyển sang trang đăng nhập; menu tự về trang chủ.
- Dùng trong code:
  - `useAuth()` → `{ status, user, loggedOut, login, logout, reload }`. `reload()` làm mới token và tải lại user (dùng sau khi shop được duyệt để nhận role SELLER).
  - `api<T>(path, { method, body, query, anonymous, headers })` trả phần `data`; `apiRaw<T>` trả nguyên thân (`{ data, meta }`); lỗi ném `ApiError { status, code, message }`; `errorMessage(err)` để hiển thị. Body là `FormData` thì gửi multipart.
  - `<RequireRole roles={[...]} fallback={...}>` bọc trang cần đăng nhập.
- Layout `/seller`, `/admin` bọc `RequireRole` trong `<Suspense>` (đọc `usePathname`), nếu không trang có tham số `[id]` không build được.
- Next.js giữ trang cũ (Activity) khi chuyển trang: form tạo mới phải tự xóa dữ liệu sau khi lưu.
- Phân quyền giao diện: layout `/seller` chỉ cho SELLER (chưa có shop / shop chưa ACTIVE → hướng sang trang đăng ký / trạng thái shop), layout `/admin` chỉ cho ADMIN. Backend vẫn là lớp kiểm tra quyền thật.

### 4.4 Quy ước code
- Dùng chung giữa Kênh người bán và Trang quản trị: `src/components/dashboard/` (tiêu đề trang, ô số liệu, phân trang, hộp xác nhận kèm ô lý do, thanh lọc tab + tìm kiếm) và `src/components/dashboard/vouchers/` (quản lý voucher, `scope="shop" | "platform"` quyết định API và chữ hiển thị).
- Cấu trúc: trang chủ `src/app/page.tsx` (tự bọc `ShopFrame`); `src/app/(shop)/...` (người mua, layout có header / footer); `src/app/(auth)/...`; `src/app/seller/...`, `src/app/admin/...` (layout có `RequireRole` + `DashboardShell`, menu ở `components/seller/seller-nav.ts`, `components/admin/admin-nav.ts`); `src/lib/api/<mô-đun>.ts` (hàm gọi API + kiểu dữ liệu); `src/lib/format.ts` (tiền, ngày, số đếm, điểm sao); `src/lib/server/public-api.ts` (Server Component gọi API công khai: `getPublic` 404 → `notFound()`, `tryGetPublic` lỗi → null); `src/lib/api/catalog-types.ts` (kiểu dữ liệu sản phẩm, shop, voucher, đánh giá); `src/components/catalog/` (thẻ sản phẩm, voucher, phân trang bằng link); `src/components/form/form-field.tsx` (nhãn + lỗi cho ô nhập).
- Trang có `useSearchParams` thì `page.tsx` (Server Component) bọc form client trong `<Suspense>` (bắt buộc với Cache Components).
- Kiểm tra trước khi xong: `yarn typecheck`, `yarn lint`, `yarn build`.
- Trang công khai (trang chủ, danh mục, tìm kiếm, sản phẩm, shop): Server Component lấy dữ liệu, phần tương tác (chọn SKU, thêm giỏ) là Client Component. Trang sau đăng nhập: Client Component + TanStack Query, sau thao tác thì `invalidateQueries`.
- Trạng thái lọc / trang / tab đặt trên URL (`searchParams`) để tải lại không mất.
- Mọi nút gửi: khóa khi đang gửi, hiện lỗi `message` từ backend, xác nhận trước thao tác không đảo ngược (hủy đơn, xóa, cấm, từ chối).
- Mỗi danh sách có trạng thái đang tải (skeleton), rỗng, lỗi.
- Giao diện đáp ứng (mobile trước), tương phản đủ, có `label` cho input.

## 5. Danh sách trang

**Chung / xác thực:** `/login`, `/register`, `/verify-email` (nhập OTP, gửi lại sau 60 giây), `/forgot-password`, `/reset-password`, header (tìm kiếm, danh mục, giỏ có số lượng, menu tài khoản theo vai trò), footer, trang 404.

**Người mua:**
- `/` trang chủ: danh mục, sản phẩm mới, bán chạy, voucher sàn (dùng lại `GET /products` với `sort`, không có API riêng; không làm banner do sàn chọn).
- `/products?q=&category=&min_price=&max_price=&min_rating=&sort=&page=`: tìm kiếm, lọc (danh mục gồm cả danh mục con, khoảng giá, số sao), sắp xếp (Mới nhất, Bán chạy, Giá tăng / giảm), phân trang. Không lọc size / màu (backend không hỗ trợ).
- `/products/[id]`: ảnh, breadcrumb, chọn màu / size → SKU (giá, tồn kho, ảnh SKU; tổ hợp hết hàng bị khóa), số lượng, thêm vào giỏ / mua ngay (thêm giỏ rồi sang `/cart`), voucher shop + sàn (sao chép mã), bảng thông số (`attributes`), mô tả, đánh giá (tóm tắt sao, lọc theo sao / có ảnh), thông tin shop, sản phẩm khác của shop.
- `/shops/[slug]?tab=&q=&sort=&page=`: ảnh bìa, logo, badge "Đã được sàn duyệt", thống kê (điểm đánh giá, số sản phẩm, đã bán, ngày tham gia), voucher shop, sản phẩm nổi bật, tab (Tất cả + danh mục shop + Hồ sơ shop), tìm trong shop, sắp xếp, phân trang. Không có theo dõi / chat.
- `/cart`: gom theo shop, chọn món, đổi số lượng / biến thể, xóa, món không khả dụng.
- `/checkout`: người nhận, phương thức thanh toán, chọn / nhập voucher sàn và voucher từng shop, gọi preview mỗi khi đổi, đặt hàng (Idempotency-Key), VNPAY thì chuyển sang VNPay.
- `/payment/vnpay-return`: kết quả thanh toán (mục 3.4).
- `/orders` (tab theo trạng thái), `/orders/[id]` (đơn tổng + các đơn con, đếm ngược hạn thanh toán, thanh toán lại, hủy, đã nhận hàng, trạng thái hoàn tiền, mã vận đơn).
- `/account`: thông tin tài khoản; mục "Mở shop" (`/open-shop`: đăng ký, xem trạng thái, sửa hồ sơ bị từ chối).
- `/reviews`: đánh giá sản phẩm đã mua (dòng hàng của đơn con hoàn tất, mỗi dòng 1 lần, tối đa 5 ảnh, không sửa).

**Quản trị (`/admin`, cùng bố cục thanh bên):** tổng quan (shop chờ duyệt, hoàn tiền chờ duyệt, hoàn tiền lỗi, lệnh rút chờ xử lý), `/admin/shops`, `/admin/categories`, `/admin/products`, `/admin/orders` (+ `/[id]`), `/admin/vouchers`, `/admin/withdrawals`, `/admin/reviews`. Không có trang quản lý người dùng vì backend chưa có API.

**Người bán (`/seller`, bố cục có thanh bên):** tổng quan (số dư, đơn chờ xác nhận), `/seller/orders` (tab trạng thái; xác nhận, hủy có lý do, giao hàng), `/seller/orders/[id]`, `/seller/products` (+ `/new`, `/[id]`: ảnh, SKU, danh mục sàn cấp cuối, danh mục shop, ẩn / hiện, nổi bật, xóa), `/seller/shop-categories`, `/seller/vouchers` (+ tạo / sửa theo quy tắc sửa), `/seller/wallet` (số dư, lịch sử bút toán, rút tiền, danh sách lệnh, hủy lệnh), `/seller/settings` (sửa shop, đổi ngân hàng).

**Admin (`/admin`, bố cục có thanh bên):** `/admin/shops` (lọc trạng thái, duyệt / từ chối / khóa / mở khóa), `/admin/categories` (cây 3 cấp, hoa hồng), `/admin/products` (cấm / gỡ cấm), `/admin/orders` (+ chi tiết: thanh toán, hoàn tiền; duyệt / từ chối / thử lại hoàn tiền), `/admin/vouchers`, `/admin/withdrawals` (đã chuyển khoản / từ chối).

## 6. Kế hoạch nhánh

| Nhánh | Ngày | Nội dung |
|---|---|---|
| `feature/auth` | 10–11/12 | **Đã viết** (chờ merge): cấu hình (cổng 3001, rewrites, `.env.example`), hàm gọi API + làm mới token, route handler phiên, AuthProvider, QueryProvider, Toaster, giao diện Stitch, 3 bố cục, header / footer, đăng ký (bắt buộc số điện thoại, đồng ý điều khoản), OTP, đăng nhập (ghi nhớ đăng nhập), quên / đặt lại mật khẩu, đăng xuất, chặn theo vai trò, trang tài khoản. Cần backend `feature/forgot-password` |
| `feature/catalog` | 12/12 | **Đã viết**: trang chủ (danh mục kèm ảnh sản phẩm bán chạy nhất, voucher sàn, hàng mới về, bán chạy), `/products`, `/products/[id]` (kèm đánh giá), `/shops/[slug]`, số lượng giỏ trên header. Cần backend `feature/reviews` |
| `feature/checkout` | 12–13/12 | **Đã viết**: `/cart` (chọn món, đổi số lượng / phân loại, xóa; "Mua ngay" chọn sẵn món vừa thêm qua `?select=`), `/checkout?items=` (người nhận, nhớ địa chỉ lần trước trên trình duyệt, voucher sàn + từng shop kiểm qua preview, COD / VNPay, Idempotency-Key một lần mỗi lần mở trang), `/payment/vnpay-return` (xác minh chữ ký, chờ IPN), `/orders` (tab trạng thái), `/orders/[id]` (đếm ngược, thanh toán lại, hủy, đã nhận hàng, hoàn tiền, mã vận đơn), `/reviews` (chờ đánh giá / đã đánh giá, viết đánh giá kèm tối đa 5 ảnh), `/open-shop`. Backend cần `VNP_RETURN_URL=http://localhost:3001/payment/vnpay-return` |
| `feature/seller` | 12/12 | **Đã viết**: `/seller` (việc cần xử lý, số dư, bán chạy, đơn chờ xác nhận), `/seller/products` (+ `/new` tạo biến thể theo màu × size, `/[id]` sửa thông tin / ảnh / biến thể), `/seller/shop-categories` (thêm, đổi tên, ẩn, sắp xếp, gắn sản phẩm), `/seller/orders` (+ `/[id]`), `/seller/vouchers`, `/seller/wallet`, `/seller/settings` (logo, ảnh bìa, đổi ngân hàng bằng OTP). Gọi API qua `src/lib/api/seller.ts`; khóa truy vấn trong `src/lib/seller-queries.ts` |
| `feature/admin` | 12/12 | **Đã viết**: `/admin` (việc cần xử lý, shop chờ duyệt, lệnh rút chờ chuyển khoản), `/admin/shops` (duyệt, từ chối, khóa, mở khóa, hồ sơ đầy đủ), `/admin/categories` (cây 3 cấp, hoa hồng), `/admin/products` (cấm, gỡ cấm, lọc theo shop), `/admin/orders` (+ `/[id]`: tiền, hoa hồng, duyệt / từ chối / gọi lại hoàn tiền), `/admin/vouchers`, `/admin/withdrawals` (đánh dấu đã chuyển khoản, từ chối), `/admin/reviews` (ẩn, hiện lại). Gọi API qua `src/lib/api/admin.ts`; khóa truy vấn trong `src/lib/admin-queries.ts` |
| (sửa lỗi) | 17/12 | Chạy toàn luồng, sửa lỗi, cập nhật README |

Mỗi nhánh xong: Vinh tạo PR, merge, `git pull` trên `main`, rồi mới tạo nhánh sau.

## 7. Thiết lập ban đầu (đã làm xong)

```powershell
cd D:\projects_thuctap
npx create-next-app@16.5.1 ecomerce_fashion_frontend --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-yarn --yes --no-agent-feedback
cd ecomerce_fashion_frontend
npx shadcn@latest init -d
npx shadcn@latest add button input label textarea card badge separator skeleton dialog alert-dialog sheet dropdown-menu select tabs table sonner avatar checkbox radio-group switch tooltip popover breadcrumb pagination input-otp scroll-area alert
yarn add @tanstack/react-query react-hook-form @hookform/resolvers zod
git add -A
git commit -m "Cai shadcn/ui va thu vien"
git remote add origin https://github.com/<tai-khoan>/ecomerce_fashion_frontend.git
git push -u origin main
git switch -c feature/auth
```

Sau `feature/auth` có thêm gói phông (`@fontsource-variable/plus-jakarta-sans`, `@fontsource-variable/bricolage-grotesque`) → chạy `yarn install` sau khi pull.

Biến môi trường frontend (`.env.local`, Vinh tự tạo từ `.env.example`): `BACKEND_URL=http://localhost:3000`.

Thay đổi `.env` backend để thử VNPay với frontend (Vinh tự sửa, rồi khởi động lại backend):
`VNP_RETURN_URL=http://localhost:3001/payment/vnpay-return`

## 8. Kiểm thử và demo

- Chạy backend (`docker compose up -d` cho PostgreSQL + Redis nếu cần, `yarn dev`) rồi frontend (`yarn dev`).
- Tài khoản admin tạo bằng `prisma/seed.ts` của backend. OTP gửi qua email thật.
- Luồng demo đầy đủ: đăng ký → OTP → mở shop → admin duyệt → người bán tạo sản phẩm, voucher → người mua thêm giỏ, áp voucher, đặt COD và VNPay → người bán xác nhận, giao hàng → gửi webhook DELIVERED / FAILED bằng Postman (`shipping-tests`) → người mua "Đã nhận hàng" → ví người bán tạm giữ → khả dụng → rút tiền → admin "đã chuyển khoản".
- IPN VNPay không tới được máy local; muốn thử thật dùng đường hầm (cloudflared) hoặc giả lập IPN bằng Postman (`payments-tests`).
- Collection Postman của backend nằm trong dự án (thư mục `postman/` của repo backend).

## 9. Ngoài phạm vi (hướng phát triển, không làm)

Sổ địa chỉ, trả hàng sau khi giao, GHN thật, voucher freeship, chat, đánh giá sản phẩm, banner do sàn chọn, hồ sơ kinh doanh / eKYC, đa ngôn ngữ, nhật ký admin.
