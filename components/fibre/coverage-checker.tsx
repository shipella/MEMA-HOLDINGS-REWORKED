"use client";

/**
 * MEMA coverage-checker — canonical VodaFibre eligibility widget.
 *
 * Inputs: ward/area + phone. Mock rule (mirrors `lib/fibre/coverage.ts`
 * and `POST /api/coverage`): Kigamboni / Goba / Dodoma / Mlimwa C /
 * Bagamoyo / Tegeta → eligible with tier recommendations
 * (Essential VF30–50, Family VF75–100, Premium VF200). Anything else →
 * free-callback triage.
 *
 * Design: MEMA red theme (#E60000), 48px CTA (h-12), EN/SW toggle.
 * Tries the API first, falls back to the local mock so the widget never
 * breaks offline.
 */

import * as React from "react";
import { CheckCircle2, MapPin, PhoneCall, Wifi } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatTZS } from "@/lib/data/products";
import {
  checkCoverage,
  coverageMessage,
  getTierGroups,
  type CoverageLang,
} from "@/lib/fibre/coverage";
import { getShopWhatsApp } from "@/lib/constants";
import { validateMpesaPhone } from "@/lib/store/cart";
import { cn } from "@/lib/utils";

export type { CoverageLang };

export interface CoverageCheckerProps {
  lang?: CoverageLang;
  className?: string;
  defaultWard?: string;
}

interface ApiCoverageResponse {
  eligible: boolean;
  tiers?: { id: string; downMbps: number; priceTZS: number; tier: string }[];
  message?: string;
  matchedArea?: string | null;
}

const STRINGS: Record<
  CoverageLang,
  {
    title: string;
    subtitle: string;
    wardLabel: string;
    wardPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    cta: string;
    checking: string;
    wardRequired: string;
    freeRouter: string;
    callbackCta: string;
    whatsappCta: string;
    perMonth: string;
  }
> = {
  en: {
    title: "Check VodaFibre coverage",
    subtitle: "Type your ward / street — instant answer, free router on every tier.",
    wardLabel: "Ward / area",
    wardPlaceholder: "e.g. Kigamboni, Goba, Tegeta…",
    phoneLabel: "Phone (M-Pesa)",
    phonePlaceholder: "0754 000 000",
    cta: "Check coverage",
    checking: "Checking…",
    wardRequired: "Please enter your ward or street.",
    freeRouter: "Free router + install within 5 days",
    callbackCta: "Request free callback",
    whatsappCta: "Order on WhatsApp",
    perMonth: "/mo",
  },
  sw: {
    title: "Angalia coverage ya VodaFibre",
    subtitle: "Andika kata / mtaa — jibu papo hapo, ruta bure kila kifurushi.",
    wardLabel: "Kata / eneo",
    wardPlaceholder: "mf. Kigamboni, Goba, Tegeta…",
    phoneLabel: "Simu (M-Pesa)",
    phonePlaceholder: "0754 000 000",
    cta: "Angalia coverage",
    checking: "Inaangalia…",
    wardRequired: "Tafadhali andika kata au mtaa wako.",
    freeRouter: "Ruta bure + usakinishaji ndani ya siku 5",
    callbackCta: "Omba kupigiwa bure",
    whatsappCta: "Agiza WhatsApp",
    perMonth: "/mwezi",
  },
};

const SHOP_WHATSAPP = getShopWhatsApp();

