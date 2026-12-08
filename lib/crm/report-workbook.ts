import "server-only"
import writeExcelFile, { type Row, type Sheet } from "write-excel-file/node"
import type { Prisma, ProductType } from "@prisma/client"
import { prisma } from "@/lib/db"
import { invoiceLineInput } from "@/lib/commerce/contracts"
import type { getStaff } from "./session"
import { reportOptions, type ReportType } from "./report-options"
import { targetCategories } from "./target-categories"
import { canAssignTargets } from "./access"
import { targetRecords } from "./target-records"

type Staff = NonNullable<Awaited<ReturnType<typeof getStaff>>>
type ReportSheet = Pick<Sheet<never>, "sheet" | "data" | "columns" | "stickyRowsCount" | "dateFormat">
type Values = (string | number | Date | boolean | null | undefined)[]

function addSheet(workbook: ReportSheet[], name: string, headers: string[], rows: Values[]) {
  workbook.push({
    sheet: name,
    stickyRowsCount: 1,
    dateFormat: "yyyy-mm-dd hh:mm",
    columns: headers.map(header => ({ width: Math.min(32, Math.max(22, header.length + 4)) })),
    data: [
      headers.map(value => ({ value, fontWeight: "bold", color: "#FFFFFF", backgroundColor: "#26372C" })),
      ...rows.map(row => row.map((value, index) => typeof value === "number" && headers[index].endsWith("(TZS)") ?
        { value, format: "#,##0.00" } : value)),
    ],
  })
}

