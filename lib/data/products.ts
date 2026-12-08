/**
 * MEMA single source of truth — products, fibre tiers, packages, promos.
 * Replaces scattered constants in:
 *  - components/products-section.tsx (routers[])
 *  - components/packages-section.tsx (packages[])
 *  - app/products/page.tsx (routers[])
 *  - app/packages/page.tsx (packages[])
 *
 * Prices are real TZS figures from Vodacom/MEMA rate cards.
 * Images use served paths: `/assets/img/*` (routers/SME/M2M/Lipa) and
 * `/images/agri-*` (public/images). Never use `/images/*.png` router shots —
 * they 404 (T14: only agri JPGs exist under public/images).
 */

export type ProductCategory = "m2m" | "fwa" | "fibre" | "sme" | "agri" | "lipa";

export interface LocalizedName {
  en: string;
  sw: string;
}

export interface IProduct {
  id: string;
  slug: string;
  category: ProductCategory;
  name: LocalizedName;
  priceTZS: number;
  oldPriceTZS?: number;
  bonus?: string;
  bonusSw?: string;
  image: string;
  specs: string[];
  badge?: string;
  badgeSw?: string;
  kind?: "DEVICE" | "PLAN";
  billingPeriod?: "once" | "month";
  description?: string;
  network?: string;
  speedMbps?: number;
  inStock?: boolean;
  stock?: number | null;
  published?: boolean;
}

export type FibreTierLevel = "Essential" | "Family" | "Premium";

export interface IFibreTier {
  id: "VF30" | "VF50" | "VF75" | "VF100" | "VF200";
  downMbps: number;
  priceTZS: number;
  tier: FibreTierLevel;
  name: LocalizedName;
}

export interface IPackage {
  id: string;
  slug: string;
  network: "4G" | "5G";
  name: LocalizedName;
  speedMbps: number;
  priceTZS: number;
  bonus: string;
  bonusSw: string;
  popular?: boolean;
}

export interface IPromo {
  code: string;
  percentOff: number;
  description: LocalizedName;
  active: boolean;
}

/** Format a TZS amount the MEMA way: `TSh 105,000`. */
export function formatTZS(valueTZS: number): string {
  if (!Number.isFinite(valueTZS)) {
    throw new Error("formatTZS expects a finite number");
  }
  return `TSh ${Math.round(valueTZS).toLocaleString("en-US")}`;
}

/* ------------------------------------------------------------------ */
/* PRODUCTS — 6 lines: FWA (5) + SME + M2M + Fibre + Lipa + Agri (6)   */
/* ------------------------------------------------------------------ */

