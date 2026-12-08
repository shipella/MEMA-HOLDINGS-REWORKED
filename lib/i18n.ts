/**
 * MEMA i18n — EN/SW bilingual core (T11).
 *
 * - Persists to `mema_lang` (same key the navbar + homepage already use).
 * - Broadcasts `mema:lang` CustomEvent so every section stays in sync.
 * - `formatTZS` is NOT duplicated here — re-exported from
 *   `@/lib/data/products` (single source of truth).
 * - Dictionaries live in `dictionaries/en.json` + `dictionaries/sw.json`
 *   with identical key shapes (full homepage coverage).
 *
 * Build-safe: zero new dependencies, client-safe guards for SSR.
 */

"use client";

import { useEffect, useState } from "react";
import en from "@/dictionaries/en.json";
import sw from "@/dictionaries/sw.json";
import { formatTZS as formatTZSBase } from "@/lib/data/products";

export type Lang = "en" | "sw";

export const LANG_KEY = "mema_lang";
export const LANG_EVENT = "mema:lang";

/** Re-export — reuse, don't duplicate. `TSh 105,000` formatting. */
export const formatTZS = formatTZSBase;

/* ------------------------------------------------------------------ */
/* Get / set                                                           */
/* ------------------------------------------------------------------ */

/** Read persisted language. SSR-safe — returns "en" on the server. */
export function getLang(): Lang {
  if (typeof window === "undefined") return "en";
  try {
    return window.localStorage.getItem(LANG_KEY) === "sw" ? "sw" : "en";
  } catch {
    return "en";
  }
}

/**
 * Persist language + notify all `useLang` listeners.
 * Never throws (storage may be unavailable in private mode).
 */
export function setLang(next: Lang): void {
  if (next !== "en" && next !== "sw") {
    throw new Error(`[i18n] setLang expects "en" | "sw", received: ${String(next)}`);
  }
  if (typeof document !== "undefined") document.documentElement.lang = next
  try {
    window.localStorage.setItem(LANG_KEY, next);
  } catch {
    /* storage unavailable — lang still applies for this session */
  }
  try {
    window.dispatchEvent(new CustomEvent<Lang>(LANG_EVENT, { detail: next }));
  } catch {
    /* ignore — no listeners */
  }
}

/* ------------------------------------------------------------------ */
/* Hook                                                                */
/* ------------------------------------------------------------------ */

/**
 * Reactive language hook — subscribes to `mema:lang` events
 * (dispatched by the navbar toggle).
 *
 * @example
 * const lang = useLang();
 * const copy = lang === "sw" ? "Nunua" : "Buy now";
 */
export function useLang(initial: Lang = "en"): Lang {
  const [lang, setLangState] = useState<Lang>(initial);

  useEffect(() => {
    setLangState(getLang());
    document.documentElement.lang = getLang();
    const onLang = (e: Event) => {
      const next = (e as CustomEvent<Lang>).detail;
      if (next === "en" || next === "sw") setLangState(next);
    };
    window.addEventListener(LANG_EVENT, onLang);
    return () => window.removeEventListener(LANG_EVENT, onLang);
  }, []);

  return lang;
}

/** Backwards-compatible alias for `app/page.tsx` (`useMemaLang`). */
export const useMemaLang = useLang;

/* ------------------------------------------------------------------ */
/* Dictionaries                                                        */
/* ------------------------------------------------------------------ */

export type Dictionary = typeof en;

/** Return the full dictionary for a language. */
export function getDictionary(lang: Lang): Dictionary {
  return lang === "sw" ? (sw as unknown as Dictionary) : en;
}

/**
 * Pick a localized `{ en, sw }` object — the shape used across
 * `lib/data/products.ts`, hero slides and commerce cards.
 */
export function pick<T>(v: { en: T; sw: T }, lang: Lang): T {
  if (!v || typeof v !== "object" || !("en" in v) || !("sw" in v)) {
    throw new Error("[i18n] pick() expects { en, sw }");
  }
  return lang === "sw" ? v.sw : v.en;
}

/** Alias — same as `pick`, reads better for inline copy. */
export const localized = pick;

/**
 * Shorthand for inline EN/SW strings:
 * `t("Buy now", "Nunua", lang)`.
 */
export function t(enText: string, swText: string, lang: Lang): string {
  if (typeof enText !== "string" || typeof swText !== "string") {
    throw new Error("[i18n] t() expects (en: string, sw: string, lang)");
  }
  return lang === "sw" ? swText : enText;
}

/**
 * Dotted-path lookup into the JSON dictionaries, e.g.
 * `tx("nav.products", "sw") → "Bidhaa"`.
 * Returns `fallback` (or the path itself) when the key is missing
 * instead of throwing, so a missing key never breaks a render.
 */
export function tx(path: string, lang: Lang, fallback?: string): string {
  if (typeof path !== "string" || path.length === 0) return fallback ?? "";
  const dict = getDictionary(lang) as unknown as Record<string, unknown>;
  const parts = path.split(".");
  let node: unknown = dict;
  for (const part of parts) {
    if (node !== null && typeof node === "object" && part in (node as Record<string, unknown>)) {
      node = (node as Record<string, unknown>)[part];
    } else {
      return fallback ?? path;
    }
  }
  return typeof node === "string" ? node : (fallback ?? path);
}
