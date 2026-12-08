import { test, expect } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
for (const width of [1440, 390]) {
 for (const path of ["/", "/m2m", "/m-kulima", "/lipa", "/about", "/products", "/packages", "/crm/login", "/crm/preview"]) {
  test(`automated accessibility checks ${path} at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 })
    await page.goto(path)
    const heroCopy = page.locator(".hero-copy > p")
    if (await heroCopy.count()) await expect(heroCopy).toHaveCSS("opacity", "1")
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()
    expect(result.violations.map(v => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map(n => ({ html: n.html.slice(0, 220), summary: n.failureSummary })),
    }))).toEqual([])
  })
 }
}
