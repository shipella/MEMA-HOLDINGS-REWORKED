import { test } from "node:test"
import assert from "node:assert/strict"
import { catalogueSeed, invoiceTotals, lipaRequirements, requiredDocuments, validateLipa, productInput } from "../lib/commerce/contracts"

test("only a church can omit Katiba; changing type restores the requirement",()=>{
  for(const type of ["CHURCH","NGO","INSTITUTE",undefined]){
    const docs=requiredDocuments("INSTITUTION",type)
    assert.equal(docs.find(d=>d.key==="constitution")?.required,type!=="CHURCH")
    assert.ok(docs.filter(d=>d.key!=="constitution").every(d=>d.required))
  }
  assert.equal(requiredDocuments("COMPANY","CHURCH").find(d=>d.key==="webform")?.required,true)
})
import { buildWhatsAppLink, calcTotals } from "../lib/store/cart"

test("the X25 is showcase artwork, never a sellable seed item", () => {
  assert.equal(catalogueSeed.some(p => /x25/i.test(p.name.en)), false)
  assert.ok(catalogueSeed.some(p => p.kind === "PLAN" && p.billingPeriod === "month"))
})
test("catalogue editing rejects negative prices and unsafe image URLs", () => {
  assert.equal(productInput.safeParse({ ...catalogueSeed[0], priceTZS: -1 }).success, false)
  assert.equal(productInput.safeParse({ ...catalogueSeed[0], image: "javascript:alert(1)" }).success, false)
})
test("invoice totals are calculated from line snapshots", () => {
  assert.deepEqual(invoiceTotals([{ description: "Router", rate: 105000, quantity: 2 }], 10000), { subtotal: 210000, discount: 10000, total: 200000 })
  assert.throws(() => invoiceTotals([{ description: "Router", rate: 10, quantity: 1 }], 11))
})
test("Lipa requirements preserve the three distinct document checklists", () => {
  assert.ok(lipaRequirements.COMPANY.some(d => d.key === "memorandum" && d.required))
  assert.ok(lipaRequirements.INSTITUTION.some(d => d.key === "constitution" && d.required))
  assert.equal(lipaRequirements.PERSONAL.find(d => d.key === "licence")?.required, false)
  assert.equal(validateLipa({ businessType: "PERSONAL" }).success, false)
  assert.equal(lipaRequirements.COMPANY.find(d=>d.key==="webform")?.required,true)
  assert.equal(lipaRequirements.COMPANY.some(d=>d.key==="spoc"),false)
})
const applicant={businessType:"PERSONAL",businessName:"Test shop",representative:"Test Person",businessActivity:"Retail",phone:"0754011980",location:"Dar es Salaam",tillPhone:"0754011981",noMpesa:true,consent:true}
test("personal Lipa requires the no-M-Pesa confirmation and a valid till line",()=>{
  assert.equal(validateLipa(applicant).success,true)
  assert.equal(validateLipa({...applicant,noMpesa:false}).success,false)
  assert.equal(validateLipa({...applicant,tillPhone:"123"}).success,false)
})
test("institutions may request registration assistance; companies need all bank details",()=>{
  assert.equal(validateLipa({...applicant,businessType:"INSTITUTION",tillPhone:"",agentRegistration:true}).success,true)
  assert.equal(validateLipa({...applicant,businessType:"INSTITUTION",tillPhone:"",agentRegistration:false}).success,false)
  assert.equal(validateLipa({...applicant,businessType:"COMPANY"}).success,false)
  assert.equal(validateLipa({...applicant,businessType:"COMPANY",bankName:"Test bank",bankBranch:"Dar",accountName:"Test shop",accountNumber:"12345678"}).success,true)
})
test("billing periods cannot disguise a monthly plan as a one-time purchase",()=>{
  const plan=catalogueSeed.find(p=>p.kind==="PLAN")!
  assert.equal(productInput.safeParse({...plan,billingPeriod:"once"}).success,false)
  assert.equal(productInput.safeParse({...catalogueSeed[0],stock:-1}).success,false)
})
test("plan lineup starts at 10 Mbps and plans use the Vodacom logo as their icon",()=>{
  const plans=catalogueSeed.filter(p=>p.kind==="PLAN")
  assert.equal(Math.min(...plans.filter(p=>p.network!=="FIBRE").map(p=>p.speedMbps)),10)
  assert.equal(plans.some(p=>p.speedMbps===5),false)
  assert.ok(plans.every(p=>p.image==="/media/vodacom-partner.webp"))
  assert.ok(plans.filter(p=>p.network==="4G").map(p=>p.speedMbps).join(",").startsWith("10,20"))
})
test("NB216 Lite is the top-seller device at TSh 95,000 with flyer specs",()=>{
  const devices=catalogueSeed.filter(p=>p.kind==="DEVICE")
  const nb=devices.find(p=>p.slug==="vodacom-nb216-lite-4g-cpe-router")!
  assert.ok(nb)
  assert.equal(nb.priceTZS,95000)
  assert.equal(nb.image,"/media/product-nb216.webp")
  assert.ok(nb.specs.some(s=>s.includes("5,000 mAh")))
  assert.ok(nb.specs.some(s=>s.includes("150 Mbps")))
  assert.equal(devices[0].slug,nb.slug) // top seller listed first
})
test("order follow-up distinguishes the first month and does not claim payment collection",()=>{
  const items=[{product:catalogueSeed.find(p=>p.kind==="PLAN")!,qty:1}]
  const link=buildWhatsAppLink(items,calcTotals(items),"255754000000","cod",{enquiryOnly:true})
  const text=new URL(link).searchParams.get("text")!
  assert.match(text,/first month/)
  assert.match(text,/Payment: not collected/)
  assert.doesNotMatch(text,/Payment: COD/)
})
import { merchantInput, payload } from "../lib/commerce/tanqr"

test("TANQR matches the Python generator and preserves a leading zero",()=>{
  const merchant={name:" lipa  store ",number:"012345678"}
  assert.equal(payload(merchant),"00020101021126400014tz.go.bot.tips01050250302090123456785204000053038345802TZ5910LIPA STORE6011DARESSALAAM610511000622103080011234907051100263043DFC")
  for(const number of ["12345678","1234567890","12345678a"]) assert.equal(merchantInput.safeParse({...merchant,number}).success,false)
  assert.equal(merchantInput.safeParse({...merchant,name:"STORE"}).success,false)
})
