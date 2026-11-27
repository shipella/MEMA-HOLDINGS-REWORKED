<?php
/**
 * MEMA Holdings — Auth middleware (T9).
 * Vanilla PHP, no framework. Session-first (fail-closed):
 *
 *  - passwords: password_hash() / password_verify() only (never plain)
 *  - session_regenerate_id(true) on login (fixation guard)
 *  - roles: admin / manager / sales / support (+ legacy staff/customer map)
 *  - 12h session expiry (matches Next.js crm_session JWT exp)
 *  - optional HS256 JWT (crm_session cookie) — AUTH_SECRET missing → 500
 *    fail-closed (never silently accept). Mirrors lib/auth.ts.
 */

declare(strict_types=1);

namespace Mema\Middleware;

use PDO;

class Auth
{
    public const SESSION_KEY = 'mema_auth';
    public const COOKIE_NAME = 'crm_session';
    public const EXPIRY_SEC = 43200; // 12h

    /** @var array<int,string> */
    public const ROLES = ['admin', 'manager', 'sales', 'support'];

    // ── Passwords ──────────────────────────────────────────────

    public static function hashPassword(string $password): string
    {
        return password_hash($password, PASSWORD_DEFAULT);
    }

    public static function verifyPassword(string $password, string $hash): bool
    {
        if ($password === '' || $hash === '') {
            return false;
        }
        return password_verify($password, $hash);
    }

    // ── Session ────────────────────────────────────────────────

    private static function ensureSession(): void
    {
        if (session_status() === PHP_SESSION_NONE && !headers_sent()) {
            session_start();
        }
    }

    /**
     * Staff login against `users` (+ `admins` fallback). Returns user array.
     * @throws \RuntimeException on bad credentials / DB down
     */
    public static function login(PDO $db, string $email, string $password): array
    {
        self::ensureSession();
        $email = strtolower(trim($email));
        if ($email === '' || $password === '') {
            throw new \InvalidArgumentException('Email and password are required.');
        }
        $row = self::findUser($db, $email);
        if (!is_array($row)) {
            // Same message for unknown user / wrong password (no enumeration).
            throw new \RuntimeException('Invalid email or password.', 401);
        }
        $hash = (string) ($row['password_hash'] ?? '');
        if (!self::verifyPassword($password, $hash)) {
            throw new \RuntimeException('Invalid email or password.', 401);
        }
        if (($row['status'] ?? 'active') === 'inactive' || ($row['is_active'] ?? 1) == 0) {
            throw new \RuntimeException('Account is disabled.', 403);
        }
        $role = self::normalizeRole((string) ($row['role'] ?? 'sales'));
        $user = [
            'id' => (int) ($row['id'] ?? 0),
            'email' => (string) ($row['email'] ?? $email),
            'name' => (string) ($row['name'] ?? ''),
            'role' => $role,
            'loginAt' => time(),
            'expiresAt' => time() + self::EXPIRY_SEC,
        ];
        if (!headers_sent()) {
            session_regenerate_id(true);
        }
        $_SESSION[self::SESSION_KEY] = $user;
        // Touch last_login_at when the column exists.
        try {
            if (isset($row['_table']) && $row['_table'] === 'admins') {
                $st = $db->prepare('UPDATE `admins` SET `last_login_at` = NOW() WHERE `id` = :id LIMIT 1');
                $st->execute(['id' => $user['id']]);
            }
        } catch (\Throwable $ignored) {
        }
        return $user;
    }

    public static function logout(): void
    {
        self::ensureSession();
        unset($_SESSION[self::SESSION_KEY]);
        if (!headers_sent()) {
            session_regenerate_id(true);
            // T13: keep the Secure flag on HTTPS (was hardcoded false).
            $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
                || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
            setcookie(self::COOKIE_NAME, '', time() - 3600, '/', '', $secure, true);
        }
    }

    /** Current session user or null (expired sessions are cleared). */
    public static function user(): ?array
    {
        self::ensureSession();
        $u = $_SESSION[self::SESSION_KEY] ?? null;
        if (!is_array($u)) {
            return null;
        }
        if (time() > (int) ($u['expiresAt'] ?? 0)) {
            unset($_SESSION[self::SESSION_KEY]);
            return null;
        }
        return $u;
    }

