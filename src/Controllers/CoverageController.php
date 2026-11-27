<?php
/**
 * MEMA Holdings — CoverageController (T9).
 * Vanilla PHP, no framework. Mock VodaFibre eligibility
 * (same rule as lib/fibre/coverage.ts): eligible when the ward
 * contains kigamboni|goba|dodoma|mlimwa|bagamoyo|tegeta
 * (case-insensitive partial). Else callback triage.
 * Limit 30/h per IP → 429. Phone optional (validated when present).
 */

declare(strict_types=1);

namespace Mema\Controllers;

use Mema\Middleware\RateLimit;
use Mema\Validation\Validator;

class CoverageController
{
    /** @var array<int,string> */
    public const COVERED_KEYWORDS = ['kigamboni', 'goba', 'dodoma', 'mlimwa', 'bagamoyo', 'tegeta'];

    /** @var array<int,array{id:string,downMbps:int,priceTZS:int,tier:string,nameEn:string,nameSw:string}> */
    public const TIERS = [
        ['id' => 'VF30', 'downMbps' => 30, 'priceTZS' => 55000, 'tier' => 'Essential', 'nameEn' => 'VF30 — 30 Mbps Essential', 'nameSw' => 'VF30 — 30 Mbps Muhimu'],
        ['id' => 'VF50', 'downMbps' => 50, 'priceTZS' => 70000, 'tier' => 'Essential', 'nameEn' => 'VF50 — 50 Mbps Essential', 'nameSw' => 'VF50 — 50 Mbps Muhimu'],
        ['id' => 'VF75', 'downMbps' => 75, 'priceTZS' => 100000, 'tier' => 'Family', 'nameEn' => 'VF75 — 75 Mbps Family', 'nameSw' => 'VF75 — 75 Mbps Familia'],
        ['id' => 'VF100', 'downMbps' => 100, 'priceTZS' => 130000, 'tier' => 'Family', 'nameEn' => 'VF100 — 100 Mbps Family', 'nameSw' => 'VF100 — 100 Mbps Familia'],
        ['id' => 'VF200', 'downMbps' => 200, 'priceTZS' => 240000, 'tier' => 'Premium', 'nameEn' => 'VF200 — 200 Mbps Premium', 'nameSw' => 'VF200 — 200 Mbps Premium'],
    ];

    /**
     * @param array<string,mixed> $body
     * @return array{status:int,result:array<string,mixed>}
     */
    public function check(array $body, ?string $clientIp = null): array
    {
        $ip = $clientIp ?? RateLimit::clientIp();
        if (!RateLimit::allow(RateLimit::key('coverage', $ip), 30, 60 * 60 * 1000)) {
            return ['status' => 429, 'result' => ['error' => 'Too many requests']];
        }
        $lang = (($body['lang'] ?? '') === 'sw') ? 'sw' : 'en';
        $ward = mb_substr(trim((string) ($body['ward'] ?? ($body['area'] ?? ''))), 0, 200);
        if ($ward === '') {
            $err = $lang === 'sw' ? 'Kata / eneo linahitajika.' : 'Ward / area is required.';
            return ['status' => 400, 'result' => ['error' => $err]];
        }
        $phone = null;
        if (isset($body['phone']) && trim((string) $body['phone']) !== '') {
            $check = Validator::validateTzPhone((string) $body['phone']);
            if (!$check['valid']) {
                return ['status' => 400, 'result' => ['error' => $check['error']]];
            }
            $phone = $check['normalized'];
        }
        $lower = mb_strtolower($ward);
        $matched = null;
        foreach (self::COVERED_KEYWORDS as $kw) {
            if (str_contains($lower, $kw)) {
                $matched = ucfirst($kw);
                break;
            }
        }
        $eligible = $matched !== null;
        $tiers = array_map(static fn(array $t): array => [
            'id' => $t['id'], 'downMbps' => $t['downMbps'], 'priceTZS' => $t['priceTZS'],
            'tier' => $t['tier'], 'name' => $lang === 'sw' ? $t['nameSw'] : $t['nameEn'],
        ], self::TIERS);
        if ($eligible) {
            $message = $lang === 'sw'
                ? "Habari njema! Fibre ipo {$matched} — chagua kifurushi hapa chini. Ruta bure + usakinishaji ndani ya siku 5."
                : "Good news! Fibre is live in {$matched} — pick a plan below. Free router + install within 5 days.";
        } else {
            $message = $lang === 'sw'
                ? 'Samahani — Fibre bado haijafika eneo lako. Tuachie namba yako na tutakupigia kwa suluhisho la 4G/5G.'
                : 'Sorry — fibre is not live in your area yet. Leave your number and we will call with a 4G/5G option.';
        }
        return ['status' => 200, 'result' => [
            'eligible' => $eligible,
            'matchedArea' => $matched,
            'ward' => $ward,
            'phone' => $phone,
            'tiers' => $tiers,
            'message' => $message,
        ]];
    }
}
