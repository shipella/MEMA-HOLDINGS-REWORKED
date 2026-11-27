<?php
/**
 * MEMA Holdings — Uploads config + helpers (T4).
 * Vanilla PHP, no framework. Files live OUTSIDE the webroot in
 * <project>/storage/uploads (0755 dir, 0644 files) and are served
 * only via the authenticated download script — never by direct URL.
 * (Legacy mema-crm/uploads stays as-is; new code uses this store.)
 */

declare(strict_types=1);

$memaUploadsRoot = dirname(__DIR__) . '/storage/uploads';

$memaUploads = [
    // Absolute store dir (outside /public — not URL-addressable).
    'DIR' => $memaUploadsRoot,

    // 5 MB max per file.
    'MAX_BYTES' => 5 * 1024 * 1024,

    // Extension → expected MIME allowlist (pdf + raster images only).
    'ALLOWED' => [
        'pdf'  => 'application/pdf',
        'jpg'  => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'png'  => 'image/png',
    ],

    // Filesystem hardening.
    'DIR_MODE'  => 0755,
    'FILE_MODE' => 0644,
];

/** Ensure the store dir exists with 0755 (no-op when present). */
function mema_uploads_ensure_dir(?array $cfg = null): string
{
    $cfg = $cfg ?? $GLOBALS['memaUploads'] ?? [];
    $dir = (string) ($cfg['DIR'] ?? (dirname(__DIR__) . '/storage/uploads'));
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    @chmod($dir, 0755);
    return $dir;
}

/** Lowercase extension without dot ('' when none). */
function mema_uploads_ext(string $filename): string
{
    $pos = strrpos($filename, '.');
    if ($pos === false) {
        return '';
    }
    return strtolower(substr($filename, (int) $pos + 1));
}

/**
 * Magic-bytes sniff (never trust $_FILES['type'] or the client name).
 * pdf  = %PDF  | jpg = FF D8 FF | png = 89 50 4E 47 0D 0A 1A 0A
 */
function mema_uploads_sniff(string $tmpPath, string $ext): ?string
{
    $fh = @fopen($tmpPath, 'rb');
    if ($fh === false) {
        return null;
    }
    $head = (string) fread($fh, 8);
    fclose($fh);

    if ($ext === 'pdf' && str_starts_with($head, '%PDF')) {
        return 'application/pdf';
    }
    if (($ext === 'jpg' || $ext === 'jpeg') && str_starts_with($head, "\xFF\xD8\xFF")) {
        return 'image/jpeg';
    }
    if ($ext === 'png' && $head === "\x89PNG\r\n\x1A\n") {
        return 'image/png';
    }
    return null;
}

/**
 * Validate one $_FILES entry. Returns [ok, error, mime, ext].
 * Checks: upload error, 5MB cap, ext allowlist, magic bytes, finfo cross-check.
 */
function mema_upload_validate(array $file, ?array $cfg = null): array
{
    $cfg = $cfg ?? $GLOBALS['memaUploads'] ?? [];
    $max = (int) ($cfg['MAX_BYTES'] ?? (5 * 1024 * 1024));
    $allowed = $cfg['ALLOWED'] ?? ['pdf' => 'application/pdf', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png'];
    $fail = static function (string $error): array {
        return ['ok' => false, 'error' => $error, 'mime' => null, 'ext' => null];
    };

    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        return $fail('Upload failed (error code ' . (int) ($file['error'] ?? -1) . ').');
    }
    $tmp = (string) ($file['tmp_name'] ?? '');
    if ($tmp === '' || !is_uploaded_file($tmp)) {
        return $fail('Invalid upload.');
    }
    $size = (int) ($file['size'] ?? 0);
    if ($size <= 0 || $size > $max) {
        return $fail('File too large — maximum is 5 MB.');
    }
    $ext = mema_uploads_ext((string) ($file['name'] ?? ''));
    if (!isset($allowed[$ext])) {
        return $fail('File type not allowed — PDF, JPG and PNG only.');
    }
    $sniffed = mema_uploads_sniff($tmp, $ext);
    if ($sniffed === null || $sniffed !== $allowed[$ext]) {
        return $fail('File content does not match its type.');
    }
    // Defence in depth: finfo must agree with the magic-bytes sniff.
    if (function_exists('finfo_open')) {
        $fi = finfo_open(FILEINFO_MIME_TYPE);
        if ($fi !== false) {
            $detected = (string) finfo_file($fi, $tmp);
            finfo_close($fi);
            if ($detected !== $allowed[$ext]) {
                return $fail('File content does not match its type.');
            }
        }
    }
    return ['ok' => true, 'error' => null, 'mime' => $allowed[$ext], 'ext' => $ext];
}

/**
 * Store a validated upload under a random name (original name never hits disk).
 * Returns the stored basename (e.g. "a3f9….pdf") for DB persistence.
 *
 * @throws RuntimeException on move/chmod failure.
 */
function mema_upload_store(array $file, string $ext, ?array $cfg = null): string
{
    $dir = mema_uploads_ensure_dir($cfg);
    $name = bin2hex(random_bytes(16)) . '.' . $ext;
    $dest = $dir . '/' . $name;
    if (!move_uploaded_file((string) $file['tmp_name'], $dest)) {
        throw new RuntimeException('Could not store upload.');
    }
    @chmod($dest, 0644);
    return $name;
}

/**
 * Resolve a stored basename to an absolute path, contained in DIR.
 * Returns null for traversal attempts / missing files (serve 404).
 */
function mema_upload_path(string $storedName, ?array $cfg = null): ?string
{
    if (!preg_match('/^[a-f0-9]{32}\.(pdf|jpg|jpeg|png)$/', $storedName)) {
        return null;
    }
    $dir = mema_uploads_ensure_dir($cfg);
    $realDir = realpath($dir);
    if ($realDir === false) {
        return null;
    }
    $abs = $realDir . DIRECTORY_SEPARATOR . $storedName;
    if (!is_file($abs)) {
        return null;
    }
    // Containment: resolved path must stay inside the store.
    if (str_starts_with((string) realpath($abs), $realDir . DIRECTORY_SEPARATOR) === false) {
        return null;
    }
    return $abs;
}

/**
 * Stream a stored file to the browser (used by the download script).
 * Sends correct Content-Type + Content-Disposition and exits.
 */
function mema_upload_serve(string $storedName, string $downloadAs, ?array $cfg = null): void
{
    $abs = mema_upload_path($storedName, $cfg);
    if ($abs === null) {
        http_response_code(404);
        exit;
    }
    $ext = mema_uploads_ext($storedName);
    $cfg = $cfg ?? $GLOBALS['memaUploads'] ?? [];
    $mime = ($cfg['ALLOWED'] ?? [])[$ext] ?? 'application/octet-stream';
    $safe = preg_replace('/[^A-Za-z0-9._-]+/', '_', $downloadAs) ?: ('mema-file.' . $ext);

    header('Content-Type: ' . $mime);
    header('Content-Length: ' . filesize($abs));
    header('Content-Disposition: attachment; filename="' . $safe . '"');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: private, max-age=0, no-cache');
    readfile($abs);
    exit;
}

$GLOBALS['memaUploads'] = $memaUploads;

return $memaUploads;
