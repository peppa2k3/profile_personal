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
  await editor.locator("select[name=section]").selectOption("blog");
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
  await page.locator("input[type=file]").setInputFiles({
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
  await page.locator("input[type=file]").setInputFiles({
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
  const secondName = randomUUID() + ".pdf";
  await page.locator("input[type=file]").setInputFiles({
    name: secondName,
    mimeType: "application/pdf",
    buffer: Buffer.from(sample),
  });
  await page.getByRole("button", { name: "Tải lên", exact: true }).click();
  const second = page.locator("article").filter({ hasText: secondName });
  await second.getByText("Dùng làm CV công khai").click();
  await expect(second).toContainText("Chuyển về riêng tư");
  expect((await request.get(path)).status()).toBe(404);
  await page
    .locator(".version")
    .filter({ hasText: name })
    .getByText("Khôi phục CV")
    .click();
  await expect(file).toContainText("Chuyển về riêng tư");
  expect((await request.get(path)).status()).toBe(200);
  page.once("dialog", (d) => d.accept());
  await second.getByText("Xóa").click();
  await expect(second).toHaveCount(0);
  await file.getByText("Chuyển về riêng tư").click();
  await expect(file).toContainText("Riêng tư");
  expect((await request.get(path)).status()).toBe(404);
  expect(await (await request.get("/")).text()).not.toContain(path);
  page.once("dialog", (dialog) => dialog.accept());
  await file.getByText("Xóa").click();
  await expect(file).toHaveCount(0);
});

import { type Page } from "@playwright/test";
import { TOTP } from "otpauth";
import sharp from "sharp";
async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(process.env.OWNER_EMAIL!);
  await page.getByLabel("Mật khẩu").fill(process.env.OWNER_PASSWORD!);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
}
test("Images stay private until assigned and disappear on removal", async ({
  page,
  request,
}) => {
  await signIn(page);
  await page.getByRole("link", { name: "Thư viện ảnh" }).click();
  const label = randomUUID();
  const buffer = await sharp({
    create: { width: 100, height: 100, channels: 3, background: "orange" },
  })
    .png()
    .toBuffer();
  await page.getByLabel("Tên ảnh").fill(label);
  await page
    .locator("[name=photo]")
    .setInputFiles({ name: "test.png", mimeType: "image/png", buffer });
  await page.getByText("Thêm ảnh").click();
  const photo = page.locator("article").filter({ hasText: label });
  await expect(photo).toContainText("Riêng tư");
  const url = (await photo.locator("img").getAttribute("src"))!.replace(
    "/admin",
    "",
  );
  expect((await request.get(url)).status()).toBe(404);
  await page.getByText("Hồ sơ", { exact: true }).click();
  await page.locator("[name=avatar]").selectOption({ label });
  await page.getByText("Lưu hồ sơ").click();
  await expect.poll(async () => (await request.get(url)).status()).toBe(200);
  expect((await request.get(url)).headers()["content-type"]).toBe("image/webp");
  await page.getByRole("link", { name: "Thư viện ảnh" }).click();
  page.once("dialog", (d) => d.accept());
  await photo.getByText("Xóa").click();
  await expect(photo).toHaveCount(0);
  expect((await request.get(url)).status()).toBe(404);
});
test("TOTP enrollment, login challenge, recovery and disable", async ({
  page,
}) => {
  await signIn(page);
  await page.getByText("Bảo mật", { exact: true }).click();
  await page.getByLabel("Mật khẩu hiện tại").fill(process.env.OWNER_PASSWORD!);
  await page.getByText("Thiết lập xác thực").click();
  await expect(page.locator(".key")).toBeVisible();
  const secret = await page.locator(".key").innerText();
  const backup = await page.locator(".codes code").first().innerText();
  const totp = new TOTP({ secret });
  await page.locator("[name=code]").fill(totp.generate());
  await page.getByText("Xác nhận bật").click();
  await expect(page.getByText("Tắt xác thực hai bước")).toBeVisible();
  await page.getByText("Đăng xuất").click();
  await expect(page).toHaveURL(/login$/);
  await signIn(page);
  await expect(page).toHaveURL(/verify$/);
  const admin = await page.context().request.get("/admin");
  expect(admin.url()).toContain("/admin/login");
  await page.getByLabel("Dùng mã dự phòng").check();
  await page.getByLabel("Mã xác thực").fill(backup);
  await page.getByText("Xác minh", { exact: true }).click();
  await page.getByText("Bảo mật", { exact: true }).click();
  await page.getByLabel("Mật khẩu hiện tại").fill(process.env.OWNER_PASSWORD!);
  await page.getByText("Tắt xác thực hai bước").click();
  await expect(page.getByText("Thiết lập xác thực")).toBeVisible();
});

test("Autosave, preview, scheduling, search, history and draft isolation", async ({
  page,
  request,
}) => {
  await signIn(page);
  await page.getByText("Nội dung", { exact: true }).click();
  const slug = "cms-" + randomUUID();
  const create = page.locator("details").filter({ hasText: "+ Tạo nội dung" });
  await create.locator("summary").click();
  await create.locator("[name=section]").selectOption("blog");
  for (const [name, value] of Object.entries({
    title: slug,
    slug,
    summary: "example",
    tag: "Helpdesk",
    tags: "support, windows",
    body: "## Heading\n\n**Hello**\n\n```js\nconst msg = 1;\n```\n\n<script>bad()</script>",
    publishAt: "2099-01-01T10:00",
  })) {
    await create.locator("[name=" + name + "]").fill(value);
  }
  await create.getByText("Xem trước", { exact: true }).click();
  await expect(create.locator(".preview-content strong")).toHaveText("Hello");
  await expect(create.getByText("Đã tự lưu bản nháp")).toBeVisible();
  await page.reload();
  await create.locator("summary").click();
  await create.getByText("Mở bản tự lưu").click();
  await expect(create.locator("[name=title]")).toHaveValue(slug);
  await create.locator("[name=published]").check();
  await create.getByText("Lưu nội dung").click();
  const article = page.locator("details").filter({ hasText: slug });
  await expect(article.locator("summary")).toContainText("Hẹn đăng");
  for (const path of ["/", "/blog", "/blog?tag=support", "/sitemap.xml"])
    expect(await (await request.get(path)).text()).not.toContain(slug);
  await article.locator("summary").click();
  await article.locator("[name=publishAt]").fill("");
  await article.getByText("Lưu nội dung").click();
  await expect(article.locator("summary")).toContainText("Công khai");
  const view = await page.context().newPage();
  await view.goto("/blog?q=" + slug + "&category=Helpdesk&tag=windows");
  await view.getByText(slug, { exact: true }).click();
  await expect(view.locator(".markdown strong")).toHaveText("Hello");
  await expect(view.locator(".markdown code.hljs")).toBeVisible();
  await expect(view.locator(".markdown script")).toHaveCount(0);
  await view.goto("/blog?q=" + slug + "&tag=missing");
  await expect(view.getByText(slug, { exact: true })).toHaveCount(0);
  await view.close();
  await article.locator("summary").click();
  await article.locator("[name=body]").fill("private-edit");
  await expect(article.getByText("Đã tự lưu bản nháp")).toBeVisible();
  expect(await (await request.get("/blog/" + slug)).text()).not.toContain(
    "private-edit",
  );
  page.once("dialog", (d) => d.accept());
  await article.locator(".history select").selectOption("1");
  await expect(article.locator("[name=body]")).toHaveValue(/Heading/);
  await expect(article.locator("[name=published]")).not.toBeChecked();
  page.once("dialog", (d) => d.accept());
  await article.getByText("Xóa").click();
  await expect(article).toHaveCount(0);
});
