import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Automated checks catch roughly a third of accessibility problems. They do not replace a keyboard and screen reader pass.
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const [name, viewport] of [["desktop", { width: 1440, height: 900 }], ["phone", { width: 390, height: 844 }]] as const) {
  test.describe(name, () => {
    test.use({ viewport, reducedMotion: "reduce" });

    test("has no WCAG A or AA violations that axe can detect", async ({ page }) => {
      await page.goto("/");
      await page.locator("details summary").first().click(); // open a table twin so its markup is checked too
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      const summary = violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s), e.g. ${v.nodes[0].target.join(" ")}`);
      expect(summary).toEqual([]);
    });
  });
}