export const PRODUCTS: IProduct[] = [
  // ——— FWA routers ———
  {
    id: "fwa-nb216-lite",
    slug: "vodacom-nb216-lite-4g-cpe-router",
    category: "fwa",
    name: { en: "Vodacom NB216 Lite 4G CPE Router", sw: "Ruta ya Vodacom NB216 Lite 4G" },
    priceTZS: 95000,
    image: "/media/product-nb216.webp",
    specs: ["4G CPE Router", "5,000 mAh battery", "Up to 150 Mbps", "Portable device", "16 users"],
    badge: "Top Seller",
    badgeSw: "Kinauzwa Zaidi",
    bonus: "Portable — battery powered",
    bonusSw: "Inayobebeka — betri",
  },
  {
    id: "fwa-gl738",
    slug: "vodacom-gl738-4g",
    category: "fwa",
    name: { en: "Vodacom GL738 4G Router", sw: "Ruta ya Vodacom GL738 4G" },
    priceTZS: 105000,
    image: "/media/product-gl738.webp",
    specs: ["4G Router", "32 Users", "Up to 150 Mbps"],
    badge: "Budget Friendly",
    badgeSw: "Bei Nafuu",
    bonus: "Free delivery in Dar es Salaam",
    bonusSw: "Usafirishaji bure Dar es Salaam",
  },
  {
    id: "fwa-zte-k12",
    slug: "zte-k12-4g-plus",
    category: "fwa",
    name: { en: "ZTE K12 4G+ WiFi 6 Router", sw: "Ruta ya ZTE K12 4G+ WiFi 6" },
    priceTZS: 135000,
    image: "/media/product-k12.webp",
    specs: ["Universal 4G+ CPE", "WiFi 6 Technology", "Up to 150 Mbps", "32 Users", "Portable design"],
    badge: "Popular",
    badgeSw: "Maarufu",
    bonus: "Free SIM + activation",
    bonusSw: "Laini bure + usajili",
  },
  {
    id: "fwa-atel-ld571",
    slug: "atel-ld571-5g",
    category: "fwa",
    name: { en: "ATEL LD571 5G Router", sw: "Ruta ya ATEL LD571 5G" },
    priceTZS: 343000,
    image: "/media/product-ld571.webp",
    specs: ["5G Network", "High speed", "Dual Band", "32 Users", "WiFi 6"],
    badge: "Best Value",
    badgeSw: "Thamani Bora",
    bonus: "Free 5G SIM + setup",
    bonusSw: "Laini ya 5G bure + usakinishaji",
  },
  {
    id: "fwa-nokia-fastmile",
    slug: "nokia-fastmile-5g",
    category: "fwa",
    name: { en: "Nokia 5G FastMile Router", sw: "Ruta ya Nokia 5G FastMile" },
    priceTZS: 450000,
    image: "/media/product-nokia.webp",
    specs: ["5G Router", "Touch screen", "Up to 600 Mbps", "256 Users", "Universal"],
    badge: "Premium",
    badgeSw: "Premium",
    bonus: "Free installation support",
    bonusSw: "Msaada wa usakinishaji bure",
  },
  {
    id: "fwa-zte-mc888",
    slug: "zte-mc888-5g-flagship",
    category: "fwa",
    name: { en: "ZTE MC888 5G Flagship Router", sw: "Ruta ya ZTE MC888 5G Flagship" },
    priceTZS: 550000,
    oldPriceTZS: 599000,
    image: "/media/product-mc888.webp",
    specs: ["5G Router", "High speed", "Up to 3,600 Mbps", "64 Users", "WiFi 6"],
    badge: "Flagship",
    badgeSw: "Flagship",
    bonus: "Free 5G SIM + priority support",
    bonusSw: "Laini ya 5G bure + msaada wa kipaumbele",
  },

  // ——— SME bundles (Vodacom SME Broadband) ———
  {
    id: "sme-4g-20mbps",
    slug: "sme-broadband-4g-20mbps",
    category: "sme",
    name: { en: "SME Broadband 4G — 20 Mbps Unlimited", sw: "SME Broadband 4G — 20 Mbps Bila Kikomo" },
    priceTZS: 115000,
    image: "/assets/img/sme-bundles.png",
    specs: ["4G", "20 Mbps", "Unlimited data", "SME bundle"],
    badge: "SME Starter",
    badgeSw: "Mwanzo SME",
  },
  {
    id: "sme-5g-30mbps",
    slug: "sme-broadband-5g-30mbps",
    category: "sme",
    name: { en: "SME Broadband 5G — 30 Mbps Unlimited", sw: "SME Broadband 5G — 30 Mbps Bila Kikomo" },
    priceTZS: 120000,
    image: "/assets/img/sme-bundles.png",
    specs: ["5G", "30 Mbps", "Unlimited data", "SME bundle"],
    badge: "Popular",
    badgeSw: "Maarufu",
  },
  {
    id: "sme-5g-100mbps",
    slug: "sme-broadband-5g-100mbps",
    category: "sme",
    name: { en: "SME Broadband 5G — 100 Mbps Unlimited", sw: "SME Broadband 5G — 100 Mbps Bila Kikomo" },
    priceTZS: 250000,
    image: "/assets/img/sme-bundles.png",
    specs: ["5G", "100 Mbps", "Unlimited data", "SME bundle"],
    badge: "Growth",
    badgeSw: "Ukuaji",
  },
  {
    id: "sme-fibre-50mbps",
    slug: "sme-fibre-50mbps",
    category: "sme",
    name: { en: "SME Fibre — 50 Mbps Unlimited", sw: "SME Fibre — 50 Mbps Bila Kikomo" },
    priceTZS: 185000,
    image: "/assets/img/sme-bundles.png",
    specs: ["Fibre", "50 Mbps", "Unlimited data", "Free router"],
    badge: "Fibre",
    badgeSw: "Fibre",
  },

  // ——— M2M (machine-to-machine + bulk airtime/SMS) ———
  {
    id: "m2m-master-airtime-100",
    slug: "m2m-master-airtime-100k",
    category: "m2m",
    name: { en: "Master Airtime 100,000 — Bulk Distribution", sw: "Airtime Jumla 100,000 — Usambazaji" },
    priceTZS: 100000,
    image: "/assets/img/master-airtime.png",
    specs: ["100,000 TSh airtime", "90 days validity", "Corporate / reseller"],
    badge: "M2M",
    badgeSw: "M2M",
  },
  {
    id: "m2m-bulk-sms-1000",
    slug: "m2m-bulk-sms-1000",
    category: "m2m",
    name: { en: "Bulk SMS 1,000 Pack", sw: "SMS Jumla 1,000" },
    priceTZS: 25000,
    image: "/assets/img/bulk-sms.png",
    specs: ["1,000 SMS", "90 days validity", "Promo + transactional"],
    badge: "M2M",
    badgeSw: "M2M",
  },
  {
    id: "m2m-sim-managed",
    slug: "m2m-managed-sim",
    category: "m2m",
    name: { en: "Managed M2M SIM — IoT Starter", sw: "Laini ya M2M — IoT Mwanzo" },
    priceTZS: 10000,
    image: "/assets/img/router-4g.png",
    specs: ["M2M SIM", "Remote management", "Works in 4G routers & trackers"],
    badge: "IoT",
    badgeSw: "IoT",
    bonus: "Free portal onboarding",
    bonusSw: "Usajili wa portal bure",
  },

  // ——— VodaFibre (entry anchor; full tiers in FIBRE_TIERS) ———
  {
    id: "fibre-vf30-home",
    slug: "vodafibre-vf30-home",
    category: "fibre",
    name: { en: "VodaFibre Home — 30 Mbps + Free Router", sw: "VodaFibre Nyumbani — 30 Mbps + Ruta Bure" },
    priceTZS: 55000,
    image: "/assets/img/vodacom-logo.png",
    specs: ["30 Mbps", "Unlimited", "Free router", "30 days"],
    badge: "Fibre",
    badgeSw: "Fibre",
    bonus: "Free router + installation",
    bonusSw: "Ruta bure + usakinishaji",
  },

  // ——— Lipa (M-Pesa Till) ———
  {
    id: "lipa-till-reg",
    slug: "lipa-mpesa-till-free-reg",
    category: "lipa",
    name: { en: "Lipa na M-Pesa Till — Free Registration", sw: "Lipa na M-Pesa Till — Usajili Bure" },
    priceTZS: 0,
    image: "/assets/img/lipa-front.png",
    specs: ["Free registration", "Till number in 24h", "QR stand included"],
    badge: "Free Reg",
    badgeSw: "Bure",
    bonus: "Free QR stand",
    bonusSw: "Kibao cha QR bure",
  },

  // ——— Agri M-Kulima e-commerce (6 categories) ———
  {
    id: "agri-beans",
    slug: "m-kulima-beans-100kg",
    category: "agri",
    name: { en: "M-Kulima Beans — 100 kg Bag", sw: "M-Kulima Maharage — Gunia 100 kg" },
    priceTZS: 240000,
    image: "/images/agri-beans.jpg",
    specs: ["100 kg bag", "Sorted & graded", "Dar delivery available"],
  },
  {
    id: "agri-grains",
    slug: "m-kulima-grains-100kg",
    category: "agri",
    name: { en: "M-Kulima Maize / Rice — 100 kg Bag", sw: "M-Kulima Mahindi / Mchele — Gunia 100 kg" },
    priceTZS: 95000,
    image: "/images/agri-grains.jpg",
    specs: ["100 kg bag", "Farm-gate sourced", "Moisture tested"],
  },
  {
    id: "agri-pulses",
    slug: "m-kulima-pulses-100kg",
    category: "agri",
    name: { en: "M-Kulima Pulses (Dengu / Choroko) — 100 kg", sw: "M-Kulima Kunde (Dengu / Choroko) — 100 kg" },
    priceTZS: 180000,
    image: "/images/agri-pulses.jpg",
    specs: ["100 kg bag", "Export grade", "EAGC partner farms"],
  },
  {
    id: "agri-oilseeds",
    slug: "m-kulima-oilseeds-100kg",
    category: "agri",
    name: { en: "M-Kulima Sunflower / Sesame — 100 kg", sw: "M-Kulima Alizeti / Ufuta — 100 kg" },
    priceTZS: 150000,
    image: "/images/agri-oilseeds.jpg",
    specs: ["100 kg bag", "High oil content", "M-Kulima verified"],
  },
  {
    id: "agri-spices",
    slug: "m-kulima-spices-50kg",
    category: "agri",
    name: { en: "M-Kulima Spices (Pilipili / Karafuu) — 50 kg", sw: "M-Kulima Viungo (Pilipili / Karafuu) — 50 kg" },
    priceTZS: 320000,
    image: "/images/agri-spices.jpg",
    specs: ["50 kg bag", "Zanzibar + mainland", "Dried & packed"],
  },
  {
    id: "agri-4cs",
    slug: "m-kulima-4cs-coffee-cashew",
    category: "agri",
    name: { en: "M-Kulima 4Cs (Coffee / Cashew) — 60 kg", sw: "M-Kulima 4Cs (Kahawa / Korosho) — 60 kg" },
    priceTZS: 450000,
    image: "/images/agri-4cs.jpg",
    specs: ["60 kg bag", "Coffee / cashew / cotton / cocoa", "Co-op direct"],
    badge: "Export",
    badgeSw: "Nje",
  },
];

