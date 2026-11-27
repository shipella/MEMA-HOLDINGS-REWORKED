<?php
/**
 * MEMA Holdings — Front controller (T1).
 * Pretty URLs → controllers/views per config/routes.php.
 * Trailing-slash normalize, 301 legacy, 404 view, secure session + headers.
 */

declare(strict_types=1);

$GLOBALS['memaConfig'] = $memaConfig = require dirname(__DIR__) . '/includes/bootstrap.php';
$routes = require dirname(__DIR__) . '/config/routes.php';

// ── 1. Normalize trailing slash (/about/ → 301 /about) ──────────
$requestUri = $_SERVER['REQUEST_URI'] ?? '/';
if (($fixed = mema_normalize_trailing_slash($requestUri)) !== null) {
    $qs = parse_url($requestUri, PHP_URL_QUERY);
    mema_redirect($fixed . ($qs ? '?' . $qs : ''), 301);
}

// ── 2. Parse path + method ───────────────────────────────────────
$path   = parse_url($requestUri, PHP_URL_PATH) ?? '/';
$path   = '/' . ltrim((string) $path, '/');
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
// Only GET/POST are routed — anything else is 405 (never silently coerce to GET).
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST');
    mema_view('errors/404', ['path' => $path, 'title' => 'Method not allowed'], 405);
    exit;
}

// Autoload controllers/models (vanilla, no composer required in T1)
// + Mema\ PSR-4 tree in src/ (T2: Store, Models).
// T8: multi-class files (Controllers.php, Models.php) cannot autoload by
// class name, so require them explicitly; config/database.php provides
// mema_database_connect() used directly by views.
require_once MEMA_ROOT . '/config/database.php';
require_once MEMA_ROOT . '/config/seo.php';
require_once MEMA_ROOT . '/config/server.php';
require_once MEMA_ROOT . '/models/Models.php';
require_once MEMA_ROOT . '/controllers/BaseController.php';
require_once MEMA_ROOT . '/controllers/Controllers.php';
require_once MEMA_ROOT . '/controllers/DownloadController.php';
spl_autoload_register(static function (string $class): void {
    if (str_starts_with($class, 'Mema\\')) {
        $rel = str_replace('\\', '/', substr($class, 5)) . '.php';
        $f = MEMA_ROOT . '/src/' . $rel;
        if (is_file($f)) {
            require_once $f;
            return;
        }
    }
    foreach ([MEMA_ROOT . '/controllers/' . $class . '.php', MEMA_ROOT . '/models/' . $class . '.php'] as $f) {
        if (is_file($f)) {
            require_once $f;
            return;
        }
    }
});

/** Match METHOD + PATH against route table with {slug}/{path} segments. */
$matchRoute = static function (string $method, string $path, array $routes): ?array {
    $key = $method . ' ' . $path;
    if (isset($routes[$key])) {
        return ['route' => $routes[$key], 'params' => []];
    }
    foreach ($routes as $pattern => $route) {
        $sp = strpos($pattern, ' ');
        if ($sp === false) {
            continue;
        }
        $m = substr($pattern, 0, $sp);
        $p = substr($pattern, $sp + 1);
        if ($m !== $method || !str_contains($p, '{')) {
            continue;
        }
        $regex = preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $p);
        // {path} may contain slashes (admin deep links).
        $regex = str_replace('(?P<path>[^/]+)', '(?P<path>.+)', $regex);
        if (preg_match('#^' . $regex . '$#', $path, $hits)) {
            $params = [];
            foreach ($hits as $k => $v) {
                if (is_string($k)) {
                    $params[$k] = $v;
                }
            }
            return ['route' => $route, 'params' => $params];
        }
    }
    return null;
};

$found = $matchRoute($method, $path, $routes);

// ── T13: SEO endpoints (sitemap.xml DB 200s only, robots.txt) ──
if ($found === null && $method === 'GET' && ($path === '/sitemap.xml' || $path === '/robots.txt')) {
    if ($path === '/robots.txt') {
        header('Content-Type: text/plain; charset=utf-8');
        echo mema_robots_txt(MEMA_BASE_URL);
        exit;
    }
    $sitemapPdo = function_exists('mema_database_connect') ? mema_database_connect() : null;
    $xml = mema_cache_get('sitemap.xml');
    if ($xml === null) {
        $xml = mema_sitemap_xml($sitemapPdo, MEMA_BASE_URL);
        mema_cache_set('sitemap.xml', $xml, 3600);
    }
    header('Content-Type: application/xml; charset=utf-8');
    echo $xml;
    exit;
}

if ($found === null) {
    mema_view('errors/404', ['path' => $path, 'title' => 'Page not found'], 404);
    exit;
}

$route  = $found['route'];
$params = $found['params'];

// ── 3. Legacy 301s (/products, /packages, /services) ─────────────
if (isset($route['redirect'])) {
    mema_redirect(mema_url((string) $route['redirect']), (int) ($route['code'] ?? 301));
}

// ── 4. Admin gate → admin/index.php owns auth (T1 stub) ──────────
if (!empty($route['admin'])) {
    $sub = $params['path'] ?? null;
    if ($sub === null) {
        // Exact routes (/admin, /admin/login) carry no {path} param — derive from URL.
        $sub = ltrim(substr($path, strlen('/admin')), '/');
    }
    $_GET['mema_admin_path'] = $sub;
    require MEMA_ROOT . '/admin/index.php';
    exit;
}

// ── 5. Controller → view ─────────────────────────────────────────
$controller = $route['controller'] ?? 'PageController';
$action     = $route['action'] ?? 'index';
$view       = $route['view'] ?? null;

try {
    if (class_exists($controller) && method_exists($controller, $action)) {
        $instance = new $controller($memaConfig);
        $result   = $instance->$action($params);
        // Controller may return [view, data] or echo + exit (redirects).
        // T13: SEO defaults fill gaps only — controller slots win.
        if (is_array($result) && isset($result[0])) {
            $seoDefaults = function_exists('mema_seo_defaults') ? mema_seo_defaults($path) : [];
            mema_view((string) $result[0], (array) ($result[1] ?? []) + $seoDefaults + ['active' => $path]);
            exit;
        }
        if (is_string($result) && $result !== '') {
            mema_view($result, ['active' => $path]);
            exit;
        }
    }
    if ($view !== null) {
        $seoDefaults = function_exists('mema_seo_defaults') ? mema_seo_defaults($path) : [];
        mema_view($view, ['active' => $path, 'params' => $params, 'title' => ucfirst(basename($view))] + $seoDefaults);
        exit;
    }
    mema_view('errors/404', ['path' => $path, 'title' => 'Page not found'], 404);
} catch (Throwable $e) {
    error_log('[MEMA][Router] ' . $e->getMessage());
    mema_view('errors/500', ['title' => 'Something went wrong'], 500);
}
