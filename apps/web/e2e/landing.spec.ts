import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("public landing page", () => {
  test("renders the guest planning journey", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "Design the room, seat every guest" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Try a room without an account" }),
    ).toBeVisible();
    const pageNavigation = page.getByRole("navigation", { name: "On this page" });
    if ((page.viewportSize()?.width ?? 0) >= 768) {
      await expect(pageNavigation).toBeVisible();
    } else {
      await expect(pageNavigation).toBeHidden();
    }
    await expect(page.getByText("The rooms and guests on this page are examples.")).toBeVisible();
  });

  test("keeps the guest path usable on a phone viewport", async ({ page }) => {
    await page.goto("/");

    const guestLink = page.getByRole("link", { name: "Try a room without an account" });
    await expect(guestLink).toBeVisible();
    await guestLink.click();
    await expect(page).toHaveURL(/#room$/);
  });

  test("has no serious automated accessibility violations", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/");

    const lightResults = await new AxeBuilder({ page }).analyze();
    expect(lightResults.violations).toEqual([]);

    await page.emulateMedia({ colorScheme: "dark" });
    await page.reload();
    const darkResults = await new AxeBuilder({ page }).analyze();
    expect(darkResults.violations).toEqual([]);
  });
});
