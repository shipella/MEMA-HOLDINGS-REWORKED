<?php
/**
 * MEMA Holdings — Server / performance single source (T13).
 * Vanilla PHP, no framework. Covers the perf half of T13:
 *
 *  - .htaccess contract: gzip (mod_deflate) + Expires/Cache-Control for
 *    static assets (see /.htaccess and /public/.htaccess).
 *  - DB indexes: mema_server_required_indexes() lists every index the
 *    hot queries need; mema_server_ensure_indexes() creates missing ones
 *    (SHOW INDEX check, safe to run repeatedly — manual/CLI only).
 *  - Pagination: mema_paginate() clamps page/perPage/offset in one place
 *    so blog + admin lists share the same math (no giant LIMITs).
 *  - Server cache: mema_cache_get()/set() file cache in
 *    <project>/storage/cache (0755, outside webroot) for expensive,
 *    slow-changing payloads (sitemap.xml 1h). Atomic temp+rename writes.
 */

declare(strict_types=1);

if (!function_exists('mema_paginate')) {
    /**
     * Clamp pagination math. Never returns page < 1, perPage outside
     * 1..100, or offset < 0. Out-of-range pages clamp to the last page.
     *
     * @return array{page:int,pages:int,perPage:int,offset:int,limit:int,total:int}
     */
    function mema_paginate(int $total, int $page, int $perPage): array
    {
        $total = max(0, $total);
        $perPage = max(1, min(100, $perPage));
        $pages = max(1, (int) ceil($total / $perPage));
        $page = max(1, min($page < 1 ? 1 : $page, $pages));
        return [
            'page'    => $page,
            'pages'   => $pages,
            'perPage' => $perPage,
            'offset'  => ($page - 1) * $perPage,
            'limit'   => $perPage,
            'total'   => $total,
        ];
    }
}

if (!function_exists('mema_cache_dir')) {
    /** Absolute cache dir (outside webroot), created 0755 on demand. */
    function mema_cache_dir(): string
    {
        $root = defined('MEMA_ROOT') ? MEMA_ROOT : dirname(__DIR__);
        $dir = $root . '/storage/cache';
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }
        @chmod($dir, 0755);
        return $dir;
    }
}

if (!function_exists('mema_cache_key_path')) {
    /** Map a cache key to a contained file path (null on bad key). */
    function mema_cache_key_path(string $key): ?string
    {
        if (!preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/', $key)) {
            return null;
        }
        $dir = mema_cache_dir();
        $real = realpath($dir);
        if ($real === false) {
            return null;
        }
        $abs = $real . DIRECTORY_SEPARATOR . $key . '.cache';
        if (!str_starts_with($abs, $real . DIRECTORY_SEPARATOR)) {
            return null;
        }
        return $abs;
    }
}

if (!function_exists('mema_cache_get')) {
    /** Read a cache entry; null on miss/expiry/corruption. */
    function mema_cache_get(string $key): ?string
    {
        $path = mema_cache_key_path($key);
        if ($path === null || !is_file($path)) {
            return null;
        }
        $raw = @file_get_contents($path);
        if ($raw === false || strlen($raw) < 12) {
            return null;
        }
        $expiry = (int) substr($raw, 0, 10);
        if ($expiry !== 0 && $expiry < time()) {
            @unlink($path);
            return null;
        }
        return substr($raw, 11);
    }
}

if (!function_exists('mema_cache_set')) {
    /** Store a cache entry with TTL seconds (0 = no expiry). Atomic write. */
    function mema_cache_set(string $key, string $value, int $ttl = 3600): bool
    {
        $path = mema_cache_key_path($key);
        if ($path === null) {
            return false;
        }
        $ttl = max(0, $ttl);
        $expiry = $ttl === 0 ? 0 : (time() + $ttl);
        $payload = sprintf('%010d', $expiry) . "\n" . $value;
        $tmp = $path . '.' . bin2hex(random_bytes(6)) . '.tmp';
        if (@file_put_contents($tmp, $payload, LOCK_EX) === false) {
            return false;
        }
        @chmod($tmp, 0644);
        if (!@rename($tmp, $path)) {
            @unlink($tmp);
            return false;
        }
        return true;
    }
}

