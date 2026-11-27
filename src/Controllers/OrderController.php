<?php
/**
 * MEMA Holdings — OrderController (T9).
 * Vanilla PHP, no framework. PDO + prepared statements only.
 *
 * Server re-prices every line from the catalogue by id/slug —
 * client-supplied prices are IGNORED. Unknown id → 400.
 * qty 1–99 (invalid coerced to 1), max 50 lines. Promo WELCOME10
 * (case-insensitive, 10% off); invalid code → 201 + promoError.
 * Mock STK push + WhatsApp wa.me/255763444442 fallback link.
 * Rate limit 10/h per IP → 429. Phones masked in logs.
 */

declare(strict_types=1);

namespace Mema\Controllers;

use PDO;
use Throwable;
use Mema\Middleware\RateLimit;
use Mema\Validation\Validator;
use Mema\Mail\Mailer;

class OrderController
{
    private ?PDO $db;
    /** @var array<string,mixed> */
    private array $config;

    public const SHOP_WHATSAPP = '255763444442';
    public const MAX_LINES = 50;
    public const MAX_QTY = 99;

    public function __construct(?PDO $db, array $config = [])
    {
        $this->db = $db;
        $this->config = $config;
    }

    /**
     * Checkout. Returns {status, result} — caller sends HTTP code.
     * @param array<string,mixed> $body
     * @return array{status:int,result:array<string,mixed>}
     */
    public function checkout(array $body, ?string $clientIp = null): array
    {
        $ip = $clientIp ?? RateLimit::clientIp();
        if (!RateLimit::allow(RateLimit::key('orders', $ip), 10, 60 * 60 * 1000)) {
            return ['status' => 429, 'result' => ['error' => 'Too many requests']];
        }

        // ── items: server-side re-price ──
        $rawItems = $body['items'] ?? null;
        if (!is_array($rawItems) || $rawItems === []) {
            return ['status' => 400, 'result' => ['error' => 'Items must be a non-empty array.']];
        }
        if (count($rawItems) > self::MAX_LINES) {
            return ['status' => 400, 'result' => ['error' => 'Too many items (max 50).']];
        }
        $lines = [];
        foreach ($rawItems as $entry) {
            if (!is_array($entry)) {
                return ['status' => 400, 'result' => ['error' => 'Each item needs { id, qty }.']];
            }
            $key = '';
            if (isset($entry['id']) && (is_string($entry['id']) || is_int($entry['id']))) {
                $key = trim((string) $entry['id']);
            } elseif (isset($entry['slug']) && is_string($entry['slug'])) {
                $key = trim($entry['slug']);
            }
            $prod = $key !== '' ? $this->resolveProduct($key) : null;
            if ($prod === null) {
                $label = $key !== '' ? mb_substr($key, 0, 80) : '(missing id/slug)';
                return ['status' => 400, 'result' => ['error' => 'Unknown product: ' . $label]];
            }
            $qtyRaw = $entry['qty'] ?? ($entry['quantity'] ?? 1);
            $qty = (is_int($qtyRaw) || (is_numeric($qtyRaw) && (int) $qtyRaw == $qtyRaw))
                ? (int) $qtyRaw : 1;
            if ($qty < 1 || $qty > self::MAX_QTY) {
                $qty = 1;
            }
            // Dedup by id (cap at 99/line).
            $found = false;
            foreach ($lines as &$l) {
                if ($l['product']['id'] === $prod['id']) {
                    $l['qty'] = min(self::MAX_QTY, $l['qty'] + $qty);
                    $found = true;
                    break;
                }
            }
            unset($l);
            if (!$found) {
                $lines[] = ['product' => $prod, 'qty' => $qty];
            }
        }
        if ($lines === []) {
            return ['status' => 400, 'result' => ['error' => 'No valid cart lines — each item needs { id, qty }.']];
        }

        // ── phone ──
        $phoneCheck = Validator::validateTzPhone((string) ($body['phone'] ?? ''));
        if (!$phoneCheck['valid']) {
            return ['status' => 400, 'result' => ['error' => $phoneCheck['error'] ?? 'Invalid phone']];
        }
        $phone = (string) $phoneCheck['normalized'];

        // ── method + promo ──
        $method = strtolower(trim((string) ($body['method'] ?? 'mpesa')));
        if (!in_array($method, Validator::ORDER_METHODS, true)) {
            $method = 'mpesa';
        }
        $rawPromo = $body['promo'] ?? ($body['promoCode'] ?? null);
        $rawPromo = is_string($rawPromo) ? trim($rawPromo) : null;
        $promoCode = null;
        $promoError = null;
        if ($rawPromo !== null && $rawPromo !== '') {
            if (strtoupper($rawPromo) === 'WELCOME10') {
                $promoCode = 'WELCOME10';
            } else {
                $promoError = 'Code ' . strtoupper(mb_substr($rawPromo, 0, 40)) . ' is not valid';
            }
        }

        $customerName = isset($body['customerName']) && trim((string) $body['customerName']) !== ''
            ? mb_substr(trim((string) $body['customerName']), 0, 120)
            : 'WhatsApp customer';
        $customerEmail = isset($body['customerEmail']) ? mb_substr(trim((string) $body['customerEmail']), 0, 160) : '';
        if ($customerEmail !== '' && !Validator::validateEmail($customerEmail, false)) {
            return ['status' => 400, 'result' => ['error' => 'Invalid email address.']];
        }

        // ── totals (server prices only) ──
        $subtotal = 0;
        foreach ($lines as $l) {
            $subtotal += ((int) $l['product']['priceTZS']) * $l['qty'];
        }
        $discount = $promoCode === 'WELCOME10' ? (int) round($subtotal * 0.10) : 0;
        $total = max(0, $subtotal - $discount);

        $orderNumber = $this->generateOrderNumber();
        $isMpesa = $method === 'mpesa';
        $status = $isMpesa ? 'stk_sent' : 'pending';
        $stkId = $isMpesa ? $this->mockStkId() : null;
        $whatsappLink = $this->buildWhatsAppLink($lines, $subtotal, $discount, $total, $phone, $method, $orderNumber, $customerName);

        $itemSummary = mb_substr(implode('; ', array_map(
            static fn(array $l): string => $l['product']['name'] . ' x' . $l['qty'],
            $lines
        )), 0, 500);

        // ── persist (PDO tx) with mock fallback when DB is down ──
        $persistedId = null;
        $mock = false;
        if ($this->db instanceof PDO) {
            try {
                $persistedId = $this->persist($orderNumber, $customerName, $customerEmail, $phone, $total, $method, $promoCode, $stkId, $itemSummary, $lines);
            } catch (Throwable $e) {
                error_log('[MEMA][Order] persist failed for ' . Validator::maskPhone($phone) . ': ' . Validator::logErrorInfo($e));
                // Keep the shop working in preview/offline (mock mode).
                $mock = true;
            }
        } else {
            $mock = true;
        }

        // ── Auto-mail receipt to info@mema.co.tz (post-commit, best-effort, never in tx) ──
        $this->sendOrderMails($orderNumber, $customerName, $customerEmail, $phone, $itemSummary, $lines, $subtotal, $discount, $total, $method, $promoCode, $stkId, $whatsappLink);

        $masked = Validator::maskPhone($phone);
        $message = $status === 'stk_sent'
            ? "STK push sent to {$masked} (mock {$stkId}). Complete the M-Pesa PIN prompt, or finish on WhatsApp."
            : "Order {$orderNumber} received — complete it on WhatsApp.";

        return ['status' => 201, 'result' => [
            'orderId' => $orderNumber,
            'prismaId' => $persistedId,
            'mock' => $mock,
            'status' => $status,
            'stkId' => $stkId,
            'subtotalTZS' => $subtotal,
            'discountTZS' => $discount,
            'totalTZS' => $total,
            'promoCode' => $promoCode,
            'promoError' => $promoError,
            'phone' => $phone,
            'method' => $method,
            'whatsappLink' => $whatsappLink,
            'message' => $message,
        ]];
    }

