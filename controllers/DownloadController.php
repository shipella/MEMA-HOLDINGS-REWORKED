<?php
/**
 * MEMA Holdings — Secure download script (T4).
 * Streams files from storage/uploads (OUTSIDE the webroot) via
 * capability URLs: /download/{stored}?t={hmac}. No direct URL,
 * no listing, no traversal — mema_upload_path() enforces all three.
 * Generate links with DownloadController::url($config, $storedName).
 */

declare(strict_types=1);

require_once __DIR__ . '/BaseController.php';

class DownloadController extends BaseController
{
    public function file(array $p = []): void
    {
        require_once MEMA_ROOT . '/config/uploads.php';

        $stored = (string) ($p['slug'] ?? '');
        $token = (string) ($_GET['t'] ?? '');
        try {
            $secret = $this->secret();
        } catch (RuntimeException $e) {
            error_log('[MEMA][Download] ' . $e->getMessage());
            http_response_code(503);
            exit;
        }

        // Capability check: HMAC over the stored basename (constant-time).
        $expected = hash_hmac('sha256', $stored, $secret);
        if ($token === '' || !hash_equals($expected, $token)) {
            http_response_code(403);
            exit;
        }

        mema_upload_serve($stored, $stored);
    }

    /** Build a capability URL for a stored basename (persist $stored in DB). */
    public static function url(array $config, string $storedName): string
    {
        // Fail-closed: never forge with a dev default. Set DOWNLOAD_SECRET.
        $secret = trim((string) (
            ($config['DOWNLOAD_SECRET'] ?? '')
            ?: ($_ENV['DOWNLOAD_SECRET'] ?? $_SERVER['DOWNLOAD_SECRET'] ?? '')
            ?: getenv('DOWNLOAD_SECRET') ?: getenv('APP_KEY') ?: getenv('AUTH_SECRET') ?: ''
        ));
        if ($secret === '') {
            throw new RuntimeException('DOWNLOAD_SECRET missing — set it in the environment.');
        }
        $t = hash_hmac('sha256', $storedName, $secret);
        return mema_url('/download/' . rawurlencode($storedName) . '?t=' . $t);
    }

    private function secret(): string
    {
        // Fail-closed: no dev-default fallback (forgeable). Require env secret.
        $secret = trim((string) (
            ($this->config['DOWNLOAD_SECRET'] ?? '')
            ?: ($_ENV['DOWNLOAD_SECRET'] ?? $_SERVER['DOWNLOAD_SECRET'] ?? '')
            ?: getenv('DOWNLOAD_SECRET') ?: getenv('APP_KEY') ?: getenv('AUTH_SECRET') ?: ''
        ));
        if ($secret === '') {
            throw new RuntimeException('DOWNLOAD_SECRET missing — set it in the environment.');
        }
        return $secret;
    }
}
