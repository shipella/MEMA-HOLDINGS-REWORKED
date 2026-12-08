import { test } from "node:test"
import assert from "node:assert/strict"
import { enquirySchema, leadInput, opportunityInput, csvCell, canManageAll } from "../lib/crm/validation"
import { canAssignTargets, isAdmin, moduleForPath, visibleModules } from "../lib/crm/access"

test("public enquiry rejects malformed phone and empty name", () => {
  assert.equal(enquirySchema.safeParse({ name: "", phone: "123", planType: "LIPA" }).success, false)
  assert.equal(enquirySchema.safeParse({ name: "Asha", phone: "0754123456", planType: "LIPA" }).success, true)
})
test("enquiry accepts a valid email and rejects a malformed non-empty email", () => {
  assert.equal(enquirySchema.safeParse({ name: "Asha", phone: "0754123456", planType: "M-KULIMA", email: "asha@example.com" }).success, true)
  assert.equal(enquirySchema.safeParse({ name: "Asha", phone: "0754123456", planType: "M-KULIMA", email: "not-an-email" }).success, false)
})
test("lead input accepts M-Kulima and rejects invented status", () => {
  assert.equal(leadInput.safeParse({ name: "Asha", phone: "0754123456", planType: "M-KULIMA", status: "WON" }).success, true)
  assert.equal(leadInput.safeParse({ name: "Asha", phone: "0754123456", planType: "M-KULIMA", status: "FAKE" }).success, false)
})
test("opportunity product classification is constrained", () => {
  assert.equal(opportunityInput.safeParse({ name: "Test", phone: "0754123456", productType: "MKULIMA" }).success, true)
  assert.equal(opportunityInput.safeParse({ name: "Test", phone: "0754123456", productType: "OTHER" }).success, false)
})
test("only explicit privileged roles may manage all records", () => {
  assert.equal(canManageAll("Admin"), true)
  assert.equal(canManageAll("Sales Manager"), true)
  assert.equal(canManageAll("Sales Agent"), false)
  assert.equal(canManageAll("admin-not-really"), false)
})
test("CSV escapes formulas, quotes and commas", () => {
  assert.equal(csvCell('=SUM(A1)'), '"\'=SUM(A1)"')
  assert.equal(csvCell('a,"b"'), '"a,""b"""')
})
test("staff roles and section permissions keep administrator actions separate", () => {
  assert.equal(isAdmin("Director"), false)
  assert.equal(canAssignTargets("Manager"), true)
  assert.equal(canAssignTargets("Supervisor"), false)
  assert.deepEqual(visibleModules("Supervisor", ["knowledge", "unrecognized", "staff"]), ["knowledge"])
  assert.equal(visibleModules("Admin", []).includes("targets"), true)
  assert.equal(moduleForPath("/api/crm/knowledge/45/pdf"), "knowledge")
  assert.equal(moduleForPath("/api/crm/documents/45"), "lipa")
  assert.equal(moduleForPath("/crm/mkulima"), "mkulima")
  assert.equal(moduleForPath("/api/crm/mkulima"), "mkulima")
})
