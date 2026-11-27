<?php
/**
 * MEMA Holdings — Route table (T1 scaffold).
 * Format: 'METHOD PATH' => ['controller' => ..., 'action' => ..., 'view' => ...]
 * Dynamic segments use {slug} / {path}. Legacy mappings carry 'redirect' + 'code'.
 */

declare(strict_types=1);

return [
    // ── Core pages ──────────────────────────────────────────────
    'GET /'                => ['controller' => 'HomeController',     'action' => 'index',   'view' => 'home'],
    'GET /about'           => ['controller' => 'PageController',     'action' => 'about',   'view' => 'about'],
    'GET /solutions'       => ['controller' => 'PageController',     'action' => 'solutions','view' => 'solutions'],
    'GET /faq'             => ['controller' => 'PageController',     'action' => 'faq',     'view' => 'faq'],
    'GET /contact'         => ['controller' => 'ContactController',  'action' => 'show',    'view' => 'contact'],
    'POST /contact'        => ['controller' => 'ContactController',  'action' => 'store',   'view' => null],
    'GET /request-service' => ['controller' => 'ServiceController',  'action' => 'request', 'view' => 'request-service'],
    'POST /request-service'=> ['controller' => 'ServiceController',  'action' => 'store',   'view' => null],
    'GET /privacy'         => ['controller' => 'PageController',     'action' => 'privacy', 'view' => 'privacy'],
    'GET /terms'           => ['controller' => 'PageController',     'action' => 'terms',   'view' => 'terms'],

    // ── Product verticals ───────────────────────────────────────
    'GET /m-kulima'        => ['controller' => 'VerticalController', 'action' => 'mkulima', 'view' => 'm-kulima'],
    'GET /m2m'             => ['controller' => 'VerticalController', 'action' => 'm2mIndex','view' => 'm2m/index'],
    'GET /m2m/{slug}'      => ['controller' => 'VerticalController', 'action' => 'm2mShow', 'view' => 'm2m/show'],
    'GET /lipa'            => ['controller' => 'VerticalController', 'action' => 'lipaIndex','view' => 'lipa/index'],
    'GET /lipa/register'   => ['controller' => 'VerticalController', 'action' => 'lipaRegister', 'view' => 'lipa/register'],
    'POST /lipa/register'  => ['controller' => 'VerticalController', 'action' => 'lipaRegisterStore', 'view' => null],
    'GET /lipa/{slug}'     => ['controller' => 'VerticalController', 'action' => 'lipaShow','view' => 'lipa/show'],

    // ── Catalogue (pretty URLs) ─────────────────────────────────
    'GET /products/{slug}' => ['controller' => 'ProductController',  'action' => 'show',    'view' => 'products/show'],
    'GET /services/{slug}' => ['controller' => 'ServiceController',  'action' => 'show',    'view' => 'services/show'],
    'GET /blog/{slug}'     => ['controller' => 'BlogController',     'action' => 'show',    'view' => 'blog/show'],
    'GET /blog'            => ['controller' => 'BlogController',     'action' => 'index',   'view' => 'blog/index'],
    'GET /search'          => ['controller' => 'SearchController',   'action' => 'index',   'view' => 'search'],

    // ── Legacy mappings → 301 (business-critical: keep forever) ─
    // /solutions stays canonical; homepage anchors #products/#packages are
    // page sections (scroll targets, no SEO duplicate). /shop is an alias
    // rendering the same solutions view with canonical /solutions.
    'GET /shop'              => ['controller' => 'PageController',     'action' => 'solutions','view' => 'solutions'],
    'GET /products'        => ['redirect' => '/solutions', 'code' => 301],
    'GET /packages'        => ['redirect' => '/solutions', 'code' => 301],
    'GET /services'        => ['redirect' => '/solutions', 'code' => 301],

    // ── Secure downloads (storage/uploads is outside the webroot) ─
    'GET /download/{slug}' => ['controller' => 'DownloadController', 'action' => 'file', 'view' => null],

    // ── Admin (behind admin/* auth gate in admin/index.php) ─────
    'GET /admin'            => ['controller' => 'AdminController', 'action' => 'dashboard', 'view' => null, 'admin' => true],
    'GET /admin/login'      => ['controller' => 'AdminController', 'action' => 'route',     'view' => null, 'admin' => true],
    'POST /admin/login'     => ['controller' => 'AdminController', 'action' => 'route',     'view' => null, 'admin' => true],
    'GET /admin/{path}'     => ['controller' => 'AdminController', 'action' => 'route',     'view' => null, 'admin' => true],
    'POST /admin/{path}'    => ['controller' => 'AdminController', 'action' => 'route',     'view' => null, 'admin' => true],
];