if (!function_exists('mema_cache_clear')) {
    /** Delete one cache entry (true when gone). */
    function mema_cache_clear(string $key): bool
    {
        $path = mema_cache_key_path($key);
        if ($path === null) {
            return false;
        }
        if (!is_file($path)) {
            return true;
        }
        return @unlink($path);
    }
}

if (!function_exists('mema_server_required_indexes')) {
    /**
     * Index contract for the hot queries (mirrors database/schema.sql).
     * @return array<string,array<string,string>> table => [index => columns]
     */
    function mema_server_required_indexes(): array
    {
        return [
            'users'            => ['uq_users_email' => 'email', 'idx_users_role' => 'role', 'idx_users_status' => 'status'],
            'admins'           => ['uq_admins_email' => 'email'],
            'categories'       => ['uq_categories_slug' => 'slug', 'idx_categories_active' => 'is_active, sort_order'],
            'products'         => ['uq_products_slug' => 'slug', 'idx_products_category' => 'category_id', 'idx_products_status' => 'status, featured, sort_order'],
            'product_images'   => ['idx_product_images_product' => 'product_id, sort_order'],
            'services'         => ['uq_services_slug' => 'slug', 'idx_services_status' => 'status, sort_order'],
            'service_features' => ['idx_service_features_service' => 'service_id, sort_order'],
            'hero_slides'      => ['idx_hero_active' => 'is_active, sort_order'],
            'blog_categories'  => ['uq_blog_categories_slug' => 'slug'],
            'blog_posts'       => ['uq_blog_posts_slug' => 'slug', 'idx_blog_posts_status' => 'status, published_at', 'idx_blog_posts_category' => 'category_id'],
            'faqs'             => ['idx_faqs_category' => 'category, is_active, sort_order'],
            'contact_messages' => ['idx_contact_messages_status' => 'status, created_at'],
            'leads'            => ['idx_leads_status' => 'status, created_at', 'idx_leads_service' => 'service_id'],
            'service_requests' => ['idx_service_requests_status' => 'status, created_at'],
            'orders'           => ['uq_orders_number' => 'order_number', 'idx_orders_status' => 'status, created_at'],
        ];
    }
}

