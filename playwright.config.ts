import { defineConfig, devices } from "@playwright/test";
const baseURL=process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:8080";
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"],["html",{open:"never"}]],
  use: {baseURL,trace:"retain-on-failure",screenshot:"only-on-failure"},
  webServer: process.env.PLAYWRIGHT_BASE_URL?undefined:{command:"npm run preview -- --host 127.0.0.1 --port 8080",url:baseURL,reuseExistingServer:!process.env.CI,timeout:60000},
  projects: [
    {name:"desktop-chromium",use:{...devices["Desktop Chrome"]}},
    {name:"mobile-chromium",use:{...devices["Pixel 7"]}}
  ],
});