export function CoverageChecker({
  lang: initialLang = "en",
  className,
  defaultWard = "",
}: CoverageCheckerProps) {
  const [lang, setLang] = React.useState<CoverageLang>(initialLang);
  const [ward, setWard] = React.useState(defaultWard);
  const [phone, setPhone] = React.useState("");
  const [wardError, setWardError] = React.useState<string | null>(null);
  const [phoneError, setPhoneError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<{
    eligible: boolean;
    message: string;
    matchedArea: string | null;
  } | null>(null);

  const t = STRINGS[lang];
  const groups = React.useMemo(() => getTierGroups(), []);

  async function handleCheck(event: React.FormEvent) {
    event.preventDefault();
    const trimmedWard = ward.trim();
    if (!trimmedWard) {
      setWardError(t.wardRequired);
      return;
    }
    setWardError(null);

    // Phone is optional for a coverage check — validate only when typed.
    if (phone.trim()) {
      const check = validateMpesaPhone(phone);
      if (!check.valid) {
        setPhoneError(check.error);
        return;
      }
      setPhoneError(null);
    } else {
      setPhoneError(null);
    }

    setLoading(true);
    try {
      const res = await fetch("/api/coverage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ward: trimmedWard, phone: phone.trim() || undefined, lang }),
      });
      if (!res.ok) throw new Error(`coverage API ${res.status}`);
      const data = (await res.json()) as ApiCoverageResponse;
      setResult({
        eligible: Boolean(data.eligible),
        message:
          data.message ??
          coverageMessage(Boolean(data.eligible), lang, data.matchedArea ?? null),
        matchedArea: data.matchedArea ?? null,
      });
    } catch (e) {
      // Offline / API down — identical mock on the client so UX never breaks.
      console.error("coverage API failed, using local fallback:", e);
      const local = checkCoverage(trimmedWard);
      setResult({
        eligible: local.eligible,
        message: coverageMessage(local.eligible, lang, local.matchedArea),
        matchedArea: local.matchedArea,
      });
    } finally {
      setLoading(false);
    }
  }

  const whatsappLink = React.useMemo(() => {
    const text =
      lang === "sw"
        ? `Habari MEMA! Naomba VodaFibre — kata: ${(result?.matchedArea ?? ward.trim()) || "—"}, simu: ${phone.trim() || "—"}`
        : `Hello MEMA! I need VodaFibre — area: ${(result?.matchedArea ?? ward.trim()) || "—"}, phone: ${phone.trim() || "—"}`;
    return `https://wa.me/${SHOP_WHATSAPP.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
  }, [lang, result, ward, phone]);

  return (
    <Card className={cn("overflow-hidden rounded-2xl border-border", className)}>
      <div className="flex items-center justify-between bg-[#E60000] px-6 py-3 text-white">
        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em]">
          <Wifi className="h-4 w-4" aria-hidden />
          VodaFibre
        </span>
        <div className="flex gap-1" role="group" aria-label="Language / Lugha">
          {(["en", "sw"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              aria-pressed={lang === l}
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-bold uppercase",
                lang === l ? "bg-white text-[#E60000]" : "bg-white/20 text-white hover:bg-white/30",
              )}
            >
              {l === "en" ? "EN" : "SW"}
            </button>
          ))}
        </div>
      </div>

      <CardContent className="px-6 pb-6 pt-5">
        <h3 className="text-lg font-extrabold text-foreground">{t.title}</h3>
        <p className="mb-5 mt-1 text-sm text-muted-foreground">{t.subtitle}</p>

        <form onSubmit={handleCheck} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="coverage-ward">{t.wardLabel}</Label>
              <div className="relative">
                <MapPin
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="coverage-ward"
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  placeholder={t.wardPlaceholder}
                  autoComplete="address-level2"
                  aria-invalid={Boolean(wardError)}
                  className="pl-9"
                />
              </div>
              {wardError ? (
                <p role="alert" className="text-xs font-medium text-[#E60000]">
                  {wardError}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="coverage-phone">{t.phoneLabel}</Label>
              <div className="relative">
                <PhoneCall
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="coverage-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.phonePlaceholder}
                  autoComplete="tel"
                  inputMode="tel"
                  aria-invalid={Boolean(phoneError)}
                  className="pl-9"
                />
              </div>
              {phoneError ? (
                <p role="alert" className="text-xs font-medium text-[#E60000]">
                  {phoneError}
                </p>
              ) : null}
            </div>
          </div>

          {/* 48px red CTA */}
          <Button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-full bg-[#E60000] text-sm font-bold uppercase tracking-wide text-white shadow-[0_8px_32px_-8px_rgb(230_0_0/0.35)] hover:bg-[#B91C1C] disabled:opacity-60"
          >
            {loading ? t.checking : t.cta}
          </Button>
        </form>

        {result ? (
          <div aria-live="polite" className="mt-5 rounded-xl border border-border bg-secondary/40 p-4">
            <p className="flex items-start gap-2 text-sm font-semibold text-foreground">
              <CheckCircle2
                className={cn("mt-0.5 h-4 w-4 shrink-0", result.eligible ? "text-emerald-600" : "text-[#E60000]")}
                aria-hidden
              />
              {result.message}
            </p>

            {result.eligible ? (
              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge className="bg-[#E60000]/10 text-[#E60000] hover:bg-[#E60000]/10">
                    Essential · VF30–50
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {groups.essential.map((g) => `${g.id} ${formatTZS(g.priceTZS)}`).join(" · ")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-[#E60000] text-white hover:bg-[#E60000]">
                    Family · VF75–100
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {groups.family.map((g) => `${g.id} ${formatTZS(g.priceTZS)}`).join(" · ")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">Premium · VF200</Badge>
                  <span className="text-xs text-muted-foreground">
                    {groups.premium.map((g) => `${g.id} ${formatTZS(g.priceTZS)}`).join(" · ")}
                  </span>
                </div>
                <p className="pt-1 text-xs font-medium text-muted-foreground">{t.freeRouter}</p>
              </div>
            ) : null}

            <Button
              asChild
              className="mt-4 h-12 w-full rounded-full border border-border bg-transparent text-sm font-bold uppercase tracking-wide text-foreground hover:border-[#E60000] hover:bg-[#E60000] hover:text-white"
            >
              <a href={whatsappLink} target="_blank" rel="noreferrer">
                {result.eligible ? t.whatsappCta : t.callbackCta}
              </a>
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default CoverageChecker;