    // ── Catalogue (DB first, static fallback) ──────────────────

    /**
     * Resolve id/slug → {id, slug, name, priceTZS}. DB products table
     * first (price NULL = Contact us → rejected for checkout), then the
     * static catalogue mirroring lib/data/products.ts.
     * @return array{id:string,slug:string,name:string,priceTZS:int}|null
     */
    private function resolveProduct(string $key): ?array
    {
        // 1) DB lookup (numeric id or slug).
        if ($this->db instanceof PDO) {
            try {
                if (ctype_digit($key)) {
                    $st = $this->db->prepare('SELECT `id`,`slug`,`name`,`price` FROM `products` WHERE `id` = :id AND `status` = \'active\' LIMIT 1');
                    $st->execute(['id' => (int) $key]);
                } else {
                    $st = $this->db->prepare('SELECT `id`,`slug`,`name`,`price` FROM `products` WHERE `slug` = :s AND `status` = \'active\' LIMIT 1');
                    $st->execute(['s' => $key]);
                }
                $row = $st->fetch();
                if (is_array($row) && $row['price'] !== null && is_numeric($row['price'])) {
                    return [
                        'id' => (string) ($row['slug'] ?? $row['id']),
                        'slug' => (string) ($row['slug'] ?? $key),
                        'name' => (string) ($row['name'] ?? $key),
                        'priceTZS' => (int) round((float) $row['price']),
                    ];
                }
            } catch (Throwable $ignored) {
            }
        }
        // 2) Static fallback (prices from Vodacom/MEMA rate cards).
        $cat = self::staticCatalogue();
        if (isset($cat[$key])) {
            return $cat[$key];
        }
        $lower = strtolower($key);
        foreach ($cat as $k => $v) {
            if (strtolower($k) === $lower) {
                return $v;
            }
        }
        return null;
    }

