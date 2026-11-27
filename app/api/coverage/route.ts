import { NextResponse } from "next/server";

import { FIBRE_TIERS } from "@/lib/data/products";
import {
  checkCoverage,
  coverageMessage,
  type CoverageLang,
} from "@/lib/fibre/coverage";
import { getClientIp, logErrorInfo, rateLimit } from "@/lib/rate-limit";
import { validateMpesaPhone } from "@/lib/store/cart";

interface CoverageBody {
  ward?: unknown;
  area?: unknown;
  phone?: unknown;
  lang?: unknown;
}

function parseLang(value: unknown): CoverageLang {
  return value === "sw" ? "sw" : "en";
}

/** Read JSON first, fall back to formData (same pattern as leads route). */
async function readBody(request: Request): Promise<CoverageBody> {
  const contentType = request.headers.get("content-type") ?? "";
  try {
    if (contentType.includes("application/json")) {
      return (await request.json()) as CoverageBody;
    }
    const form = await request.formData();
    return {
      ward: form.get("ward") ?? form.get("area"),
      phone: form.get("phone"),
      lang: form.get("lang"),
    };
  } catch {
    return {};
  }
}

/**
 * POST /api/coverage — mock VodaFibre eligibility.
 * Body: { ward, phone?, lang?: "en" | "sw" }
 * Returns: { eligible, tiers, message, matchedArea }
 */
export async function POST(request: Request) {
  try {
    if (!rateLimit(`coverage:${getClientIp(request)}`, 30, 60 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }
    const body = await readBody(request);
    const rawWard =
      typeof body.ward === "string"
        ? body.ward
        : typeof body.area === "string"
          ? body.area
          : "";    const lang = parseLang(body.lang);
    const ward = rawWard.trim().slice(0, 200);

    if (!ward) {
      return NextResponse.json(
        {
          error:
            lang === "sw"
              ? "Kata / eneo linahitajika."
              : "Ward / area is required.",
        },
        { status: 400 },
      );
    }

    // Phone is optional — validate only when supplied.
    let phone: string | null = null;
    if (typeof body.phone === "string" && body.phone.trim()) {
      const check = validateMpesaPhone(body.phone);
      if (!check.valid || !check.normalized) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      phone = check.normalized;
    }

    const result = checkCoverage(ward);
    return NextResponse.json({
      eligible: result.eligible,
      matchedArea: result.matchedArea,
      ward: result.ward,
      phone,
      tiers: FIBRE_TIERS.map((t) => ({
        id: t.id,
        downMbps: t.downMbps,
        priceTZS: t.priceTZS,
        tier: t.tier,
        name: lang === "sw" ? t.name.sw : t.name.en,
      })),
      message: coverageMessage(result.eligible, lang, result.matchedArea),
    });
  } catch (e) {
    console.error("Error checking coverage:", logErrorInfo(e));
    return NextResponse.json(
      { error: "Failed to check coverage" },
      { status: 500 },
    );
  }
}
