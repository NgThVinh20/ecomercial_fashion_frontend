import { expect, type APIRequestContext, type Page } from "@playwright/test";

// Tài khoản của dữ liệu mẫu (backend: yarn seed:demo). Mỗi bài dùng một khách riêng để giỏ hàng không lẫn nhau.
export const DEMO_PASSWORD = process.env.E2E_PASSWORD ?? "Demo@2026";
export const BUYERS = {
  auth: "khach-an@fmtlu.test",
  cod: "khach-binh@fmtlu.test",
  vnpay: "khach-chi@fmtlu.test",
};

export async function login(page: Page, email: string, next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page.getByText(/^Xin chào, /)).toBeVisible();
}

type Sku = { color: string | null; size: string | null; stock: number; is_active: boolean };

/** Tìm một sản phẩm còn hàng qua API công khai, trả về id và một biến thể còn hàng để chọn trên giao diện. */
export async function findProductInStock(request: APIRequestContext, skip: number[] = []) {
  const list = await request.get("/api/v1/products?limit=20&sort=best_selling");
  expect(list.ok()).toBeTruthy();
  const { data } = (await list.json()) as { data: { id_product: number }[] };
  for (const p of data) {
    if (skip.includes(p.id_product)) continue;
    const res = await request.get(`/api/v1/products/${p.id_product}`);
    if (!res.ok()) continue;
    const detail = (await res.json()).data as { skus: Sku[] };
    const sku = detail.skus.find((s) => s.is_active && s.stock >= 5);
    if (sku) return { id: p.id_product, color: sku.color, size: sku.size };
  }
  throw new Error("Không tìm thấy sản phẩm còn hàng trong dữ liệu mẫu");
}

/** Mở trang sản phẩm, chọn biến thể rồi bấm "Mua ngay" (sang giỏ, chỉ chọn sẵn món này) và "Mua hàng" (sang thanh toán). */
export async function buyNow(page: Page, product: { id: number; color: string | null; size: string | null }) {
  await page.goto(`/products/${product.id}`);
  await choose(page, "Màu sắc", product.color);
  await choose(page, "Kích cỡ", product.size);
  await page.getByRole("button", { name: "Mua ngay" }).click();
  await page.waitForURL(/\/cart\?select=\d+/);
  await page.getByRole("button", { name: "Mua hàng (1)" }).click();
  await page.waitForURL(/\/checkout\?items=\d+/);
  await expect(page.getByText("Tổng thanh toán")).toBeVisible();
}

/** Điền thông tin người nhận ở trang thanh toán (tên, số điện thoại có thể đã điền sẵn từ tài khoản). */
export async function fillReceiver(page: Page) {
  await page.getByLabel("Họ tên người nhận").fill("Khách Kiểm Thử");
  await page.getByLabel("Số điện thoại").fill("0912345678");
  await page.getByLabel("Địa chỉ nhận hàng").fill("12 Nguyễn Trãi, Thanh Xuân, Hà Nội");
}

/** Chọn một lựa chọn biến thể; bấm lại lựa chọn đang chọn sẽ bỏ chọn nên chỉ bấm khi chưa được chọn. */
async function choose(page: Page, group: string, value: string | null) {
  if (!value) return;
  const option = page.getByRole("radiogroup", { name: group }).getByRole("radio", { name: value, exact: true });
  if ((await option.getAttribute("aria-checked")) !== "true") await option.click();
  await expect(option).toHaveAttribute("aria-checked", "true");
}
