import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import {
  FIBRE_TIERS,
  PACKAGES,
  PRODUCTS,
  PROMOS,
  type IProduct,
} from "@/lib/data/products";
import {
  getClientIp,
  logErrorInfo,
  maskPhone,
  rateLimit,
} from "@/lib/rate-limit";
import {
  buildWhatsAppLink,
  calcTotals,
  generateOrderId,
  generateOrderNumber,
  sanitizeLines,
  toPrismaOrderPayload,
  validateMpesaPhone,
  type CartLine,
  type IOrder,
  type PaymentMethod,
} from "@/lib/store/cart";

const METHODS: PaymentMethod[] = ["mpesa", "visa", "cod"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Server-side price catalogue: id/slug → canonical product (client price ignored). */
const CATALOGUE = new Map<string, IProduct>();
for (const p of PRODUCTS) {
  CATALOGUE.set(p.id, p);
  CATALOGUE.set(p.slug, p);
}
for (const pkg of PACKAGES) {
  const asProduct: IProduct = {
    id: pkg.id,
    slug: pkg.slug,
    category: "fwa",
    name: pkg.name,
    priceTZS: pkg.priceTZS,
    image: "",
    specs: [`${pkg.network}`, `${pkg.speedMbps} Mbps`],
  };
  CATALOGUE.set(pkg.id, asProduct);
  CATALOGUE.set(pkg.slug, asProduct);
}
for (const t of FIBRE_TIERS) {
  const asProduct: IProduct = {
    id: t.id,
    slug: t.id.toLowerCase(),
    category: "fibre",
    name: t.name,
    priceTZS: t.priceTZS,
    image: "",
    specs: [`${t.downMbps} Mbps`],
  };
  CATALOGUE.set(t.id, asProduct);
  CATALOGUE.set(t.id.toLowerCase(), asProduct);
}

interface OrderItemInput {
  id?: unknown;
  slug?: unknown;
  name?: unknown;
  priceTZS?: unknown;
  price?: unknown;
  qty?: unknown;
  quantity?: unknown;
  image?: unknown;
}

interface OrderBody {
  items?: unknown;
  phone?: unknown;
  method?: unknown;
  promo?: unknown;
  promoCode?: unknown;
  customerName?: unknown;
  customerEmail?: unknown;
}

function parseMethod(value: unknown): PaymentMethod {
  return typeof value === "string" &&
    (METHODS as string[]).includes(value.toLowerCase())
    ? (value.toLowerCase() as PaymentMethod)
    : "mpesa";
}

function mockStkId(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const byte of bytes) out += alphabet[byte % alphabet.length];
  return `STK-MOCK-${out}`;
}

/**
 * POST /api/orders — M-Pesa checkout (mock STK push, WhatsApp fallback).
 *
 * Body: { items: CartLine[], phone, method?: "mpesa"|"visa"|"cod",
 *         promo?: string, customerName?, customerEmail? }
 * Returns: { orderId, status: "stk_sent"|"pending", total, whatsappLink, … }
 *
 * SECURITY: prices are re-priced server-side from the PRODUCTS/PACKAGES/
 * FIBRE_TIERS catalogue by id/slug — client-supplied price is ignored.
 * Unknown ids are rejected 400. No Package auto-create on this public route.
 *
 * Prisma-ready: tries to persist the Order row; when DATABASE_URL is
 * missing/unreachable it falls back to a mock response so the shop keeps
 * working (same pattern the cart store uses for localStorage).
 */
