<?php
/**
 * MEMA Holdings — AuthController (T9).
 * Vanilla PHP, no framework. Staff login with 5/min/IP brute-force
 * guard → 429. password_verify only, session_regenerate_id on success,
 * 12h session + optional HS256 crm_session cookie (fail-closed without
 * AUTH_SECRET). Same invalid-credentials message either way.
 */

declare(strict_types=1);

namespace Mema\Controllers;

use PDO;
use Throwable;
use Mema\Middleware\Auth;
use Mema\Middleware\RateLimit;
use Mema\Validation\Validator;

class AuthController
{
    private ?PDO $db;

    public function __construct(?PDO $db)
    {
        $this->db = $db;
    }

    /**
     * @param array<string,mixed> $body
     * @return array{status:int,result:array<string,mixed>,cookie?:string}
     */
    public function login(array $body, ?string $clientIp = null): array
    {
        $ip = $clientIp ?? RateLimit::clientIp();
        if (!RateLimit::allow(RateLimit::key('login', $ip), 5, 60 * 1000)) {
            return ['status' => 429, 'result' => ['error' => 'Too many requests']];
        }
        $email = trim((string) ($body['email'] ?? ''));
        $password = (string) ($body['password'] ?? '');
        if ($email === '' || $password === '') {
            return ['status' => 400, 'result' => ['error' => 'Email and password are required.']];
        }
        if (!$this->db instanceof PDO) {
            error_log('[MEMA][Auth] login failed: DB unavailable');
            return ['status' => 500, 'result' => ['error' => 'Login failed.']];
        }
        try {
            $user = Auth::login($this->db, $email, $password);
        } catch (Throwable $e) {
            $code = (int) $e->getCode();
            $status = $code === 401 ? 401 : ($code === 403 ? 403 : 500);
            if ($status >= 500) {
                error_log('[MEMA][Auth] login error: ' . Validator::logErrorInfo($e));
                return ['status' => 500, 'result' => ['error' => 'Login failed.']];
            }
            return ['status' => $status, 'result' => ['error' => $e->getMessage()]];
        }
        // Issue the 12h crm_session JWT cookie when a secret is configured.
        $cookie = null;
        try {
            $token = Auth::createToken((int) $user['id'], (string) $user['email'], (string) ($user['role'] ?? 'sales'));
            $cookie = 'crm_session=' . $token . '; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200';
            if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
                $cookie .= '; Secure';
            }
            if (!headers_sent()) {
                header('Set-Cookie: ' . $cookie, false);
            }
        } catch (Throwable $e) {
            // Fail-closed is for *accepting* tokens; login still succeeds on
            // session. Log loudly so ops sets AUTH_SECRET before prod.
            error_log('[MEMA][Auth] JWT not issued: ' . Validator::logErrorInfo($e));
        }
        return ['status' => 200, 'result' => ['user' => [
            'id' => $user['id'], 'email' => $user['email'],
            'name' => $user['name'], 'role' => $user['role'],
        ]], 'cookie' => $cookie];
    }

    /** @return array{status:int,result:array<string,mixed>} */
    public function me(): array
    {
        $u = Auth::user();
        if ($u === null) {
            $token = (string) ($_COOKIE[Auth::COOKIE_NAME] ?? '');
            if ($token !== '' && Auth::verifyToken($token) !== null) {
                $p = Auth::verifyToken($token);
                return ['status' => 200, 'result' => ['user' => $p]];
            }
            return ['status' => 401, 'result' => ['error' => 'Unauthorized']];
        }
        return ['status' => 200, 'result' => ['user' => [
            'id' => $u['id'], 'email' => $u['email'],
            'name' => $u['name'] ?? '', 'role' => $u['role'] ?? 'sales',
        ]]];
    }

    /** @return array{status:int,result:array<string,mixed>} */
    public function logout(): array
    {
        Auth::logout();
        return ['status' => 200, 'result' => ['ok' => true]];
    }
}