    /** Require any authenticated user (401 when missing/expired). */
    public static function requireAuth(): array
    {
        // Prefer session; fall back to JWT cookie when present.
        $u = self::user();
        if (is_array($u)) {
            return $u;
        }
        $token = (string) ($_COOKIE[self::COOKIE_NAME] ?? '');
        if ($token !== '') {
            $payload = self::verifyToken($token);
            if (is_array($payload)) {
                return $payload;
            }
        }
        http_response_code(401);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['error' => 'Unauthorized']);
        exit;
    }

    /** Require one of $roles (403 otherwise). */
    public static function requireRole(string ...$allowed): array
    {
        $u = self::requireAuth();
        $role = (string) ($u['role'] ?? '');
        if (!in_array($role, $allowed, true)) {
            http_response_code(403);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['error' => 'Forbidden']);
            exit;
        }
        return $u;
    }

    public static function normalizeRole(string $raw): string
    {
        $r = strtolower(trim($raw));
        if (in_array($r, self::ROLES, true)) {
            return $r;
        }
        // Legacy maps: superadmin/staff → admin/manager, customer → sales.
        return match ($r) {
            'superadmin', 'admin', 'staff' => $r === 'staff' ? 'manager' : 'admin',
            'customer' => 'sales',
            default => 'sales',
        };
    }

    // ── JWT (optional HS256 compat with lib/auth.ts) ───────────

    private static function secret(): string
    {
        $s = (string) (getenv('AUTH_SECRET') ?: ($_ENV['AUTH_SECRET'] ?? ($_SERVER['AUTH_SECRET'] ?? '')));
        if ($s === '') {
            // Fail-closed: never sign/accept tokens without a secret.
            throw new \RuntimeException('AUTH_SECRET missing — set it in the environment.', 500);
        }
        return $s;
    }

    private static function b64uEncode(string $bin): string
    {
        return rtrim(strtr(base64_encode($bin), '+/', '-_'), '=');
    }

    private static function b64uDecode(string $s): string|false
    {
        $pad = strlen($s) % 4;
        if ($pad) {
            $s .= str_repeat('=', 4 - $pad);
        }
        return base64_decode(strtr($s, '-_', '+/'), true);
    }

    /** Create a 12h HS256 JWT (fail-closed without AUTH_SECRET). */
    public static function createToken(int $userId, string $email, string $role = 'sales'): string
    {
        $header = self::b64uEncode((string) json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
        $body = self::b64uEncode((string) json_encode([
            'userId' => $userId, 'email' => $email, 'role' => self::normalizeRole($role),
            'exp' => time() + self::EXPIRY_SEC,
        ]));
        $sig = self::b64uEncode(hash_hmac('sha256', $header . '.' . $body, self::secret(), true));
        return $header . '.' . $body . '.' . $sig;
    }

    /** Verify HS256 JWT. Null on any failure (expiry, shape, signature). */
    public static function verifyToken(string $token): ?array
    {
        try {
            $secret = self::secret();
        } catch (\Throwable $e) {
            error_log('[MEMA][Auth] ' . $e->getMessage());
            return null;
        }
        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            return null;
        }
        [$h, $b, $s] = $parts;
        $expected = self::b64uEncode(hash_hmac('sha256', $h . '.' . $b, $secret, true));
        if (!hash_equals($expected, $s)) {
            return null;
        }
        $payload = self::b64uDecode($b);
        if ($payload === false) {
            return null;
        }
        $data = json_decode($payload, true);
        if (!is_array($data)) {
            return null;
        }
        if (time() > (int) ($data['exp'] ?? 0)) {
            return null;
        }
        $userId = $data['userId'] ?? null;
        $email = $data['email'] ?? null;
        if (!is_int($userId) || !is_string($email) || $email === '') {
            return null;
        }
        // Never hardcode admin: verify embedded role claim, least-privilege default.
        $role = self::normalizeRole((string) ($data['role'] ?? 'sales'));
        return ['id' => $userId, 'userId' => $userId, 'email' => $email, 'role' => $role];
    }

    // ── Lookup ─────────────────────────────────────────────────

    private static function findUser(PDO $db, string $email): ?array
    {
        try {
            $st = $db->prepare('SELECT `id`,`name`,`email`,`password_hash`,`role`,`status` FROM `users` WHERE `email` = :e LIMIT 1');
            $st->execute(['e' => $email]);
            $row = $st->fetch();
            if (is_array($row)) {
                $row['_table'] = 'users';
                return $row;
            }
        } catch (\Throwable $ignored) {
        }
        try {
            $st = $db->prepare('SELECT `id`,`name`,`email`,`password_hash`,`role`,`is_active` FROM `admins` WHERE `email` = :e LIMIT 1');
            $st->execute(['e' => $email]);
            $row = $st->fetch();
            if (is_array($row)) {
                $row['_table'] = 'admins';
                return $row;
            }
        } catch (\Throwable $ignored) {
        }
        return null;
    }
}