    /** @return array<string,array{id:string,slug:string,name:string,priceTZS:int}> */
    public static function staticCatalogue(): array
    {
        $mk = static fn(string $id, string $slug, string $name, int $price): array
            => ['id' => $id, 'slug' => $slug, 'name' => $name, 'priceTZS' => $price];
        $rows = [
            $mk('fwa-gl738', 'vodacom-gl738-4g', 'Vodacom GL738 4G Router', 105000),
            $mk('fwa-zte-k12', 'zte-k12-4g-plus', 'ZTE K12 4G+ WiFi 6 Router', 135000),
            $mk('fwa-atel-ld571', 'atel-ld571-5g', 'ATEL LD571 5G Router', 343000),
            $mk('fwa-nokia-fastmile', 'nokia-fastmile-5g', 'Nokia 5G FastMile Router', 450000),
            $mk('fwa-zte-mc888', 'zte-mc888-5g-flagship', 'ZTE MC888 5G Flagship Router', 550000),
            $mk('sme-4g-20mbps', 'sme-broadband-4g-20mbps', 'SME Broadband 4G — 20 Mbps Unlimited', 115000),
            $mk('sme-5g-30mbps', 'sme-broadband-5g-30mbps', 'SME Broadband 5G — 30 Mbps Unlimited', 120000),
            $mk('sme-5g-100mbps', 'sme-broadband-5g-100mbps', 'SME Broadband 5G — 100 Mbps Unlimited', 250000),
            $mk('sme-fibre-50mbps', 'sme-fibre-50mbps', 'SME Fibre — 50 Mbps Unlimited', 185000),
            $mk('m2m-master-airtime-100', 'm2m-master-airtime-100k', 'Master Airtime 100,000 — Bulk Distribution', 100000),
            $mk('m2m-bulk-sms-1000', 'm2m-bulk-sms-1000', 'Bulk SMS 1,000 Pack', 25000),
            $mk('m2m-sim-managed', 'm2m-managed-sim', 'Managed M2M SIM — IoT Starter', 10000),
            $mk('fibre-vf30-home', 'vodafibre-vf30-home', 'VodaFibre Home — 30 Mbps + Free Router', 55000),
            $mk('lipa-till-reg', 'lipa-mpesa-till-free-reg', 'Lipa na M-Pesa Till — Free Registration', 0),
            $mk('agri-beans', 'm-kulima-beans-100kg', 'M-Kulima Beans — 100 kg Bag', 240000),
            $mk('agri-grains', 'm-kulima-grains-100kg', 'M-Kulima Maize / Rice — 100 kg Bag', 95000),
            $mk('agri-pulses', 'm-kulima-pulses-100kg', 'M-Kulima Pulses (Dengu / Choroko) — 100 kg', 180000),
            $mk('agri-oilseeds', 'm-kulima-oilseeds-100kg', 'M-Kulima Sunflower / Sesame — 100 kg', 150000),
            $mk('agri-spices', 'm-kulima-spices-50kg', 'M-Kulima Spices (Pilipili / Karafuu) — 50 kg', 320000),
            $mk('agri-4cs', 'm-kulima-4cs-coffee-cashew', 'M-Kulima 4Cs (Coffee / Cashew) — 60 kg', 450000),
            // Packages (8 unlimited plans).
            $mk('pkg-4g-basic', '4g-basic-mifi-5mbps', '4G Basic (MiFi) — 5 Mbps', 50000),
            $mk('pkg-4g-special-znz', '4g-special-znz-10mbps', '4G Special (ZNZ) — 10 Mbps', 70000),
            $mk('pkg-4g-premium', '4g-premium-20mbps', '4G Premium — 20 Mbps', 115000),
            $mk('pkg-5g-basic', '5g-basic-30mbps', '5G Basic — 30 Mbps', 120000),
            $mk('pkg-5g-standard', '5g-standard-50mbps', '5G Standard — 50 Mbps', 150000),
            $mk('pkg-5g-premium', '5g-premium-100mbps', '5G Premium — 100 Mbps', 250000),
            $mk('pkg-5g-pro', '5g-pro-200mbps', '5G Pro — 200 Mbps', 400000),
            $mk('pkg-5g-ultimate', '5g-ultimate-350mbps', '5G Ultimate — 350 Mbps', 600000),
            // Fibre tiers (id + lowercase alias).
            $mk('VF30', 'vf30', 'VF30 — 30 Mbps Essential', 55000),
            $mk('VF50', 'vf50', 'VF50 — 50 Mbps Essential', 70000),
            $mk('VF75', 'vf75', 'VF75 — 75 Mbps Family', 100000),
            $mk('VF100', 'vf100', 'VF100 — 100 Mbps Family', 130000),
            $mk('VF200', 'vf200', 'VF200 — 200 Mbps Premium', 240000),
        ];
        $out = [];
        foreach ($rows as $r) {
            $out[$r['id']] = $r;
            $out[$r['slug']] = $r;
        }
        // fibre-VF100 cart alias (FibreTierCard adds `fibre-VF100`).
        foreach (['VF30', 'VF50', 'VF75', 'VF100', 'VF200'] as $t) {
            $out['fibre-' . $t] = $out[$t];
            $out['fibre-' . strtolower($t)] = $out[$t];
        }
        return $out;
    }