async function addPipeline(workbook: ReportSheet[], kind: ReportType, staff: Staff) {
  const products: ProductType[] = kind === "m2m-sales" ? ["M2M", "FWA"] : kind === "lipa" ? ["LIPA"] : ["MKULIMA"]
  const tokens = kind === "m2m-sales" ? ["M2M", "FWA", "FIBRE", "FIBER", "FTTX", "DEDICATED", "SME"] :
    kind === "lipa" ? ["LIPA"] : ["MKULIMA", "M-KULIMA", "M KULIMA"]
  const scope = staff.managesAll ? {} : { ownerId: staff.id }
  const [leads, opportunities] = await Promise.all([
    prisma.lead.findMany({
      where: { ...scope, OR: [
        { opportunity: { productType: { in: products } } },
        { opportunity: null, OR: tokens.map(token => ({ planType: { contains: token } })) },
      ] },
      select: { id: true, name: true, phone: true, email: true, planType: true, packageSelected: true, location: true,
        status: true, opportunityId: true, owner: { select: { name: true } }, createdAt: true, updatedAt: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    prisma.opportunity.findMany({
      where: { ...scope, productType: { in: products } },
      include: { owner: { select: { name: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
  ])
  addSheet(workbook, "Leads", ["Lead ID", "Customer", "Phone", "Email", "Plan type", "Package", "Location", "Status",
    "Opportunity ID", "Owner", "Created (UTC)", "Updated (UTC)"],
  leads.map(lead => [lead.id, lead.name, lead.phone, lead.email, lead.planType, lead.packageSelected, lead.location,
    lead.status, lead.opportunityId, lead.owner?.name, lead.createdAt, lead.updatedAt]))
  addSheet(workbook, "Opportunities", ["Opportunity ID", "Customer", "Phone", "Product", "Business type",
    "District", "Region", "Status", "Owner", "Created (UTC)", "Updated (UTC)",
    ...(kind === "mkulima" ? ["Farmer type", "Crop", "Estimated volume", "Farm location"] : [])],
  opportunities.map(opportunity => [opportunity.id, opportunity.name, opportunity.phone, opportunity.productType,
    opportunity.businessType, opportunity.district, opportunity.region, opportunity.status, opportunity.owner?.name,
    opportunity.createdAt, opportunity.updatedAt, ...(kind === "mkulima" ?
      [opportunity.farmerType, opportunity.cropType, opportunity.estimatedVolume, opportunity.farmLocation] : [])]))
}

async function addSales(workbook: ReportSheet[], staff: Staff) {
  const [orders, invoices, payments] = await prisma.$transaction([
    prisma.order.findMany({
      where: staff.managesAll ? {} : { userId: staff.id },
      include: { items: { orderBy: { id: "asc" } } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    prisma.salesInvoice.findMany({
      where: staff.managesAll ? {} : { OR: [{ createdBy: staff.id }, { order: { userId: staff.id } }] },
      include: { order: { select: { orderNumber: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    prisma.salePayment.findMany({
      where: staff.managesAll ? {} : { invoice: { createdBy: staff.id } },
      include: { invoice: { select: { number: true, customerName: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
  ], { isolationLevel: "RepeatableRead" })
  addSheet(workbook, "Orders", ["Order number", "Customer", "Phone", "Email", "Status", "Total (TZS)",
    "Placed (UTC)", "Updated (UTC)"],
  orders.map(order => [order.orderNumber, order.customerName, order.customerPhone, order.customerEmail, order.status,
    Number(order.totalAmount), order.createdAt, order.updatedAt]))
  addSheet(workbook, "Order items", ["Order number", "SKU", "Product", "Quantity", "Unit price (TZS)", "Line total (TZS)"],
    orders.flatMap(order => order.items.map(item => [order.orderNumber, item.productSku, item.productName,
      item.quantity, Number(item.price), Number(item.price.mul(item.quantity))])))
  addSheet(workbook, "Invoices", ["Invoice number", "Order number", "Customer", "Phone", "Email", "Address", "Status",
    "Subtotal (TZS)", "Discount (TZS)", "Total (TZS)", "Paid (TZS)", "Balance (TZS)", "Payment terms", "Issued (UTC)"],
  invoices.map(invoice => [invoice.number, invoice.order?.orderNumber, invoice.customerName, invoice.customerPhone,
    invoice.customerEmail, invoice.customerAddress, invoice.status, Number(invoice.subtotal), Number(invoice.discount),
    Number(invoice.total), Number(invoice.paid), invoice.status === "VOID" ? null : Number(invoice.total.minus(invoice.paid)),
    invoice.due, invoice.createdAt]))
  addSheet(workbook, "Invoice items", ["Invoice number", "Description", "Quantity", "Unit price (TZS)", "Line total (TZS)"],
    invoices.flatMap(invoice => Array.isArray(invoice.lines) ? invoice.lines.map(item => {
      const line = invoiceLineInput.parse(item)
      return [invoice.number, line.description, line.quantity, line.rate, line.rate * line.quantity]
    }) : []))
  addSheet(workbook, "Payments", ["Invoice number", "Customer", "Method", "Reference", "Amount (TZS)", "Recorded (UTC)"],
    payments.map(payment => [payment.invoice.number, payment.invoice.customerName, payment.method, payment.reference,
      Number(payment.amount), payment.createdAt]))
}

function detail(details: Prisma.JsonValue, key: string) {
  if (!details || typeof details !== "object" || Array.isArray(details)) return null
  const value = details[key]
  return typeof value === "string" || typeof value === "boolean" ? value : null
}

async function addApplications(workbook: ReportSheet[]) {
  const applications = await prisma.lipaApplication.findMany({
    include: { _count: { select: { documents: true } }, documents: { select: { documentType: true } } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  })
  addSheet(workbook, "Applications", ["Reference", "Business", "Applicant type", "Representative", "Phone",
    "Activity", "Location", "Till phone", "Registration assistance", "Status", "Documents received",
    "Document categories", "Reviewer ID", "Submitted (UTC)", "Updated (UTC)"],
  applications.map(application => [application.id, application.businessName, application.businessType,
    detail(application.details, "representative"), application.phone, detail(application.details, "businessActivity"),
    detail(application.details, "location"), detail(application.details, "tillPhone"),
    detail(application.details, "agentRegistration"), application.status, application._count.documents,
    [...new Set(application.documents.flatMap(document => document.documentType ?? []))].sort().join(", "),
    application.reviewedBy, application.createdAt, application.updatedAt]))
}

export async function reportDownload(kind: ReportType, staff: Staff) {
  const workbook: ReportSheet[] = []
  const generated = new Date()
  const summary: Row[] = [
    ["Report", reportOptions[kind].title],
    ["Generated (UTC)", generated.toISOString()],
    ["Record scope", staff.managesAll || kind === "lipa" || (kind === "targets" && canAssignTargets(staff.role)) ?
      "All records for this report" : "Records scoped to your CRM account"],
    ["Coverage", kind === "m2m-sales" ? "Commercial invoices include standalone invoices; they have no portfolio field." :
      kind === "lipa" ? "Bank details, review notes and private files remain in the CRM." :
      kind === "targets" ? "Legacy targets predate sales categories. Progress is shown as recorded in the CRM." :
      "M-Kulima is tracked as leads and opportunities in the CRM."],
  ]
  if (kind === "targets") {
    const targets = await targetRecords(staff)
    addSheet(workbook, "Sales targets", ["Sales agent", "Email", "Sales category", "Month", "Target", "Recorded progress", "Updated (UTC)"],
      targets.map(target => [target.user.name, target.user.email, targetCategories[target.category],
        `${target.year}-${String(target.month).padStart(2, "0")}`, Number(target.target), Number(target.achieved), target.updatedAt]))
  } else {
    if (kind === "m2m-sales") await addSales(workbook, staff)
    if (kind === "lipa") await addApplications(workbook)
    await addPipeline(workbook, kind, staff)
  }
  for (const sheet of workbook) summary.push([sheet.sheet, sheet.data.length - 1])
  workbook.unshift({ sheet: "Report details", columns: [{ width: 27 }, { width: 92 }], data: summary })
  const data = await writeExcelFile(workbook).toBuffer()
  return new Response(new Uint8Array(data), { headers: {
    "Cache-Control": "private, no-store",
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": `attachment; filename="mema-${kind}-report-${generated.toISOString().slice(0, 10)}.xlsx"`,
  } })
}