/* ------------------------------------------------------------------ */
/* FIBRE TIERS — VodaFibre (free router on every tier)                 */
/* ------------------------------------------------------------------ */

export const FIBRE_TIERS: IFibreTier[] = [
  {
    id: "VF30",
    downMbps: 30,
    priceTZS: 55000,
    tier: "Essential",
    name: { en: "VF30 — 30 Mbps Essential", sw: "VF30 — 30 Mbps Muhimu" },
  },
  {
    id: "VF50",
    downMbps: 50,
    priceTZS: 70000,
    tier: "Essential",
    name: { en: "VF50 — 50 Mbps Essential", sw: "VF50 — 50 Mbps Muhimu" },
  },
  {
    id: "VF75",
    downMbps: 75,
    priceTZS: 100000,
    tier: "Family",
    name: { en: "VF75 — 75 Mbps Family", sw: "VF75 — 75 Mbps Familia" },
  },
  {
    id: "VF100",
    downMbps: 100,
    priceTZS: 130000,
    tier: "Family",
    name: { en: "VF100 — 100 Mbps Family", sw: "VF100 — 100 Mbps Familia" },
  },
  {
    id: "VF200",
    downMbps: 200,
    priceTZS: 240000,
    tier: "Premium",
    name: { en: "VF200 — 200 Mbps Premium", sw: "VF200 — 200 Mbps Premium" },
  },
];

