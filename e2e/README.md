# Kiểm thử E2E (Playwright)

Các bài kiểm thử chạy trên trình duyệt thật, gọi backend thật:

| Tệp | Nội dung |
|---|---|
| `auth.spec.ts` | Sai mật khẩu; trang cần đăng nhập chuyển về trang đăng nhập rồi quay lại đúng trang; giữ phiên khi tải lại (refresh token trong cookie httpOnly); đăng xuất |
| `checkout.spec.ts` | Đặt hàng COD từ trang sản phẩm đến chi tiết đơn; đặt hàng VNPay với IPN và trang kết quả giả lập (kể cả IPN gửi lặp); chữ ký sai bị từ chối |

Không gọi cổng VNPay thật: bài kiểm thử chặn trang thanh toán của VNPay, rồi tự ký kết quả bằng cùng `VNP_HASH_SECRET` với backend để giả lập IPN và trang trả về.

## Chạy trên máy

1. Backend: chạy PostgreSQL, Redis, nạp dữ liệu mẫu (`yarn seed:demo`, mật khẩu các tài khoản mẫu `Demo@2026`) rồi `yarn dev`.
2. Frontend: `yarn build` rồi `yarn start` (hoặc `yarn dev`).
3. Lần đầu cài trình duyệt: `yarn playwright install chromium`.
4. Chạy: `yarn test:e2e`. Thêm `--headed` để xem trình duyệt, `--ui` để chạy từng bài.

yarn test:e2e --headed 
yarn test:e2e --ui
yarn test:e2e --debug

Bài VNPay chỉ chạy khi có biến `VNP_HASH_SECRET` giống backend, nếu không sẽ được bỏ qua. Trên PowerShell:

```
$env:VNP_HASH_SECRET="<giá trị VNP_HASH_SECRET trong .env của backend>"; yarn test:e2e
```

Các bài đặt hàng tạo đơn thật trong cơ sở dữ liệu đang dùng, nên chỉ chạy trên dữ liệu mẫu, không chạy trên dữ liệu thật.

Dữ liệu mẫu tạo với `FAKE_UPLOAD=1` giữ link ảnh Unsplash; khi đó chạy frontend với `E2E_ALLOW_UNSPLASH=1` để Next.js cho phép hiển thị ảnh từ images.unsplash.com.

## Trong CI

`.github/workflows/ci.yml` dựng PostgreSQL, Redis, lấy mã backend từ repo `NgThVinh20/ecommerce_fashion_website`, nạp dữ liệu mẫu, chạy cả hai ứng dụng rồi chạy các bài trên. Khi có bài lỗi, báo cáo Playwright, ảnh chụp và log được lưu ở mục Artifacts của lần chạy.

