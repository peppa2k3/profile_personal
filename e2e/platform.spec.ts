import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.beforeAll(() => {
  if (
    process.env.E2E_DISPOSABLE !== "true" ||
    !/^http:\/\/(localhost|127\.0\.0\.1):3000$/.test(process.env.SITE_URL || "")
  )
    throw Error("Disposable local database required");
});
test("Public pages and mobile navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByRole("link", { name: "Kho tệp" }).click();
  await expect(page).toHaveURL(/files$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/login$/);
});
test("Inbox, drafts, publication, private files and link revocation", async ({
  page,
  request,
}) => {
  const slug = "test-" + randomUUID();
  await page.goto("/contact");
  await page.getByLabel("Tên của bạn").fill("Test");
  await page.getByLabel("Email").fill("hello@example.com");
  await page.getByLabel("Tin nhắn").fill(slug);
  await page.getByText("Gửi tin nhắn", { exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Đã gửi");
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(process.env.OWNER_EMAIL!);
  await page.getByLabel("Mật khẩu").fill(process.env.OWNER_PASSWORD!);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByText("Lưu hồ sơ")).toBeVisible();
  await page.getByText("Hộp thư").click();
  await expect(page.getByText(slug)).toBeVisible();
  page.on("dialog", (d) => d.accept());
  await page
    .locator("article")
    .filter({ hasText: slug })
    .getByText("Xóa")
    .click();
  await expect(page.getByText(slug)).toHaveCount(0);
  await page.getByText("Nội dung", { exact: true }).click();
  await page.getByText("+ Tạo nội dung").click();
  const editor = page.locator("details[open] form").first();
  await editor.locator("select").selectOption("blog");
  for (const name of ["title", "slug", "tag", "summary", "body"])
    await editor
      .locator("[name=" + name + "]")
      .fill(name === "tag" ? "IT" : slug);
  await editor.getByText("Lưu nội dung").click();
  const item = page.locator("details").filter({ hasText: slug });
  await expect(item.locator("summary")).toContainText("Nháp");
  expect((await request.get("/sitemap.xml")).status()).toBe(200);
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain(slug);
  expect(await (await request.get("/blog/" + slug)).text()).not.toContain(
    "<h1>" + slug + "</h1>",
  );
  if (!(await item.locator("input[type=checkbox]").isVisible()))
    await item.locator("summary").click();
  await item.locator("input[type=checkbox]").check();
  await item.getByText("Lưu nội dung").click();
  await expect(item.locator("summary")).toContainText("Công khai");
  expect(await (await request.get("/sitemap.xml")).text()).toContain(slug);
  expect(await (await request.get("/blog/" + slug)).text()).toContain(
    "<h1>" + slug + "</h1>",
  );
  await item.locator("summary").click();
  await item.getByText("Xóa").click();
  await expect(item).toHaveCount(0);
  await page.getByText("Tệp & CV").click();
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: slug + ".txt",
      mimeType: "text/plain",
      buffer: Buffer.from(slug),
    });
  await page.getByRole("button", { name: "Tải lên", exact: true }).click();
  const file = page.locator("article").filter({ hasText: slug });
  await expect(file).toContainText("Riêng tư");
  const href = await file.locator("a").getAttribute("href");
  expect((await request.get(href!.replace("/admin", ""))).status()).toBe(404);
  await file.getByText("Tạo link 24 giờ").click();
  const url = await file.locator("input[readonly]").inputValue();
  expect(await (await request.get(url)).text()).toBe(slug);
  await file.getByText("Thu hồi link").click();
  await expect.poll(async () => (await request.get(url)).status()).toBe(404);
  await file.getByText("Xóa").click();
  await expect(file).toHaveCount(0);
  await page.getByText("Đăng xuất").click();
  await expect(page).toHaveURL(/login$/);
});

test("Profile edits and CV visibility follow owner settings", async ({
  page,
  request,
}) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(process.env.OWNER_EMAIL!);
  await page.getByLabel("Mật khẩu").fill(process.env.OWNER_PASSWORD!);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  const role = page.getByLabel("Chuyên môn");
  const old = await role.inputValue();
  const name = randomUUID();
  await role.fill(name);
  await page.getByText("Lưu hồ sơ").click();
  await expect
    .poll(async () => await (await request.get("/")).text())
    .toContain(name);
  await role.fill(old);
  await page.getByText("Lưu hồ sơ").click();
  await expect
    .poll(async () => await (await request.get("/")).text())
    .not.toContain(name);
  await page.getByText("Tệp & CV").click();
  const sample = "%PDF-1.4\n%%EOF";
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: name + ".pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(sample),
    });
  await page.getByRole("button", { name: "Tải lên", exact: true }).click();
  const file = page.locator("article").filter({ hasText: name });
  await expect(file).toContainText("Riêng tư");
  const path = (await file.locator("a").getAttribute("href"))!.replace(
    "/admin",
    "",
  );
  await file.getByText("Dùng làm CV công khai").click();
  await expect(file.getByText("Chuyển về riêng tư")).toBeVisible();
  expect(await (await request.get("/")).text()).toContain(path);
  expect(await (await request.get(path)).text()).toBe(sample);
  await file.getByText("Chuyển về riêng tư").click();
  await expect(file).toContainText("Riêng tư");
  expect((await request.get(path)).status()).toBe(404);
  expect(await (await request.get("/")).text()).not.toContain(path);
  page.once("dialog", (dialog) => dialog.accept());
  await file.getByText("Xóa").click();
  await expect(file).toHaveCount(0);
});
