import { createHmac, randomInt } from "node:crypto";
import { expect, test } from "@playwright/test";
import { BUYERS, buyNow, fillReceiver, findProductInStock, login } from "./helpers";

test.describe("Đặt hàng", () => {
  test("đặt hàng thanh toán khi nhận hàng (COD)", async ({ page, request }) => {
    const product = await findProductInStock(request);
    await login(page, BUYERS.cod);
    await buyNow(page, product);
    await fillReceiver(page);

    // Số tiền hiển thị lấy từ API xem trước đơn; đơn tạo ra phải có đúng tổng đó
    const total = (await page.getByText("Tổng thanh toán").locator("xpath=following-sibling::dd").innerText()).trim();
    await page.getByRole("button", { name: "Đặt hàng", exact: true }).click();

    await page.waitForURL(/\/orders\/\d+$/);
    await expect(page.getByText("Đặt hàng thành công")).toBeVisible();
    await expect(page.getByText("Chờ xác nhận").first()).toBeVisible();
    await expect(page.getByText(total).first()).toBeVisible();

    // Món đã đặt được bỏ khỏi giỏ
    await page.goto("/cart");
    await expect(page.getByRole("button", { name: "Mua hàng (1)" })).toHaveCount(0);
  });
});

// ---------------- VNPay ----------------
// Không gọi cổng VNPay thật: chặn trang thanh toán của VNPay, rồi tự ký kết quả bằng cùng VNP_HASH_SECRET với backend
// để giả lập hai việc VNPay làm sau khi khách trả tiền: gọi IPN về backend và đưa trình duyệt về trang kết quả.
const VNP_SECRET = process.env.VNP_HASH_SECRET;
const encode = (v: string) => encodeURIComponent(v).replace(/%20/g, "+");
const signedQuery = (params: Record<string, string>) => {
  const data = Object.keys(params)
    .sort()
    .map((k) => `${encode(k)}=${encode(params[k])}`)
    .join("&");
  const hash = createHmac("sha512", VNP_SECRET!).update(Buffer.from(data, "utf-8")).digest("hex");
  return `${data}&vnp_SecureHash=${hash}`;
};
const vnpDate = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().replace(/[-:T]/g, "").slice(0, 14);

test.describe("Thanh toán VNPay", () => {
  test.skip(!VNP_SECRET, "Cần biến VNP_HASH_SECRET giống backend để ký kết quả thanh toán giả lập");

  test("đặt hàng VNPay, nhận IPN thành công, trang kết quả báo đã thanh toán", async ({ page, request }) => {
    const product = await findProductInStock(request);
    await login(page, BUYERS.vnpay);
    await buyNow(page, product);
    await fillReceiver(page);

    let paymentUrl = "";
    await page.route(/https:\/\/sandbox\.vnpayment\.vn\/.*/, (route) => {
      paymentUrl = route.request().url();
      return route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: "<meta charset=\"utf-8\"><h1>Trang VNPay giả lập</h1>" });
    });

    await page.getByRole("radio", { name: /VNPay/ }).check();
    await page.getByRole("button", { name: "Đặt hàng và thanh toán VNPay" }).click();
    await expect(page.getByRole("heading", { name: "Trang VNPay giả lập" })).toBeVisible();

    const sent = Object.fromEntries(new URL(paymentUrl).searchParams);
    expect(sent.vnp_Command).toBe("pay");
    expect(Number(sent.vnp_Amount)).toBeGreaterThan(0);

    const query = signedQuery({
      vnp_TmnCode: sent.vnp_TmnCode,
      vnp_TxnRef: sent.vnp_TxnRef,
      vnp_Amount: sent.vnp_Amount,
      vnp_OrderInfo: sent.vnp_OrderInfo,
      vnp_ResponseCode: "00",
      vnp_TransactionStatus: "00",
      vnp_TransactionNo: String(randomInt(10_000_000, 99_999_999)),
      vnp_BankCode: "NCB",
      vnp_CardType: "ATM",
      vnp_PayDate: vnpDate(new Date()),
    });

    // 1. Máy chủ VNPay gọi IPN về backend
    const ipn = await request.get(`/api/v1/payments/vnpay/ipn?${query}`);
    expect(await ipn.json()).toMatchObject({ RspCode: "00" });

    // Gọi lại IPN lần nữa (VNPay có thể gửi lặp): không ghi nhận thanh toán hai lần
    const again = await request.get(`/api/v1/payments/vnpay/ipn?${query}`);
    expect(await again.json()).toMatchObject({ RspCode: "02" });

    // 2. Trình duyệt được đưa về trang kết quả
    await page.unroute(/https:\/\/sandbox\.vnpayment\.vn\/.*/);
    await page.goto(`/payment/vnpay-return?${query}`);
    await expect(page.getByRole("heading", { name: "Thanh toán thành công" })).toBeVisible();

    // Nút "Xem đơn hàng" là thẻ <a> nhưng mang role="button" (Button của Base UI)
    await page.getByText("Xem đơn hàng", { exact: true }).click();
    await page.waitForURL(/\/orders\/\d+$/);
    await expect(page.getByText("Chờ xác nhận").first()).toBeVisible();
  });

  test("chữ ký sai thì trang kết quả không công nhận thanh toán", async ({ page }) => {
    await login(page, BUYERS.vnpay);
    const query = signedQuery({ vnp_TxnRef: "KHONGTONTAI", vnp_Amount: "100000", vnp_ResponseCode: "00", vnp_TransactionStatus: "00" });
    await page.goto(`/payment/vnpay-return?${query.replace(/vnp_Amount=100000/, "vnp_Amount=1")}`);
    await expect(page.getByRole("heading", { name: "Không xác minh được kết quả" })).toBeVisible();
  });
});
