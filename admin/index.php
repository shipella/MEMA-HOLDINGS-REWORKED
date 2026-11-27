<?php
/**
 * MEMA Admin gate (T10).
 * /admin/* owns auth: admin role only, CSRF on POST, 5/min/IP login guard.
 * Delegates to Mema\Controllers\AdminController + Mema\CMS\AdminCMS.
 */

declare(strict_types=1);

$GLOBALS['memaConfig'] = $memaConfig = require dirname(__DIR__) . '/includes/bootstrap.php';

require_once MEMA_ROOT . '/config/database.php';
require_once MEMA_ROOT . '/config/uploads.php';

spl_autoload_register(static function (string $class): void {
    if (str_starts_with($class, 'Mema\\')) {
        $rel = str_replace('\\', '/', substr($class, 5)) . '.php';
        $f = MEMA_ROOT . '/src/' . $rel;
        if (is_file($f)) {
            require_once $f;
        }
    }
});

$pdo = function_exists('mema_database_connect') ? mema_database_connect() : null;

$sub = $_GET['mema_admin_path'] ?? '';
$sub = trim((string) $sub, '/');
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if (!in_array($method, ['GET', 'POST'], true)) {
    $method = 'GET';
}

$controller = new \Mema\Controllers\AdminController($pdo, is_array($memaConfig) ? $memaConfig : []);
$controller->route($sub, $method);
