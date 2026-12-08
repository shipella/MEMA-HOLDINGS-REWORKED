import { NextResponse } from "next/server"
import { publicCatalogue, commerceError } from "@/lib/commerce/server"
export const dynamic = "force-dynamic"
export async function GET() {
  try { return NextResponse.json(await publicCatalogue(), { headers: { "Cache-Control": "no-store" } }) }
  catch (e) { return commerceError(e) }
}
