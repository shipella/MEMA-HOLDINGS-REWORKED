<?php
/**
 * MEMA Holdings — File-backed rate limiter (T9).
 * Vanilla PHP, no framework. PHP is per-request so an in-memory
 * Map alone would never trigger — buckets persist in
 * storage/rate-limit.json with flock (single-server guard;
 * put a WAF/reverse-proxy limit in front for multi-instance prod).
 *
 * Budgets (mirror lib/rate-limit.ts + docs/REWORK.md):
 *  login    5/min per IP  | orders 10/h | leads 20/h | coverage 30/h
 * Exceeding returns 429 { error: "Too many requests" }.
 */

declare(strict_types=1);

namespace Mema\Middleware;

class RateLimit
{
    /** @var array<string,array{count:int,resetAt:int}> */
    private static array $mem = [];

    public static function storePath(): string
    {
        $root = defined('MEMA_ROOT') ? (string) MEMA_ROOT : dirname(__DIR__, 2);
        $dir = $root . '/storage';
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }
        return $dir . '/rate-limit.json';
    }

    public static function clientIp(): string
    {
        $xf = (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? '');
        if ($xf !== '') {
            $first = trim(explode(',', $xf)[0] ?? '');
            if ($first !== '') {
                return mb_substr($first, 0, 64);
            }
        }
        $xr = trim((string) ($_SERVER['HTTP_X_REAL_IP'] ?? ''));
        if ($xr !== '') {
            return mb_substr($xr, 0, 64);
        }
        $ra = trim((string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
        return $ra !== '' ? mb_substr($ra, 0, 64) : 'unknown';
    }

    public static function key(string $route, ?string $ip = null): string
    {
        return $route . ':' . ($ip ?? self::clientIp());
    }

    /**
     * Fixed-window check. Returns true when allowed (and records the hit).
     */
    public static function allow(string $key, int $limit, int $windowMs): bool
    {
        $now = (int) (microtime(true) * 1000);
        // Fast in-process path (same-request bursts / CLI tests).
        if (isset(self::$mem[$key])) {
            $e = self::$mem[$key];
            if ($now <= $e['resetAt']) {
                $e['count']++;
                self::$mem[$key] = $e;
                if ($e['count'] > $limit) {
                    return false;
                }
                self::persistHit($key, $e);
                return true;
            }
        }
        // File-backed path (cross-request): single LOCK_EX across read-modify-write.
        $entry = self::atomicHit($key, $windowMs);
        self::$mem[$key] = $entry;
        return $entry['count'] <= $limit;
    }

    /** Send a 429 JSON response and return false when over budget. */
    public static function checkOr429(string $key, int $limit, int $windowMs): bool
    {
        if (self::allow($key, $limit, $windowMs)) {
            return true;
        }
        if (!headers_sent()) {
            http_response_code(429);
            header('Content-Type: application/json; charset=utf-8');
            header('Retry-After: 60');
        }
        echo json_encode(['error' => 'Too many requests']);
        return false;
    }

    // ── Presets ────────────────────────────────────────────────

    public static function login(?string $ip = null): bool
    {
        return self::allow(self::key('login', $ip), 5, 60 * 1000);
    }

    public static function orders(?string $ip = null): bool
    {
        return self::allow(self::key('orders', $ip), 10, 60 * 60 * 1000);
    }

    public static function leads(?string $ip = null): bool
    {
        return self::allow(self::key('leads', $ip), 20, 60 * 60 * 1000);
    }

    public static function coverage(?string $ip = null): bool
    {
        return self::allow(self::key('coverage', $ip), 30, 60 * 60 * 1000);
    }

    /** Reset all buckets (tests only). */
    public static function reset(): void
    {
        self::$mem = [];
        @unlink(self::storePath());
    }

    // ── Storage ────────────────────────────────────────────────

    /** @return array<string,array{count:int,resetAt:int}> */
    private static function load(): array
    {
        $path = self::storePath();
        if (!is_file($path)) {
            return [];
        }
        $raw = @file_get_contents($path);
        if ($raw === false || $raw === '') {
            return [];
        }
        $data = json_decode($raw, true);
        if (!is_array($data)) {
            return [];
        }
        $now = (int) (microtime(true) * 1000);
        // Prune expired buckets on read.
        foreach ($data as $k => $v) {
            if (!is_array($v) || $now > (int) ($v['resetAt'] ?? 0)) {
                unset($data[$k]);
            }
        }
        return $data;
    }

    /** @param array<string,array{count:int,resetAt:int}> $buckets */
    private static function save(array $buckets, string $key, array $entry): void
    {
        $buckets[$key] = $entry;
        // Cap file growth.
        if (count($buckets) > 2000) {
            $buckets = array_slice($buckets, -2000, null, true);
        }
        $path = self::storePath();
        $fh = @fopen($path, 'c+');
        if ($fh === false) {
            return;
        }
        try {
            if (flock($fh, LOCK_EX)) {
                ftruncate($fh, 0);
                fwrite($fh, (string) json_encode($buckets));
                flock($fh, LOCK_UN);
            }
        } finally {
            fclose($fh);
        }
        @chmod($path, 0644);
    }

    /** @return array{count:int,resetAt:int} Atomic LOCK_EX read-modify-write hit. */
    private static function atomicHit(string $key, int $windowMs): array
    {
        $now = (int) (microtime(true) * 1000);
        $path = self::storePath();
        $fh = @fopen($path, 'c+');
        if ($fh === false) {
            return ['count' => 1, 'resetAt' => $now + $windowMs];
        }
        try {
            if (!flock($fh, LOCK_EX)) {
                return ['count' => 1, 'resetAt' => $now + $windowMs];
            }
            $raw = stream_get_contents($fh);
            $buckets = is_string($raw) && $raw !== '' ? (json_decode($raw, true) ?: []) : [];
            if (!is_array($buckets)) { $buckets = []; }
            // Prune expired while locked.
            foreach ($buckets as $k => $v) {
                if (!is_array($v) || $now > (int) ($v['resetAt'] ?? 0)) { unset($buckets[$k]); }
            }
            $entry = $buckets[$key] ?? null;
            if (!is_array($entry) || $now > (int) ($entry['resetAt'] ?? 0)) {
                $entry = ['count' => 1, 'resetAt' => $now + $windowMs];
            } else {
                $entry['count'] = (int) ($entry['count'] ?? 0) + 1;
            }
            $buckets[$key] = $entry;
            if (count($buckets) > 2000) { $buckets = array_slice($buckets, -2000, null, true); }
            ftruncate($fh, 0);
            rewind($fh);
            fwrite($fh, (string) json_encode($buckets));
            fflush($fh);
            flock($fh, LOCK_UN);
            @chmod($path, 0644);
            return $entry;
        } finally {
            fclose($fh);
        }
    }

    /** @param array{count:int,resetAt:int} $entry */
    private static function persistHit(string $key, array $entry): void
    {
        $buckets = self::load();
        self::save($buckets, $key, $entry);
    }
}
