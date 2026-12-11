/**
 * Fill a controlled MUI/React input so onChange updates component state.
 * @param {import('@playwright/test').Locator} locator
 * @param {string} value
 */
async function fillControlledInput(locator, value) {
  await locator.click();
  await locator.fill("");
  await locator.pressSequentially(value, { delay: 15 });
}

/**
 * Sign in through the landing form.
 * @param {import('@playwright/test').Page} page
 * @param {{ email: string, password: string }} credentials
 */
async function signIn(page, { email, password }) {
  await page.goto("/");
  await fillControlledInput(page.locator("#email"), email);
  await fillControlledInput(page.locator("#password"), password);
  await page.getByRole("button", { name: /^sign in$/i }).click();
  await page.waitForURL(/\/(feed|survey)/, { timeout: 45_000 });
}

module.exports = { signIn, fillControlledInput };
