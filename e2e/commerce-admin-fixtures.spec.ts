import { test,expect } from "@playwright/test"
import { SignJWT } from "jose"
import AxeBuilder from "@axe-core/playwright"
import { catalogueSeed } from "../lib/commerce/contracts"
import { mkdir } from "node:fs/promises"
test.skip(!process.env.TEST_CRM_AUTH_SECRET,"Run npm run test:commerce-ui for isolated synthetic UI fixtures; not a database test.")
test.beforeEach(async({context,baseURL})=>{
  const secret=process.env.TEST_CRM_AUTH_SECRET!
  const token=await new SignJWT({userId:999999,email:"synthetic-ui@example.test"}).setProtectedHeader({alg:"HS256"}).setIssuedAt().setExpirationTime("5m").sign(new TextEncoder().encode(secret))
  await context.addCookies([{name:"crm_session",value:token,url:baseURL!,httpOnly:true,sameSite:"Lax"}])
})
test("catalogue editor renders and sends correct save payload (mock API)",async({page})=>{
  let saved:any=null
  const products=[{...catalogueSeed[0],name:{en:"SYNTHETIC UI TEST ROUTER",sw:"SYNTHETIC"},stock:3}]
  await page.route("**/api/crm/catalogue",async route=>{
    if(route.request().method()!=="GET"){saved=route.request().postDataJSON();products[0]=saved;await route.fulfill({json:{product:saved}});return}
    await route.fulfill({json:{products}})
  })
  await page.goto("/crm/catalogue")
  await expect(page.getByText("SYNTHETIC UI TEST ROUTER",{exact:true})).toBeVisible()
  await page.getByRole("button",{name:"Edit",exact:true}).click()
  await page.getByLabel("Price (whole TSh)").fill("125000")
  await page.getByLabel("Sales availability").selectOption("UNAVAILABLE")
  await page.getByRole("button",{name:"Save catalogue entry",exact:true}).click()
  await expect(page.getByRole("status").filter({hasText:"Catalogue saved"})).toBeVisible()
  await expect(page.getByText("Loading securely from MySQL…")).toHaveCount(0)
  expect(saved.priceTZS).toBe(125000)
  expect(saved.stock).toBe(3)
  expect(saved.availabilityOverride).toBe("UNAVAILABLE")
  await expect(page.getByRole("cell", { name: "Unavailable", exact: true })).toBeVisible()
  await mkdir("docs/rework/vodacom",{recursive:true})
  await page.screenshot({path:"docs/rework/vodacom/crm-catalogue-fixture.png"})
  const audit=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze()
  expect(audit.violations.map(v=>v.id)).toEqual([])
})
test("order cancellation offers confirmation (mock API)",async({page})=>{
  let writes=0
  await page.route("**/api/crm/orders",async route=>{
    if(route.request().method()==="PATCH"){writes++;await route.fulfill({json:{order:{id:1,status:"CANCELLED"}}});return}
    await route.fulfill({json:{orders:[{id:1,orderNumber:"SYNTHETIC-ORDER",customerName:"UI test customer",customerPhone:"0754000000",customerEmail:"",totalAmount:"105000",status:"PENDING",items:[{id:1,productName:"UI test router",quantity:1,price:"105000"}],salesInvoice:null}]}})
  })
  await page.goto("/crm/orders")
  await page.getByText("SYNTHETIC-ORDER",{exact:true}).click()
  page.once("dialog",dialog=>dialog.dismiss())
  await page.getByRole("button",{name:"Cancel order",exact:true}).click()
  await expect(page.getByText("Loading securely from MySQL…")).toHaveCount(0)
  expect(writes).toBe(0)
  if(!(await page.getByRole("button",{name:"Cancel order",exact:true}).isVisible()))await page.getByText("SYNTHETIC-ORDER",{exact:true}).click()
  page.once("dialog",dialog=>dialog.accept())
  await page.getByRole("button",{name:"Cancel order",exact:true}).click()
  await expect.poll(()=>writes).toBe(1)
})
test("invoice preview and payment recording work on narrow layouts (mock API)",async({page})=>{
  let saved:any=null
  await page.route("**/api/crm/sales-invoices",route=>route.fulfill({json:{invoices:[{id:"11111111-1111-4111-8111-111111111111",number:"SYNTHETIC-INVOICE",customerName:"UI fixture customer",customerPhone:"0754000000",customerAddress:"Test address",customerEmail:"",total:"105000",subtotal:"105000",discount:"0",paid:"0",status:"ISSUED",createdAt:"2026-12-06",issuer:{name:"MEMA · synthetic UI fixture",address:"Not a real customer invoice",phone:"",email:""},lines:[{description:"Synthetic router",quantity:1,rate:105000}],payments:[]}]}}))
  await page.route("**/api/crm/sales",async route=>{saved=route.request().postDataJSON();await route.fulfill({json:{payment:{id:"synthetic"}}})})
  await page.setViewportSize({width:390,height:844})
  await page.goto("/crm/sales-invoices")
  await page.getByText("SYNTHETIC-INVOICE",{exact:true}).first().click()
  await expect(page.getByRole("region",{name:"Invoice preview SYNTHETIC-INVOICE"})).toBeVisible()
  await page.getByLabel("Amount received (whole TSh)").fill("50000")
  await page.getByLabel("Payment reference",{exact:true}).fill("SYNTHETIC-REF")
  await page.getByRole("button",{name:"Record received payment",exact:true}).click()
  await expect(page.getByRole("status").filter({hasText:"Payment recorded"})).toBeVisible()
  await expect(page.getByText("Loading securely from MySQL…")).toHaveCount(0)
  expect(saved.amount).toBe(50000)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)).toBe(false)
  if(!(await page.locator(".commercial-invoice-preview").isVisible())) await page.getByText("SYNTHETIC-INVOICE",{exact:true}).first().click()
  await page.screenshot({path:"docs/rework/vodacom/invoice-preview-fixture.png",fullPage:true})
})
test("Lipa review discloses synthetic documents and saves a review (mock API)",async({page})=>{
  let saved:any=null
  await page.route("**/api/crm/lipa",async route=>{
    if(route.request().method()==="PATCH"){saved=route.request().postDataJSON();await route.fulfill({json:{id:"synthetic",status:"REVIEWING"}});return}
    await route.fulfill({json:{applications:[{id:"11111111-1111-4111-8111-111111111111",businessName:"SYNTHETIC APPLICATION",businessType:"PERSONAL",phone:"0754000000",status:"NEW",details:{representative:"Test person",location:"Synthetic address",noMpesa:true},reviewNote:"",documents:[{id:"test-document",originalName:"synthetic-tin.pdf",documentType:"tin",bytes:1024}]}]}})
  })
  await page.goto("/crm/lipa")
  await page.getByText("SYNTHETIC APPLICATION",{exact:true}).click()
  await expect(page.getByRole("link",{name:/synthetic-tin.pdf/})).toHaveAttribute("href","/api/crm/documents/test-document")
  await page.getByRole("combobox",{name:"Review status",exact:true}).selectOption("REVIEWING")
  await page.getByLabel("Private review note").fill("Synthetic fixture review only")
  await page.getByRole("button",{name:"Save review",exact:true}).click()
  await expect.poll(()=>saved?.status).toBe("REVIEWING")
})
test("InApp shell: notifications, profile menu and sidebar collapse (mock API)",async({page})=>{
  await page.route("**/api/crm/catalogue",route=>route.fulfill({json:{products:[]}}))
  await page.route("**/api/crm/orders",route=>route.fulfill({json:{orders:[{id:7,orderNumber:"FIXTURE-7",customerName:"Fixture",customerPhone:"0754000000",customerEmail:"",totalAmount:"105000",status:"PENDING",items:[],salesInvoice:null}]}}))
  await page.route("**/api/crm/lipa",route=>route.fulfill({json:{applications:[]}}))
  await page.goto("/crm/catalogue")
  const bell=page.getByRole("button",{name:/Notifications/})
  await expect(bell).toBeVisible()
  await bell.click()
  const pop=page.getByRole("menu",{name:"Notifications"})
  await expect(pop).toBeVisible()
  await expect(pop.getByText("1 pending order")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(pop).toHaveCount(0)
  await expect(bell).toBeFocused()
  await page.getByRole("button",{name:/Profile menu for/}).click()
  const profile=page.getByRole("menu",{name:"Profile"})
  await expect(profile).toBeVisible()
  await expect(profile.getByRole("menuitem",{name:/Account settings/})).toHaveAttribute("href","/crm/settings")
  await page.keyboard.press("Escape")
  await page.getByRole("button",{name:"Close workspace menu"}).click()
  await expect(page.locator(".crm-sidebar")).toHaveClass(/is-collapsed/)
  await expect(page.getByRole("button",{name:"Open workspace menu"})).toBeVisible()
  await mkdir("docs/rework/vodacom",{recursive:true})
  await page.screenshot({path:"docs/rework/vodacom/crm-shell-collapsed-fixture.png"})
  await page.getByRole("button",{name:"Open workspace menu"}).click()
  await expect(page.locator(".crm-sidebar")).not.toHaveClass(/is-collapsed/)
})
test("CRM error recovery and empty states work at 320px (mock API)",async({page})=>{
  let fail=true
  await page.route("**/api/crm/catalogue",route=>route.fulfill(fail?{status:503,json:{error:"Database unavailable. Check the connection and retry."}}:{json:{products:[]}}))
  await page.setViewportSize({width:320,height:844})
  await page.goto("/crm/catalogue")
  await expect(page.getByRole("alert").filter({hasText:"Check the connection"})).toBeVisible()
  fail=false
  await page.getByRole("button",{name:"Retry",exact:true}).click()
  await expect(page.getByRole("heading",{name:"No records yet."})).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)).toBe(false)
})
