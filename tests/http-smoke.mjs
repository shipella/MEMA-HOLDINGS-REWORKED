import { test } from "node:test"
import assert from "node:assert/strict"
const base = process.env.TEST_BASE_URL || "http://localhost:3000"
test("authentication rejects cross-site requests and marks session responses private", async () => {
  for (const path of ["/api/auth/login", "/api/auth/logout"]) {
    const response = await fetch(base + path, { method: "POST", headers: { Origin: "https://other.example" } })
    assert.equal(response.status, 403)
    assert.equal(response.headers.get("set-cookie"), null)
  }
  const session = await fetch(base + "/api/auth/me")
  assert.match(session.headers.get("cache-control") || "", /no-store/)
  const invalidLogin = await fetch(base + "/api/auth/login", {
    method: "POST", headers: { Origin: new URL(base).origin, "Content-Type": "application/json" }, body: "{}",
  })
  assert.equal(invalidLogin.status, 400)
})

test("oversized streamed coverage requests are rejected without relying on Content-Length", async () => {
  const body = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder()
      controller.enqueue(encoder.encode('{"ward":"'))
      controller.enqueue(encoder.encode("a".repeat(4096)))
      controller.enqueue(encoder.encode('"}'))
      controller.close()
    },
  })
  const response = await fetch(base + "/api/coverage", {
    method: "POST", headers: { "Content-Type": "application/json" }, body, duplex: "half",
  })
  assert.equal(response.status, 413)
})
for (const route of ["/", "/m2m", "/lipa", "/m-kulima", "/products", "/packages", "/about", "/contact", "/cart", "/privacy", "/crm/login", "/crm/preview", "/products/zte-k12-4g-plus"]) {
  test(`${route} renders`, async () => {
    const response = await fetch(base + route)
    assert.equal(response.status, 200)
    const html = await response.text()
    assert.match(html, /<main/)
    assert.doesNotMatch(html, /Application error: a server-side exception/)
  })
}
for (const route of ["/crm", "/crm/leads", "/crm/opportunities", "/crm/mkulima", "/crm/settings", "/crm/reports", "/crm/catalogue", "/crm/orders", "/crm/sales", "/crm/sales-invoices", "/crm/lipa"]) {
  test(`${route} redirects anonymous users`, async () => {
    const response = await fetch(base + route, { redirect: "manual" })
    assert.equal(response.status, 307)
    assert.match(response.headers.get("location") || "", /\/crm\/login/)
  })
}
for (const route of ["/api/leads", "/api/opportunities", "/api/crm/leads", "/api/crm/overview", "/api/crm/profile", "/api/crm/catalogue", "/api/crm/orders", "/api/crm/sales", "/api/crm/sales-invoices", "/api/crm/lipa", "/api/crm/reports?type=lipa", "/api/crm/mkulima", "/api/crm/documents/test", "/api/crm/sales-invoices/test/pdf"]) {
  test(`${route} denies anonymous reads`, async () => {
    const response = await fetch(base + route)
    assert.equal(response.status, 401)
  })
}
test("legacy PHP source is not served by Node", async () => {
  assert.equal((await fetch(base + "/index.php")).status, 404)
})
test("cross-origin Lipa application is rejected",async()=>{
  const response=await fetch(base+"/api/lipa",{method:"POST",headers:{Origin:"https://untrusted.invalid"},body:new FormData()})
  assert.equal(response.status,403)
})
test("invalid Lipa application is rejected before file storage",async()=>{
  const response=await fetch(base+"/api/lipa",{method:"POST",body:new FormData()})
  assert.equal(response.status,400)
})
for(const route of ["/api/crm/catalogue","/api/crm/media","/api/crm/sales","/api/crm/sales-invoices"]){
  test(`${route} denies anonymous writes`,async()=>{
    const response=await fetch(base+route,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"})
    assert.equal(response.status,401)
  })
}
test("unknown products return a real 404", async () => {
  assert.equal((await fetch(base + "/products/not-a-router")).status, 404)
})
test("invalid enquiry is rejected before persistence", async () => {
  const form = new FormData()
  form.set("name", ""); form.set("phone", "123"); form.set("planType", "LIPA")
  assert.equal((await fetch(base + "/api/leads", { method: "POST", body: form })).status, 400)
})
test("M-Kulima enquiry without an email address is rejected before persistence", async () => {
  const form = new FormData()
  form.set("name", "Audit Farmer"); form.set("phone", "0753123456"); form.set("planType", "M-KULIMA")
  const response = await fetch(base + "/api/leads", { method: "POST", body: form })
  assert.equal(response.status, 400)
  assert.match((await response.json()).error || "", /email/i)
})
test("cross-origin public write is rejected", async () => {
  assert.equal((await fetch(base + "/api/leads", { method: "POST", headers: { Origin: "https://untrusted.invalid" }, body: new FormData() })).status, 403)
})
test("invalid order cannot be persisted", async () => {
  assert.equal((await fetch(base + "/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: [] }) })).status, 400)
})
test("coverage API does not invent eligibility", async () => {
  const response = await fetch(base + "/api/coverage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ward: "Goba" }) })
  const result = await response.json()
  assert.equal(response.status, 200)
  assert.equal(result.eligible, null)
  assert.equal(result.status, "verification_required")
})
