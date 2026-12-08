import { test, expect } from "@playwright/test"

test("desktop and mobile dock navigation open the next page at the top", async ({ page }) => {
  await page.goto("/")
  await page.evaluate(() => window.scrollTo({ top: 580, behavior: "instant" }))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Internet" }).click()
  await expect(page).toHaveURL(/\/m2m$/)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => window.scrollTo({ top: 580, behavior: "instant" }))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  await page.getByRole("button", { name: "Open menu" }).click()
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Company" }).click()
  await expect(page).toHaveURL(/\/about$/)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

test("body copy uses 10 pt and the dock retains its larger navigation labels", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Internet" })).toHaveCSS("font-size", "16px")
  await expect(page.locator(".site-footer .footer-columns p").first()).toHaveCSS("font-size", "13.3333px")
  await page.setViewportSize({ width: 320, height: 844 })
  await expect(page.locator(".dock-login span")).toHaveCSS("font-size", "16px")
  await page.getByRole("button", { name: "Open menu" }).click()
  await expect(page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Internet" })).toHaveCSS("font-size", "16px")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`Back to top restores keyboard focus (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })
    await page.goto("/")

    const button = page.getByRole("button", { name: "Back to top" })
    await expect(button).toBeHidden()
    await page.evaluate(() => window.scrollTo({ top: 1600, behavior: "instant" }))
    await expect(button).toBeVisible()
    await button.focus()
    await page.keyboard.press("Enter")

    await expect(page.getByRole("link", { name: "MEMA Holdings home" })).toBeFocused()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    await expect(button).toBeHidden()
  })
}

test("homepage solutions open the three business routes", async ({ page }) => {
  for (const [href,heading] of [["/m2m","Your world."],["/lipa","Every payment."],["/m-kulima","Stronger markets."]]) {
    await page.goto("/")
    await page.locator(`.solution-card[href="${href}"]`).click()
    await expect(page.getByRole("heading",{level:1})).toContainText(heading)
  }
})
test("router filter, shopping bag, quantities and promo persist", async ({ page }) => {
  await page.goto("/products")
  await page.getByRole("button", { name: "5G routers", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Vodacom GL738 4G Router" })).toHaveCount(0)
  await page.getByRole("button", { name: "All routers", exact: true }).click()
   await page.getByRole("button", { name: "Add to cart — Vodacom GL738 4G Router", exact: true }).click()
  await page.getByRole("link", { name: /Shopping bag,/ }).click()
  await expect(page.getByRole("heading", { name: "Vodacom GL738 4G Router" })).toBeVisible()
  await page.getByRole("button", { name: "Increase Vodacom GL738 4G Router quantity" }).click()
  await page.reload()
  await expect(page.locator("output")).toHaveText("2")
  await page.getByLabel("Promo code").fill("WELCOME10")
  await page.getByRole("button", { name: "Apply", exact: true }).click()
  await expect(page.locator(".summary-total")).toContainText("TSh 189,000")
  await expect(page.getByText("No online payment is taken.", { exact: false })).toBeVisible()
  await page.getByRole("button", { name: "Remove Vodacom GL738 4G Router", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Your next connection is waiting." })).toBeVisible()
})
test("language preference updates hero and survives navigation", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: /Switch to Kiswahili/ }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Dunia yako. Imeunganishwa zaidi.")
  await expect(page.locator("html")).toHaveAttribute("lang", "sw")
  await page.goto("/lipa")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kila malipo.")
})
test("enquiry validates a bad phone without claiming submission", async ({ page }) => {
  await page.goto("/contact")
  await page.getByLabel("Your full name").fill("Test Enquiry")
  await page.getByLabel("Phone number", { exact: true }).fill("123")
  await page.getByRole("button", { name: "Send my enquiry" }).click()
  await expect(page.getByRole("alert").filter({ hasText: /valid Tanzanian/ })).toBeVisible()
  await expect(page.getByText("You’re on our list.")).toHaveCount(0)
})
test("M-Kulima enquiry form requires an email address", async ({ page }) => {
  await page.goto("/m-kulima#enquire")
  const email = page.getByLabel("Email address")
  await expect(email).toBeVisible()
  await expect(email).toHaveAttribute("type", "email")
  await expect(email).toHaveAttribute("required", "")
  await page.getByLabel("Your full name").fill("Audit Farmer")
  await page.getByLabel("Phone number", { exact: true }).fill("0753123456")
  await page.getByRole("button", { name: "Send my enquiry" }).click()
  await expect.poll(() => email.evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false)
  await expect(page.getByText("You’re on our list.")).toHaveCount(0)
})
test("phone navigation opens, navigates and closes with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/")
  const menu = page.getByRole("button", { name: "Open menu", exact: true })
  await menu.click()
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toHaveCount(0)
  await menu.click()
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Lipa Kwa Simu" }).click()
  await expect(page).toHaveURL(/\/lipa$/)
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Every payment.")
})
test("all public layouts fit desktop, tablet and phone without broken images", async ({ page, request }) => {
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 })
    for (const path of ["/", "/m2m", "/lipa", "/m-kulima", "/products", "/about", "/contact", "/cart", "/crm/login", "/crm/preview"]) {
      await page.goto(path)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
      expect(overflow, `${path} overflows at ${width}px`).toBe(false)
    }
  }
  await page.goto("/")
  const images = await page.locator("img").evaluateAll(nodes => nodes.map(n => n.getAttribute("src")).filter(Boolean))
  for (const src of new Set(images)) {
    const response = await request.get(src!)
    expect(response.ok(), `Broken image ${src}`).toBeTruthy()
  }
})
test("internal links and product anchors resolve", async ({ page, request }) => {
  const checked = new Set<string>()
  for (const path of ["/", "/m2m", "/lipa", "/m-kulima", "/about", "/products"]) {
    await page.goto(path)
    const links = await page.locator("a[href]").evaluateAll(nodes => nodes.map(n => n.getAttribute("href")!))
    for (const href of links.filter(h => h.startsWith("/") && !h.startsWith("//"))) {
      if (checked.has(href)) continue
      checked.add(href)
      const response = await request.get(href)
      expect(response.ok(), `${path} has dead link ${href}: ${response.status()}`).toBeTruthy()
    }
    for (const href of links.filter(h => h.startsWith("#"))) {
      await expect(page.locator(`[id="${href.slice(1)}"]`)).toHaveCount(1)
    }
  }
})
test("CRM preview is read-only and phone menu is usable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/crm/preview")
  await expect(page.getByText(/DESIGN PREVIEW/)).toBeVisible()
  await page.getByRole("button", { name: "Open workspace menu" }).click()
  await expect(page.getByRole("navigation", { name: "Workspace navigation" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("button", { name: "Open workspace menu" })).toHaveAttribute("aria-expanded", "false")
})
