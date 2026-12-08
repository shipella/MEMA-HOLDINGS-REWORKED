import { test } from "node:test"
import assert from "node:assert/strict"
import path from "node:path"
import { mkdtemp, rmdir, mkdir, writeFile } from "node:fs/promises"
import sharp from "sharp"
import { PDFDocument } from "pdf-lib"
import type { SalesInvoice } from "@prisma/client"
import { limitedForm, storeUpload, readUpload, removeUpload } from "../lib/commerce/uploads"
import { invoicePdf } from "../lib/commerce/invoice-pdf"

test("uploads reject fake images, unknown files, oversize and path traversal",async()=>{
  await assert.rejects(()=>storeUpload(new File(["not a png"],"fake.png",{type:"image/png"}),true))
  await assert.rejects(()=>storeUpload(new File(["<script>bad</script>"],"file.html",{type:"text/html"})))
  await assert.rejects(()=>storeUpload(new File(["%PDF-not-really-a-document"],"file.pdf",{type:"application/pdf"})))
  await assert.rejects(()=>storeUpload(new File([new Uint8Array(5*1024*1024+1)],"large.pdf",{type:"application/pdf"})))
  await assert.rejects(()=>readUpload("../.env"))
})
test("valid product images are re-encoded and removable from private storage",async()=>{
  const dir=await mkdtemp(path.join(process.env.TEMP||".cache","mema-upload-test-"))
  const previous=process.env.PRIVATE_UPLOAD_DIR
  process.env.PRIVATE_UPLOAD_DIR=dir
  try{
    const png=await sharp({create:{width:20,height:20,channels:3,background:"#e60000"}}).png().toBuffer()
    const asset=await storeUpload(new File([new Uint8Array(png)],"../test.png",{type:"image/png"}),true)
    assert.equal(asset.mime,"image/webp")
    assert.match(asset.storageKey,/^[a-f0-9-]+\.webp$/)
    const bytes=await readUpload(asset.storageKey)
    assert.equal((await sharp(bytes).metadata()).format,"webp")
    await removeUpload(asset.storageKey)
    await assert.rejects(()=>readUpload(asset.storageKey))
  }finally{if(previous===undefined)delete process.env.PRIVATE_UPLOAD_DIR;else process.env.PRIVATE_UPLOAD_DIR=previous;await rmdir(dir)}
})
test("public storage configuration is rejected",async()=>{
  const previous=process.env.PRIVATE_UPLOAD_DIR
  process.env.PRIVATE_UPLOAD_DIR=path.join(process.cwd(),"public","uploads")
  try{await assert.rejects(()=>readUpload("00000000-0000-0000-0000-000000000000.pdf"),/outside publicly served/)}
  finally{if(previous===undefined)delete process.env.PRIVATE_UPLOAD_DIR;else process.env.PRIVATE_UPLOAD_DIR=previous}
})
test("multipart limits apply to actual streamed bytes, not only Content-Length",async()=>{
  const request=new Request("http://localhost/api/lipa",{method:"POST",headers:{"Content-Type":"multipart/form-data; boundary=test"},body:"x".repeat(100)})
  await assert.rejects(()=>limitedForm(request,20),/size limit/)
})
test("invoice PDF remains parseable across multi-page line items and notes",async()=>{
  const invoice={
    number:"MEMA-TEST-0001",createdAt:new Date("2026-12-06"),due:"On receipt",customerName:"Test Customer",
    customerAddress:"Dar es Salaam",customerPhone:"0754000000",customerEmail:"",
    issuer:{name:"MEMA Holdings Ltd",address:"Dar es Salaam",phone:"+255759011980",email:"info@mema.co.tz",bank:"",mobile:""},
    lines:Array.from({length:50},(_,i)=>({description:`Router ${i+1} with installation guidance`,rate:105000,quantity:1})),
    subtotal:5250000,discount:0,total:5250000,paid:0,notes:"Long registration note. ".repeat(120),
  } as unknown as SalesInvoice
  const bytes=await invoicePdf(invoice)
  const pdf=await PDFDocument.load(bytes)
  assert.ok(pdf.getPageCount()>=3)
  assert.ok(bytes.byteLength>2000)
  await mkdir("docs/rework/vodacom",{recursive:true})
  await writeFile("docs/rework/vodacom/synthetic-invoice-test.pdf",bytes)
})