if (!function_exists('mema_server_ensure_indexes')) {
    /**
     * Create missing indexes from the contract (SHOW INDEX check first).
     * Manual/CLI use only — never on the hot path. Returns created names.
     *
     * @return array<int,string>
     */
    function mema_server_ensure_indexes(PDO $db): array
    {
        $created = [];
        $ddl = [
            'users' => [
                'uq_users_email' => 'ALTER TABLE `users` ADD UNIQUE KEY `uq_users_email` (`email`)',
                'idx_users_role' => 'ALTER TABLE `users` ADD KEY `idx_users_role` (`role`)',
                'idx_users_status' => 'ALTER TABLE `users` ADD KEY `idx_users_status` (`status`)',
            ],
            'admins' => [
                'uq_admins_email' => 'ALTER TABLE `admins` ADD UNIQUE KEY `uq_admins_email` (`email`)',
            ],
            'categories' => [
                'uq_categories_slug' => 'ALTER TABLE `categories` ADD UNIQUE KEY `uq_categories_slug` (`slug`)',
                'idx_categories_active' => 'ALTER TABLE `categories` ADD KEY `idx_categories_active` (`is_active`, `sort_order`)',
            ],
            'products' => [
                'uq_products_slug' => 'ALTER TABLE `products` ADD UNIQUE KEY `uq_products_slug` (`slug`)',
                'idx_products_category' => 'ALTER TABLE `products` ADD KEY `idx_products_category` (`category_id`)',
                'idx_products_status' => 'ALTER TABLE `products` ADD KEY `idx_products_status` (`status`, `featured`, `sort_order`)',
                'idx_products_badge' => 'ALTER TABLE `products` ADD KEY `idx_products_badge` (`badge`)',
            ],
            'product_images' => [
                'idx_product_images_product' => 'ALTER TABLE `product_images` ADD KEY `idx_product_images_product` (`product_id`, `sort_order`)',
            ],
            'services' => [
                'uq_services_slug' => 'ALTER TABLE `services` ADD UNIQUE KEY `uq_services_slug` (`slug`)',
                'idx_services_status' => 'ALTER TABLE `services` ADD KEY `idx_services_status` (`status`, `sort_order`)',
            ],
            'service_features' => [
                'idx_service_features_service' => 'ALTER TABLE `service_features` ADD KEY `idx_service_features_service` (`service_id`, `sort_order`)',
            ],
            'hero_slides' => [
                'idx_hero_active' => 'ALTER TABLE `hero_slides` ADD KEY `idx_hero_active` (`is_active`, `sort_order`)',
            ],
            'blog_categories' => [
                'uq_blog_categories_slug' => 'ALTER TABLE `blog_categories` ADD UNIQUE KEY `uq_blog_categories_slug` (`slug`)',
            ],
            'blog_posts' => [
                'uq_blog_posts_slug' => 'ALTER TABLE `blog_posts` ADD UNIQUE KEY `uq_blog_posts_slug` (`slug`)',
                'idx_blog_posts_status' => 'ALTER TABLE `blog_posts` ADD KEY `idx_blog_posts_status` (`status`, `published_at`)',
                'idx_blog_posts_category' => 'ALTER TABLE `blog_posts` ADD KEY `idx_blog_posts_category` (`category_id`)',
            ],
            'faqs' => [
                'idx_faqs_category' => 'ALTER TABLE `faqs` ADD KEY `idx_faqs_category` (`category`, `is_active`, `sort_order`)',
            ],
            'contact_messages' => [
                'idx_contact_messages_status' => 'ALTER TABLE `contact_messages` ADD KEY `idx_contact_messages_status` (`status`, `created_at`)',
            ],
            'leads' => [
                'idx_leads_status' => 'ALTER TABLE `leads` ADD KEY `idx_leads_status` (`status`, `created_at`)',
                'idx_leads_source' => 'ALTER TABLE `leads` ADD KEY `idx_leads_source` (`source`)',
                'idx_leads_service' => 'ALTER TABLE `leads` ADD KEY `idx_leads_service` (`service_id`)',
            ],
            'service_requests' => [
                'idx_service_requests_status' => 'ALTER TABLE `service_requests` ADD KEY `idx_service_requests_status` (`status`, `created_at`)',
            ],
            'orders' => [
                'uq_orders_number' => 'ALTER TABLE `orders` ADD UNIQUE KEY `uq_orders_number` (`order_number`)',
                'idx_orders_status' => 'ALTER TABLE `orders` ADD KEY `idx_orders_status` (`status`, `created_at`)',
            ],
        ];
        foreach ($ddl as $table => $indexes) {
            try {
                $have = [];
                $st = $db->query('SHOW INDEX FROM `' . str_replace('`', '', $table) . '`');
                if ($st !== false) {
                    foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $row) {
                        $have[(string) ($row['Key_name'] ?? '')] = true;
                    }
                }
            } catch (Throwable $ignored) {
                continue; // Table missing — schema.sql owns creation.
            }
            foreach ($indexes as $name => $sql) {
                if (isset($have[$name])) {
                    continue;
                }
                try {
                    $db->exec($sql);
                    $created[] = $table . '.' . $name;
                } catch (Throwable $ignored) {
                    // Race / duplicate — safe to ignore.
                }
            }
        }
        return $created;
    }
}

// `require config/server.php` returns the index contract for inspection.
return mema_server_required_indexes();