/* ------------------------------------------------------------------ */
/* PACKAGES — 8 legacy unlimited FWA plans (pre-paid, TZS/month)       */
/* ------------------------------------------------------------------ */

export const PACKAGES: IPackage[] = [
  {
    id: "pkg-4g-special-znz",
    slug: "4g-special-znz-10mbps",
    network: "4G",
    name: { en: "4G Special (ZNZ) — 10 Mbps", sw: "4G Maalum (ZNZ) — 10 Mbps" },
    speedMbps: 10,
    priceTZS: 70000,
    bonus: "Unlimited data",
    bonusSw: "Data bila kikomo",
  },
  {
    id: "pkg-4g-premium",
    slug: "4g-premium-20mbps",
    network: "4G",
    name: { en: "4G Premium — 20 Mbps", sw: "4G Premium — 20 Mbps" },
    speedMbps: 20,
    priceTZS: 115000,
    bonus: "Unlimited data",
    bonusSw: "Data bila kikomo",
  },
  {
    id: "pkg-5g-basic",
    slug: "5g-basic-30mbps",
    network: "5G",
    name: { en: "5G Basic — 30 Mbps", sw: "5G Basic — 30 Mbps" },
    speedMbps: 30,
    priceTZS: 120000,
    bonus: "Unlimited data",
    bonusSw: "Data bila kikomo",
    popular: true,
  },
  {
    id: "pkg-5g-standard",
    slug: "5g-standard-50mbps",
    network: "5G",
    name: { en: "5G Standard — 50 Mbps", sw: "5G Standard — 50 Mbps" },
    speedMbps: 50,
    priceTZS: 150000,
    bonus: "Unlimited data",
    bonusSw: "Data bila kikomo",
  },
  {
    id: "pkg-5g-premium",
    slug: "5g-premium-100mbps",
    network: "5G",
    name: { en: "5G Premium — 100 Mbps", sw: "5G Premium — 100 Mbps" },
    speedMbps: 100,
    priceTZS: 250000,
    bonus: "Unlimited data",
    bonusSw: "Data bila kikomo",
  },
  {
    id: "pkg-5g-pro",
    slug: "5g-pro-200mbps",
    network: "5G",
    name: { en: "5G Pro — 200 Mbps", sw: "5G Pro — 200 Mbps" },
    speedMbps: 200,
    priceTZS: 400000,
    bonus: "Unlimited data",
    bonusSw: "Data bila kikomo",
  },
  {
    id: "pkg-5g-ultimate",
    slug: "5g-ultimate-350mbps",
    network: "5G",
    name: { en: "5G Ultimate — 350 Mbps", sw: "5G Ultimate — 350 Mbps" },
    speedMbps: 350,
    priceTZS: 600000,
    bonus: "Unlimited data",
    bonusSw: "Data bila kikomo",
  },
];

/* ------------------------------------------------------------------ */
/* PROMOS                                                            */
/* ------------------------------------------------------------------ */

export const PROMOS: IPromo[] = [
  {
    code: "WELCOME10",
    percentOff: 10,
    description: {
      en: "10% off your first order (routers & SME bundles)",
      sw: "Punguzo 10% oda yako ya kwanza (ruta & vifurushi SME)",
    },
    active: true,
  },
  {
    code: "FREEDELIVERY",
    percentOff: 0,
    description: {
      en: "Free delivery in Dar es Salaam",
      sw: "Usafirishaji bure Dar es Salaam",
    },
    active: true,
  },
];

/* ------------------------------------------------------------------ */
/* Selectors (keeps UI code thin)                                      */
/* ------------------------------------------------------------------ */

export function getProductBySlug(slug: string): IProduct | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function getProductsByCategory(category: ProductCategory): IProduct[] {
  return PRODUCTS.filter((p) => p.category === category);
}

export function getFibreTierById(id: IFibreTier["id"]): IFibreTier | undefined {
  return FIBRE_TIERS.find((t) => t.id === id);
}
