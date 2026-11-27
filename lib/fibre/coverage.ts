/**
 * MEMA fibre coverage — shared mock logic.
 *
 * Single source of truth for VodaFibre eligibility, reused by:
 *  - `app/api/coverage/route.ts` (server)
 *  - `components/fibre/coverage-checker.tsx` (client fallback)
 *
 * Mock rule (no GIS keys): eligible when the ward/area mentions one of the
 * live VodaFibre zones. Everything else → callback triage.
 */

import { FIBRE_TIERS, type IFibreTier } from "@/lib/data/products";

export type CoverageLang = "en" | "sw";

/** Live VodaFibre zones (lowercase keywords for partial matching). */
export const COVERED_AREA_KEYWORDS = [
  "kigamboni",
  "goba",
  "dodoma",
  "mlimwa",
  "bagamoyo",
  "tegeta",
] as const;

/** Display names for the covered zones. */
export const COVERED_AREA_LABELS: Record<string, string> = {
  kigamboni: "Kigamboni",
  goba: "Goba",
  dodoma: "Dodoma",
  mlimwa: "Mlimwa C",
  bagamoyo: "Bagamoyo",
  tegeta: "Tegeta",
};

export interface CoverageResult {
  eligible: boolean;
  /** Canonical matched zone label, or null when not covered. */
  matchedArea: string | null;
  /** Normalised ward input (trimmed). */
  ward: string;
}

function normalizeWard(ward: string): string {
  return (ward ?? "").trim().toLowerCase();
}

/**
 * Check whether a ward/area string falls inside a live VodaFibre zone.
 * Case-insensitive partial match so "Kigamboni — Vijibweni" still hits.
 */
export function checkCoverage(ward: string): CoverageResult {
  const raw = (ward ?? "").trim();
  const needle = normalizeWard(ward);
  if (!needle) return { eligible: false, matchedArea: null, ward: raw };
  for (const keyword of COVERED_AREA_KEYWORDS) {
    if (needle.includes(keyword)) {
      return {
        eligible: true,
        matchedArea: COVERED_AREA_LABELS[keyword] ?? keyword,
        ward: raw,
      };
    }
  }
  return { eligible: false, matchedArea: null, ward: raw };
}

/** Tier groups for the recommendation panel. */
export interface TierGroups {
  essential: IFibreTier[];
  family: IFibreTier[];
  premium: IFibreTier[];
}

/** Group FIBRE_TIERS into Essential (VF30–50) / Family (VF75–100) / Premium (VF200). */
export function getTierGroups(): TierGroups {
  return {
    essential: FIBRE_TIERS.filter((t) => t.tier === "Essential"),
    family: FIBRE_TIERS.filter((t) => t.tier === "Family"),
    premium: FIBRE_TIERS.filter((t) => t.tier === "Premium"),
  };
}

/**
 * Localised coverage message.
 * @param eligible - result of checkCoverage
 * @param lang - en | sw
 * @param matchedArea - zone label when eligible
 */
export function coverageMessage(
  eligible: boolean,
  lang: CoverageLang,
  matchedArea: string | null,
): string {
  if (eligible) {
    return lang === "sw"
      ? `Hongera! Fibre inapatikana ${matchedArea ?? "kwako"} — chagua kifurushi hapa chini. Ruta bure + usakinishaji ndani ya siku 5.`
      : `Good news! Fibre is live in ${matchedArea ?? "your area"} — pick a plan below. Free router + install within 5 days.`;
  }
  return lang === "sw"
    ? "Kwa sasa fibre haijafika kwako — tuachie namba, tutakupigia kwa ajili ya ukaguzi wa eneo (callback bure)."
    : "Fibre isn't live at your address yet — leave your number and we'll call you back for a free site survey.";
}
