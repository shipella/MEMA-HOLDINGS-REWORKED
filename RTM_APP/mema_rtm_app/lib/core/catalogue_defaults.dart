import 'models.dart';

/// Fallback catalogue (mirrors the live CRM catalogue), used until the CRM catalogue loads
/// and as the fallback when the API is unreachable.
const fallbackFwaPackages = <PackageOption>[
  PackageOption(
    id: 'pkg-4g-special-znz',
    name: '4G Special (ZNZ) — 10 Mbps',
    priceTzs: 70000,
    detail: '10 Mbps',
    line: 'FWA',
  ),
  PackageOption(
    id: 'pkg-4g-premium',
    name: '4G Premium — 20 Mbps',
    priceTzs: 115000,
    detail: '20 Mbps',
    line: 'FWA',
  ),
  PackageOption(
    id: 'pkg-5g-basic',
    name: '5G Basic — 30 Mbps',
    priceTzs: 120000,
    detail: '30 Mbps',
    line: 'FWA',
  ),
  PackageOption(
    id: 'pkg-5g-standard',
    name: '5G Standard — 50 Mbps',
    priceTzs: 150000,
    detail: '50 Mbps',
    line: 'FWA',
  ),
  PackageOption(
    id: 'pkg-5g-premium',
    name: '5G Premium — 100 Mbps',
    priceTzs: 250000,
    detail: '100 Mbps',
    line: 'FWA',
  ),
  PackageOption(
    id: 'pkg-5g-pro',
    name: '5G Pro — 200 Mbps',
    priceTzs: 400000,
    detail: '200 Mbps',
    line: 'FWA',
  ),
  PackageOption(
    id: 'pkg-5g-ultimate',
    name: '5G Ultimate — 350 Mbps',
    priceTzs: 600000,
    detail: '350 Mbps',
    line: 'FWA',
  ),
];

const fallbackSmeCombos = <PackageOption>[
  PackageOption(
    id: 'sme-integrated-15000',
    name: 'SME Combo Integrated — TSh 15,000',
    priceTzs: 15000,
    detail: '500 minutes (all networks) · 7 GB data · 100 SMS · 30 days',
    line: 'SME',
  ),
  PackageOption(
    id: 'sme-integrated-30000',
    name: 'SME Combo Integrated — TSh 30,000',
    priceTzs: 30000,
    detail: '1,500 minutes (all networks) · 20 GB data · 100 SMS · 30 days',
    line: 'SME',
  ),
  PackageOption(
    id: 'sme-integrated-50000',
    name: 'SME Combo Integrated — TSh 50,000',
    priceTzs: 50000,
    detail: '2,000 minutes (all networks) · 50 GB data · 100 SMS · 30 days',
    line: 'SME',
  ),
  PackageOption(
    id: 'sme-integrated-100000',
    name: 'SME Combo Integrated — TSh 100,000',
    priceTzs: 100000,
    detail: '8,000 minutes (all networks) · 120 GB data · 100 SMS · 30 days',
    line: 'SME',
  ),
  PackageOption(
    id: 'sme-data-15000',
    name: 'SME Combo Data — TSh 15,000',
    priceTzs: 15000,
    detail: '10 GB data · 30 days',
    line: 'SME',
  ),
  PackageOption(
    id: 'sme-data-50000',
    name: 'SME Combo Data — TSh 50,000',
    priceTzs: 50000,
    detail: '60 GB data · 30 days',
    line: 'SME',
  ),
  PackageOption(
    id: 'sme-data-100000',
    name: 'SME Combo Data — TSh 100,000',
    priceTzs: 100000,
    detail: '150 GB data · 30 days',
    line: 'SME',
  ),
];
