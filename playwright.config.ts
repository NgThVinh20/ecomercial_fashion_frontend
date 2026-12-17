import { defineConfig, devices } from "@playwright/test";

// Kiểm thử giao diện đầu cuối (E2E): chạy trên trình duyệt thật, gọi backend thật.
// Cần sẵn: backend (cổng 3000) có dữ liệu mẫu `yarn seed:demo` và frontend (cổng 3001) đang chạy.
// Xem e2e/README.md.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1, // các bài dùng chung dữ liệu mẫu, chạy lần lượt cho ổn định
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3001",
    locale: "vi-VN",
    timezoneId: "Asia/Ho_Chi_Minh",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
