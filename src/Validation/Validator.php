<?php
/**
 * MEMA Holdings — Validation helpers (T9).
 * Vanilla PHP, no framework. Single source for all backend
 * form/API validation so website forms and API routes agree.
 *
 * Rules (mirror lib/store/cart.ts + app/api/*):
 *  - TZ phone: 07… / 7… / 255… / +255… with spaces/dashes → 255XXXXXXXXX
 *  - Email: RFC filter + length caps
 *  - Length caps: name 120, company 191, location 500, message 5000
 *  - planType enum tokens: FWA|M2M|LIPA|MKULIMA|M-KULIMA|FIBRE|FIBER|FTTX|DEDICATED|SME
 *  - MIME magic: %PDF / FFD8FF / 89504E47 (never trust client type)
 */

declare(strict_types=1);

namespace Mema\Validation;

class Validator
{
    public const NAME_MAX = 120;
    public const COMPANY_MAX = 191;
    public const EMAIL_MAX = 191;
    public const LOCATION_MAX = 500;
    public const MESSAGE_MAX = 5000;
    public const PLAN_TYPE_MAX = 60;
    public const PACKAGE_MAX = 200;
    public const GPS_MAX = 200;

    public const MAX_CONTRACT_BYTES = 5242880; // 5MB

    /** @var array<int,string> */
    public const ALLOWED_MIME = [
        'application/pdf',
        'image/jpeg',
        'image/png',
    ];

    /** @var array<int,string> */
    public const PLAN_TOKENS = [
        'FWA', 'M2M', 'LIPA', 'MKULIMA', 'M-KULIMA',
        'FIBRE', 'FIBER', 'FTTX', 'DEDICATED', 'SME',
    ];

    /** @var array<int,string> */
    public const ORDER_METHODS = ['mpesa', 'visa', 'cod'];

    // ── Strings ────────────────────────────────────────────────

    public static function cap(string $v, int $max): string
    {
        return mb_substr(trim($v), 0, $max);
    }

    public static function required(string $v): bool
    {
        return trim($v) !== '';
    }

    // ── TZ phone ───────────────────────────────────────────────

    public static function normalizeTzPhone(string $input): string
    {
        $digits = (string) preg_replace('/\D+/', '', $input ?? '');
        if (str_starts_with($digits, '255') && strlen($digits) === 12) {
            return $digits;
        }
        if (str_starts_with($digits, '0') && strlen($digits) === 10) {
            return '255' . substr($digits, 1);
        }
        if (strlen($digits) === 9 && ($digits[0] === '6' || $digits[0] === '7')) {
            return '255' . $digits;
        }
        return $digits;
    }

    /**
     * @return array{valid:bool,normalized:?string,error:?string}
     */
    public static function validateTzPhone($input): array
    {
        $raw = is_string($input) ? trim($input) : '';
        if ($raw === '') {
            return ['valid' => false, 'normalized' => null, 'error' => 'Phone number is required (07… or 255…).'];
        }
        $normalized = self::normalizeTzPhone($raw);
        if (!preg_match('/^255[67]\d{8}$/', $normalized)) {
            return ['valid' => false, 'normalized' => null, 'error' => 'Enter a valid Tanzanian number, e.g. 0754 000 000.'];
        }
        return ['valid' => true, 'normalized' => $normalized, 'error' => null];
    }

    // ── Email ──────────────────────────────────────────────────

    public static function validateEmail(string $email, bool $allowEmpty = true): bool
    {
        $email = trim($email);
        if ($email === '') {
            return $allowEmpty;
        }
        if (strlen($email) > self::EMAIL_MAX) {
            return false;
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return false;
        }
        return (bool) preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email);
    }

    // ── planType enum ──────────────────────────────────────────

    public static function validPlanType(string $v): bool
    {
        $u = strtoupper(trim($v));
        if ($u === '') {
            return false;
        }
        foreach (self::PLAN_TOKENS as $t) {
            if (str_contains($u, $t)) {
                return true;
            }
        }
        return false;
    }

    // ── MIME magic (never trust $_FILES['type']) ───────────────

    public static function hasValidMagic(string $tmpPath, string $mime): bool
    {
        $fh = @fopen($tmpPath, 'rb');
        if ($fh === false) {
            return false;
        }
        $head = (string) fread($fh, 8);
        fclose($fh);
        if ($mime === 'application/pdf') {
            return str_starts_with($head, '%PDF');
        }
        if ($mime === 'image/jpeg') {
            return strlen($head) >= 3
                && $head[0] === "\xFF" && $head[1] === "\xD8" && $head[2] === "\xFF";
        }
        if ($mime === 'image/png') {
            return $head === "\x89PNG\r\n\x1A\n";
        }
        return false;
    }

    /**
     * Validate one $_FILES entry (contract upload).
     * @return array{ok:bool,error:?string,mime:?string,ext:?string}
     */
    public static function validateContractFile(array $file): array
    {
        $fail = static fn(string $e): array => ['ok' => false, 'error' => $e, 'mime' => null, 'ext' => null];
        if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            return $fail('Contract upload failed.');
        }
        $tmp = (string) ($file['tmp_name'] ?? '');
        // is_uploaded_file() is false in CLI/tests — accept plain files there.
        $isHttp = is_uploaded_file($tmp);
        if ($tmp === '' || (! $isHttp && ! is_file($tmp))) {
            return $fail('Invalid contract upload.');
        }
        $size = (int) ($file['size'] ?? 0);
        if ($size <= 0) {
            // Fall back to real size when client size is missing (tests).
            $size = is_file($tmp) ? (int) filesize($tmp) : 0;
        }
        if ($size <= 0 || $size > self::MAX_CONTRACT_BYTES) {
            return $fail('Contract file too large (max 5MB).');
        }
        $mime = (string) ($file['type'] ?? '');
        // Normalise jpeg alias.
        if ($mime === 'image/jpg') {
            $mime = 'image/jpeg';
        }
        if (!in_array($mime, self::ALLOWED_MIME, true)) {
            return $fail('Contract must be PDF, JPEG or PNG.');
        }
        if (!self::hasValidMagic($tmp, $mime)) {
            return $fail('Contract file content does not match its type.');
        }
        // Defence in depth: finfo must agree.
        if (function_exists('finfo_open')) {
            $fi = finfo_open(FILEINFO_MIME_TYPE);
            if ($fi !== false) {
                $detected = (string) finfo_file($fi, $tmp);
                finfo_close($fi);
                $detected = $detected === 'image/jpg' ? 'image/jpeg' : $detected;
                if ($detected !== $mime) {
                    return $fail('Contract file content does not match its type.');
                }
            }
        }
        $ext = $mime === 'application/pdf' ? 'pdf' : ($mime === 'image/png' ? 'png' : 'jpg');
        return ['ok' => true, 'error' => null, 'mime' => $mime, 'ext' => $ext];
    }

    // ── Logging safety (no PII) ────────────────────────────────

    public static function maskPhone(string $phone): string
    {
        if ($phone === '') {
            return '****';
        }
        return substr($phone, 0, 6) . '****';
    }

    public static function logErrorInfo($e): string
    {
        if ($e instanceof \Throwable) {
            return mb_substr(get_class($e) . ': ' . $e->getMessage(), 0, 500);
        }
        return mb_substr((string) $e, 0, 500);
    }
}
