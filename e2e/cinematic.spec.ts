import { test, expect } from "@playwright/test"

test("connectivity stage spans the viewport and keeps partner navigation", async ({ page }) => {
  await page.goto("/m2m")
  const hero = page.locator(".cinematic-hero")
  await expect(hero).toBeVisible()
  const box = await hero.boundingBox()
  expect(box?.width).toBe(1440)
  await expect(page.locator(".navigation-glass")).toBeVisible()
  await expect(hero.getByText("4G / 5G WIRELESS", { exact: true })).toBeVisible()
})

test("scene motion pause is operable by keyboard and retains focus", async ({ page }) => {
  await page.goto("/m2m")
  await page.getByRole("button", { name: "Pause motion", exact: true }).click()
  const play = page.getByRole("button", { name: "Play motion", exact: true })
  await play.focus()
  await expect(play).toHaveAttribute("aria-pressed","true")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("button", { name: "Pause motion", exact: true })).toBeFocused()
  await expect(page.locator(".cinematic-hero")).toHaveAttribute("data-paused", "false")
})

test("reduced motion keeps the headline and product usable without a canvas", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/m2m")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await expect(page.locator(".hero-router")).toBeVisible()
  await expect(page.locator(".signal-canvas canvas")).toHaveCount(0)
  await expect(page.getByRole("link", { name: "Talk to our team" })).toBeVisible()
})

test("changing the system motion preference releases the WebGL canvas", async ({ page }) => {
  await page.goto("/m2m")
  await expect(page.locator(".signal-canvas")).toBeAttached()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(page.locator(".signal-canvas canvas")).toHaveCount(0)
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
})

test("the first frame remains complete without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto("/m2m")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Your world.")
  await expect(page.locator(".hero-router")).toBeVisible()
  await expect(page.getByRole("link", { name: "Talk to our team" })).toBeVisible()
  await context.close()
})
