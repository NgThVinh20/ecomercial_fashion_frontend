import { expect, test } from "@playwright/test";
import { BUYERS, DEMO_PASSWORD, login } from "./helpers";

test.describe("Đăng nhập", () => {
  test("sai mật khẩu thì báo lỗi và ở lại trang đăng nhập", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(BUYERS.auth);
    await page.getByLabel("Mật khẩu", { exact: true }).fill("SaiMatKhau@123");
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page.getByText(/không đúng/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("trang cần đăng nhập chuyển về trang đăng nhập, đăng nhập xong quay lại đúng trang", async ({ page }) => {
    await page.goto("/orders");
    await page.waitForURL(/\/login\?next=%2Forders/);
    await page.getByLabel("Email").fill(BUYERS.auth);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(DEMO_PASSWORD);
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await page.waitForURL(/\/orders$/);
    await expect(page.getByRole("heading", { name: "Đơn mua" })).toBeVisible();
  });

  test("đăng nhập, tải lại trang vẫn giữ phiên, đăng xuất thì mất phiên", async ({ page, context }) => {
    await login(page, BUYERS.auth);
    const account = page.getByRole("button", { name: /^Tài khoản / });
    await expect(account).toBeVisible();

    // refresh token nằm trong cookie httpOnly: JavaScript trên trang không đọc được
    const cookie = (await context.cookies()).find((c) => c.name === "fm_rt");
    expect(cookie?.httpOnly).toBe(true);
    expect(await page.evaluate(() => document.cookie)).not.toContain("fm_rt");

    // Access token chỉ nằm trong bộ nhớ: tải lại trang thì làm mới phiên bằng cookie
    await page.reload();
    await expect(account).toBeVisible();

    await account.click();
    await page.getByRole("menuitem", { name: "Đăng xuất" }).click();
    // Chờ đăng xuất xong (chân trang luôn có link "Đăng nhập" nên không dùng link đó để chờ)
    await expect(page.getByText("Đã đăng xuất")).toBeVisible();
    await expect(account).toHaveCount(0);
    await expect.poll(async () => (await context.cookies()).some((c) => c.name === "fm_rt")).toBe(false);
  });
});
