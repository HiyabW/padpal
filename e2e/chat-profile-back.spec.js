const { test, expect } = require("@playwright/test");
const { signIn } = require("./helpers/auth");
const { installMockApi } = require("./helpers/mockApi");

test.describe("chat → view profile → back", () => {
  test.beforeEach(async ({ page }) => {
    await installMockApi(page);
  });

  test("returns to the same thread after View Profile back", async ({
    page,
  }) => {
    await signIn(page, {
      email: "e2e@example.com",
      password: "password",
    });

    await page.getByRole("button", { name: "Chat" }).click();
    await page.waitForURL(/\/chat/);

    const isabel = page.locator(".ChatPreview", { hasText: "Isabel" });
    await expect(isabel).toBeVisible();
    await isabel.click();

    await expect(page).toHaveURL(/\/chat\?user=aaaaaaaaaaaaaaaaaaaaaaaa/);
    await expect(page.locator(".ChatRoomHeader h1")).toHaveText("Isabel");

    await page.getByRole("button", { name: "Chat settings" }).click();
    await page.getByRole("menuitem", { name: "View Profile" }).click();

    await expect(page).toHaveURL(
      /\/viewProfile\?id=aaaaaaaaaaaaaaaaaaaaaaaa.*from=chat/
    );
    const back = page.locator(".viewProfilePage__back");
    await expect(back).toBeVisible();
    await back.click();

    await expect(page).toHaveURL(/\/chat\?user=aaaaaaaaaaaaaaaaaaaaaaaa/);
    await expect(page.locator(".ChatRoomHeader h1")).toHaveText("Isabel");
  });

  test("does not restore a previous thread after opening another profile", async ({
    page,
  }) => {
    await signIn(page, {
      email: "e2e@example.com",
      password: "password",
    });
    await page.getByRole("button", { name: "Chat" }).click();
    await page.waitForURL(/\/chat/);

    await page.locator(".ChatPreview", { hasText: "Alice" }).click();
    await expect(page.locator(".ChatRoomHeader h1")).toHaveText("Alice");

    await page.locator(".ChatPreview", { hasText: "Isabel" }).click();
    await expect(page).toHaveURL(/\/chat\?user=aaaaaaaaaaaaaaaaaaaaaaaa/);
    await expect(page.locator(".ChatRoomHeader h1")).toHaveText("Isabel");

    await page.getByRole("button", { name: "Chat settings" }).click();
    await page.getByRole("menuitem", { name: "View Profile" }).click();
    await expect(page).toHaveURL(/\/viewProfile\?id=aaaaaaaaaaaaaaaaaaaaaaaa/);
    await page.locator(".viewProfilePage__back").click();

    await expect(page).toHaveURL(/\/chat\?user=aaaaaaaaaaaaaaaaaaaaaaaa/);
    await expect(page.locator(".ChatRoomHeader h1")).toHaveText("Isabel");
    await expect(page.locator(".ChatRoomHeader h1")).not.toHaveText("Alice");
  });
});