    // ── Persistence ────────────────────────────────────────────

    /**
     * @param array<int,array{product:array{id:string,slug:string,name:string,priceTZS:int},qty:int}> $lines
     * @throws \Throwable
     */
    private function persist(string $orderNumber, string $customerName, string $customerEmail, string $phone, int $total, string $method, ?string $promoCode, ?string $stkId, string $itemSummary, array $lines): int
    {
        $db = $this->db;
        assert($db instanceof PDO);
        $status = $method === 'mpesa' ? 'PROCESSING' : 'PENDING';
        $notes = implode(' | ', array_filter([
            'method=' . $method, 'promo=' . ($promoCode ?? 'none'), 'source=php-orders',
            $stkId ? 'stk=' . $stkId : null, 'items=' . $itemSummary,
        ]));
        $db->beginTransaction();
        try {
            $st = $db->prepare(
                'INSERT INTO `orders` (`order_number`,`customer_name`,`customer_email`,`customer_phone`,`total_amount`,`status`,`notes`)'
                . ' VALUES (:n,:cn,:ce,:cp,:t,:s,:notes)'
            );
            $st->execute([
                'n' => $orderNumber, 'cn' => $customerName,
                'ce' => $customerEmail !== '' ? $customerEmail : null,
                'cp' => $phone, 't' => $total, 's' => $status, 'notes' => mb_substr($notes, 0, 2000),
            ]);
            $orderId = (int) $db->lastInsertId();
            foreach ($lines as $l) {
                $productId = $this->dbProductId((string) $l['product']['slug']);
                $ist = $db->prepare(
                    'INSERT INTO `order_items` (`order_id`,`product_id`,`package_name`,`quantity`,`price`)'
                    . ' VALUES (:o,:p,:n,:q,:pr)'
                );
                $ist->execute([
                    'o' => $orderId, 'p' => $productId,
                    'n' => mb_substr((string) $l['product']['name'], 0, 191),
                    'q' => $l['qty'], 'pr' => $l['product']['priceTZS'],
                ]);
            }
            $db->commit();
            return $orderId;
        } catch (Throwable $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            throw $e;
        }
    }