export async function POST(request: Request) {
  try {
    if (!rateLimit(`orders:${getClientIp(request)}`, 10, 60 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    let body: OrderBody;
    try {
      body = (await request.json()) as OrderBody;
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 },
      );
    }

    // ——— items: server-side re-price ———
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Items must be a non-empty array." },
        { status: 400 },
      );
    }
    const rawItems = body.items as OrderItemInput[];
    if (rawItems.length > 50) {
      return NextResponse.json(
        { error: "Too many items (max 50)." },
        { status: 400 },
      );
    }
    const serverLines: CartLine[] = [];
    for (const entry of rawItems) {
      const key =
        typeof entry.id === "string" && entry.id.trim()
          ? entry.id.trim()
          : typeof entry.slug === "string" && entry.slug.trim()
            ? entry.slug.trim()
            : typeof entry.id === "number" && Number.isFinite(entry.id)
              ? String(entry.id)
              : "";
      const prod = key ? CATALOGUE.get(key) : undefined;
      if (!prod) {
        return NextResponse.json(
          { error: `Unknown product: ${String(key).slice(0, 80) || "(missing id/slug)"}` },
          { status: 400 },
        );
      }
      const qtyRaw =
        typeof entry.qty === "number"
          ? entry.qty
          : typeof entry.quantity === "number"
            ? entry.quantity
            : 1;
      const qty =
        Number.isInteger(qtyRaw) && qtyRaw >= 1 && qtyRaw <= 99 ? qtyRaw : 1;
      // Client price (priceTZS/price) deliberately ignored — use catalogue.
      serverLines.push({ product: prod, qty });
    }
    const lines = sanitizeLines(serverLines);
    if (lines.length === 0) {
      return NextResponse.json(
        { error: "No valid cart lines — each item needs { id, name, priceTZS }." },
        { status: 400 },
      );
    }

    // ——— phone (M-Pesa validation) ———
    if (typeof body.phone !== "string" || !body.phone.trim()) {
      return NextResponse.json(
        { error: "Phone number is required" },
        { status: 400 },
      );
    }
    const phoneCheck = validateMpesaPhone(body.phone);
    if (!phoneCheck.valid || !phoneCheck.normalized) {
      return NextResponse.json({ error: phoneCheck.error }, { status: 400 });
    }
    const phone = phoneCheck.normalized;

    // ——— method + promo ———
    const method = parseMethod(body.method);
    const rawPromo =
      typeof body.promo === "string"
        ? body.promo
        : typeof body.promoCode === "string"
          ? body.promoCode
          : null;
    const totals = calcTotals(lines, rawPromo);
    const promoCode = rawPromo?.trim()
      ? (PROMOS.find(
          (p) => p.code.toUpperCase() === rawPromo.trim().toUpperCase() && p.active,
        )?.code ?? null)
      : null;
    const promoError =
      rawPromo?.trim() && !promoCode
        ? `Code ${rawPromo.trim().toUpperCase()} is not valid`
        : null;

    const customerName =
      typeof body.customerName === "string" && body.customerName.trim()
        ? body.customerName.trim().slice(0, 120)
        : "WhatsApp customer";
    const customerEmailRaw =
      typeof body.customerEmail === "string" ? body.customerEmail.trim().slice(0, 160) : "";
    if (customerEmailRaw && !EMAIL_RE.test(customerEmailRaw)) {
      return NextResponse.json(
        { error: "Invalid email address." },
        { status: 400 },
      );
    }
    const customerEmail = customerEmailRaw;

    const orderNumber = generateOrderNumber(new Date());
    const id = generateOrderId();
    const isMpesa = method === "mpesa";
    // Mock M-Pesa STK push — no real keys; WhatsApp link is the fallback.
    const status = isMpesa ? "stk_sent" : "pending";
    const stkId = isMpesa ? mockStkId() : null;

    const whatsappLink = buildWhatsAppLink(lines, totals, phone, method, {
      customerName: customerName === "WhatsApp customer" ? undefined : customerName,
      orderNumber,
    });

    const itemSummary = lines
      .map((l) => `${l.product.name.en} x${l.qty}`)
      .join("; ")
      .slice(0, 500);

    // Canonical client order → Prisma payload (single source of truth).
    const clientOrder: IOrder = {
      id,
      orderNumber,
      items: lines,
      phone,
      method,
      status: isMpesa ? "stk_sent" : "pending",
      subtotalTZS: totals.subtotalTZS,
      discountTZS: totals.discountTZS,
      totalTZS: totals.totalTZS,
      promoCode,
      customerName,
      createdAt: new Date().toISOString(),
    };
    const basePayload = toPrismaOrderPayload(clientOrder);
    const orderData = {
      ...basePayload,
      customerEmail,
      notes: [
        basePayload.notes,
        stkId ? `stk=${stkId}` : null,
        `source=api-orders`,
        `items=${itemSummary}`,
      ]
        .filter(Boolean)
        .join(" | "),
    };

    // ——— persist (Prisma) with mock fallback ———
    let persistedId: number | null = null;
    let mock = false;
    let createdOrderId: number | null = null;
    try {
      const order = await prisma.order.create({ data: orderData });
      createdOrderId = order.id;
      // Resolve each server-priced line to a Package Int id by exact
      // catalogue name lookup only — NEVER auto-create from public input.
      // Unresolvable lines roll back the order with a 400.
      const itemsData: { orderId: number; packageId: number; quantity: number; price: number }[] = [];
      try {
        for (const line of lines) {
          const name = line.product.name.en.trim().slice(0, 200);
          if (!name) throw new Error(`Unresolvable cart line: ${line.product.id}`);
          const pkg = await prisma.package.findFirst({ where: { name } });
          if (!pkg) {
            throw new Error(`No Package row for catalogue item: ${name}`);
          }
          itemsData.push({
            orderId: order.id,
            packageId: pkg.id,
            quantity: line.qty,
            price: line.product.priceTZS,
          });
        }
      } catch (resolveError) {
        console.error(
          `Order item resolve failed for ${maskPhone(phone)}:`,
          logErrorInfo(resolveError),
        );
        await prisma.order.delete({ where: { id: order.id } }).catch(() => undefined);
        return NextResponse.json(
          { error: "One or more items could not be resolved to a package." },
          { status: 400 },
        );
      }
      if (itemsData.length === 0) {
        await prisma.order.delete({ where: { id: order.id } }).catch(() => undefined);
        return NextResponse.json(
          { error: "No valid cart lines — each item needs { id, name, priceTZS }." },
          { status: 400 },
        );
      }
      await prisma.orderItem.createMany({ data: itemsData });
      persistedId = order.id;
    } catch (e) {
      // Order row was created but items failed unexpectedly (not the
      // 400-resolve path above, which early-returns) — roll back so we
      // never leave a half-order, then report a 500.
      if (createdOrderId !== null) {
        await prisma.order.delete({ where: { id: createdOrderId } }).catch(() => undefined);
        console.error(`Order items persist failed for ${maskPhone(phone)}:`, logErrorInfo(e));
        return NextResponse.json(
          { error: "Failed to save order items" },
          { status: 500 },
        );
      }
      // No DB in preview / offline — keep the shop working in mock mode.
      console.error(`Order persist failed for ${maskPhone(phone)} (mock fallback):`, logErrorInfo(e));
      mock = true;
    }

    return NextResponse.json(
      {
        orderId: orderNumber,
        id,
        prismaId: persistedId,
        mock,
        status,
        stkId,
        subtotalTZS: totals.subtotalTZS,
        discountTZS: totals.discountTZS,
        totalTZS: totals.totalTZS,
        promoCode,
        promoError,
        phone,
        method,
        whatsappLink,
        message:
          status === "stk_sent"
            ? `STK push sent to ${maskPhone(phone)} (mock ${stkId}). Complete the M-Pesa PIN prompt, or finish on WhatsApp.`
            : `Order ${orderNumber} received — complete it on WhatsApp.`,
      },
      { status: 201 },
    );
  } catch (e) {
    console.error("Error creating order:", logErrorInfo(e));
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 },
    );
  }
}