    private function dbProductId(string $slug): ?int
    {
        if (!$this->db instanceof PDO) {
            return null;
        }
        try {
            $st = $this->db->prepare('SELECT `id` FROM `products` WHERE `slug` = :s LIMIT 1');
            $st->execute(['s' => $slug]);
            $row = $st->fetch();
            return is_array($row) && isset($row['id']) ? (int) $row['id'] : null;
        } catch (Throwable $e) {
            return null;
        }
    }

    // ── Auto-mail receipts (post-commit, best-effort, log-only) ──

    /**
     * Notify info@mema.co.tz + customer thank-you copy. Never throws, never in tx.
     * @param array<int,array{product:array{id:string,slug:string,name:string,priceTZS:int},qty:int}> $lines
     */
    private function sendOrderMails(string $orderNumber, string $customerName, string $customerEmail, string $phone, string $itemSummary, array $lines, int $subtotal, int $discount, int $total, string $method, ?string $promoCode, ?string $stkId, string $whatsappLink): void
    {
        try {
            if (!class_exists(Mailer::class)) {
                $f = dirname(__DIR__) . '/Mail/Mailer.php';
                if (is_file($f)) {
                    require_once $f;
                }
            }
            if (!class_exists(Mailer::class)) {
                return;
            }
            $totalQty = 0;
            foreach ($lines as $l) {
                $totalQty += (int) ($l['qty'] ?? 0);
            }
            $firstName = isset($lines[0]['product']['name']) ? (string) $lines[0]['product']['name'] : $itemSummary;
            $firstQty = isset($lines[0]['qty']) ? (int) $lines[0]['qty'] : $totalQty;
            $shortItem = count($lines) === 1
                ? $firstName . ' x' . $firstQty
                : $firstName . ' x' . $firstQty . ' +' . (count($lines) - 1) . ' more';
            $shortItem = mb_substr($shortItem, 0, 80);
            $subject = 'New Order ' . $orderNumber . ' — ' . $shortItem;

            $esc = static fn(string $v): string => htmlspecialchars($v, ENT_QUOTES, 'UTF-8');
            $lineRows = '';
            foreach ($lines as $l) {
                $nm = $esc((string) $l['product']['name']);
                $q = (int) $l['qty'];
                $lt = number_format(((int) $l['product']['priceTZS']) * $q, 0, '.', ',');
                $lineRows .= "<tr><td style=\"padding:4px 8px;border:1px solid #ddd;\">{$nm}</td>"
                    . "<td style=\"padding:4px 8px;border:1px solid #ddd;text-align:center;\">{$q}</td>"
                    . "<td style=\"padding:4px 8px;border:1px solid #ddd;text-align:right;\">TSh {$lt}</td></tr>";
            }
            // Package type = first router/package name (required field) + full list.
            $packageType = $esc($firstName);
            $html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;">'
                . '<h2 style="margin:0 0 8px;">New order ' . $esc($orderNumber) . '</h2>'
                . '<p style="margin:0 0 12px;">' . $esc($shortItem) . ' — total qty ' . $totalQty . '</p>'
                . '<table style="border-collapse:collapse;margin:0 0 12px;">'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Customer name</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $esc($customerName) . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Phone number</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $esc($phone) . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Item (router name)</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $esc($itemSummary) . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Quantity</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $totalQty . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Package type</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $packageType . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Subtotal</b></td><td style="padding:4px 8px;border:1px solid #ddd;">TSh ' . number_format($subtotal, 0, '.', ',') . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Discount' . ($promoCode ? ' (' . $esc($promoCode) . ')' : '') . '</b></td><td style="padding:4px 8px;border:1px solid #ddd;">TSh ' . number_format($discount, 0, '.', ',') . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Total</b></td><td style="padding:4px 8px;border:1px solid #ddd;">TSh ' . number_format($total, 0, '.', ',') . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Method</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $esc(strtoupper($method)) . '</td></tr>'
                . ($stkId ? '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>STK</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $esc($stkId) . '</td></tr>' : '')
                . '</table>'
                . '<table style="border-collapse:collapse;margin:0 0 12px;"><tr>'
                . '<th style="padding:4px 8px;border:1px solid #ddd;text-align:left;">Item</th>'
                . '<th style="padding:4px 8px;border:1px solid #ddd;">Qty</th>'
                . '<th style="padding:4px 8px;border:1px solid #ddd;">Line total</th>'
                . '</tr>' . $lineRows . '</table>'
                . '<p style="margin:0 0 8px;">WhatsApp: <a href="' . $esc($whatsappLink) . '">finish on WhatsApp</a></p>'
                . '<p style="margin:0;color:#666;font-size:12px;">Order ' . $esc($orderNumber) . ' via website checkout.</p>'
                . '</div>';
            $inbox = Mailer::shopInbox(isset($this->config['CONTACT_EMAIL']) && is_string($this->config['CONTACT_EMAIL']) ? $this->config['CONTACT_EMAIL'] : null);
            $replyTo = ($customerEmail !== '' && filter_var($customerEmail, FILTER_VALIDATE_EMAIL)) ? $customerEmail : null;
            Mailer::send($inbox, $subject, $html, $replyTo, $customerName !== '' ? $customerName : null);

            // Customer thank-you copy (only when we have a valid address).
            if ($replyTo !== null) {
                $thanks = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;">'
                    . '<p>Asante ' . $esc($customerName) . '!</p>'
                    . '<p>We received your order <b>' . $esc($orderNumber) . '</b> (' . $esc($shortItem) . ', qty ' . $totalQty . ')'
                    . ' — total <b>TSh ' . number_format($total, 0, '.', ',') . '</b> via ' . $esc(strtoupper($method)) . '.</p>'
                    . '<p>Our team will call <b>' . $esc($phone) . '</b> shortly. You can also <a href="' . $esc($whatsappLink) . '">finish on WhatsApp</a>.</p>'
                    . '<p style="color:#666;font-size:12px;">MEMA Holdings — Vodacom Business Partner<br>info@mema.co.tz · +255655210316</p>'
                    . '</div>';
                Mailer::send($replyTo, 'Asante! Order ' . $orderNumber . ' received — MEMA Holdings', $thanks, $inbox, 'MEMA Holdings');
            }
        } catch (Throwable $e) {
            error_log('[MEMA][Order] automail failed: ' . Validator::logErrorInfo($e));
        }
    }

    // ── Helpers ────────────────────────────────────────────────

    private function generateOrderNumber(?\DateTimeInterface $now = null): string
    {
        $now = $now ?? new \DateTimeImmutable('now');
        $stamp = $now->format('Ymd');
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $suffix = '';
        for ($i = 0; $i < 4; $i++) {
            $suffix .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }
        return "MEMA-{$stamp}-{$suffix}";
    }

    private function mockStkId(): string
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $out = '';
        for ($i = 0; $i < 6; $i++) {
            $out .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }
        return 'STK-MOCK-' . $out;
    }

    private function shopWhatsApp(): string
    {
        $env = (string) (getenv('NEXT_PUBLIC_MEMA_WHATSAPP') ?: ($this->config['SHOP_WHATSAPP'] ?? ''));
        $digits = (string) preg_replace('/\D+/', '', $env);
        return strlen($digits) >= 9 ? $digits : self::SHOP_WHATSAPP;
    }

    /**
     * @param array<int,array{product:array{id:string,slug:string,name:string,priceTZS:int},qty:int}> $lines
     */
    private function buildWhatsAppLink(array $lines, int $subtotal, int $discount, int $total, string $phone, string $method, string $orderNumber, string $customerName): string
    {
        $itemLines = array_map(static function (array $l): string {
            $t = number_format($l['product']['priceTZS'] * $l['qty'], 0, '.', ',');
            return '• ' . $l['product']['name'] . ' ×' . $l['qty'] . ' — TSh ' . $t;
        }, $lines);
        $msg = "Hello MEMA! I would like to order:\n\n" . implode("\n", $itemLines)
            . "\n\nSubtotal: TSh " . number_format($subtotal, 0, '.', ',');
        if ($discount > 0) {
            $msg .= "\nDiscount: -TSh " . number_format($discount, 0, '.', ',');
        }
        $msg .= "\nTotal: TSh " . number_format($total, 0, '.', ',')
            . "\nPayment: " . strtoupper($method) . " ({$phone})"
            . "\nOrder: {$orderNumber}";
        if ($customerName !== '' && $customerName !== 'WhatsApp customer') {
            $msg .= "\nName: {$customerName}";
        }
        return 'https://wa.me/' . $this->shopWhatsApp() . '?text=' . rawurlencode($msg);
    }
}
