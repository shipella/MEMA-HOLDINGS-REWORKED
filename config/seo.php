<?php
/**
 * MEMA Holdings — SEO single source (T13).
 * Vanilla PHP, no framework. Centralises per-path titles / meta /
 * canonical / Open Graph / Twitter tags, plus DB-driven sitemap.xml
 * (HTTP-200 pages only: active products/services, published posts)
 * and robots.txt. Secrets-free — no DB creds here.
 *
 * Usage (front controller):
 *   require_once MEMA_ROOT . '/config/seo.php';
 *   $defaults = mema_seo_defaults($path);          // full default set
 *   $data = $controllerData + $defaults;           // controller wins
 *   echo mema_sitemap_xml($pdo, MEMA_BASE_URL);    // /sitemap.xml
 *   echo mema_robots_txt(MEMA_BASE_URL);           // /robots.txt
 */

declare(strict_types=1);

if (!function_exists('mema_seo_static')) {
    /**
     * Static marketing pages: path => [title, description].
     * Titles are short names; the layout appends " — <subtitle>".
     *
     * @return array<string,array{title:string,description:string}>
     */
    function mema_seo_static(): array
    {
        return [
            '/'                => ['title' => 'Home', 'description' => 'MEMA Holdings — Vodacom Business Partner: FWA & SME internet, M2M, Lipa Till, M-Kulima, VodaFibre across Tanzania.'],
            '/about'           => ['title' => 'About', 'description' => 'About MEMA Holdings — Vodacom Business Partner connecting homes, SMEs, farms and machines across Tanzania.'],
            '/solutions'       => ['title' => 'Solutions', 'description' => 'MEMA solutions — FWA & SME internet, VodaFibre, M2M, Lipa Till and M-Kulima. Priced from the database, Contact us where seasonal.'],
            '/m2m'             => ['title' => 'M2M & Internet', 'description' => 'MEMA M2M & internet — Vodacom Business connectivity for machines, fleets and branches.'],
            '/lipa'            => ['title' => 'Lipa Till', 'description' => 'Lipa Till by MEMA — free registration, till number in 24h. Accept mobile payments anywhere in Tanzania.'],
            '/lipa/register'   => ['title' => 'Become a Lipa Merchant', 'description' => 'Register for a Lipa Till number with MEMA — free registration, onboarding in 24h.'],
            '/m-kulima'        => ['title' => 'M-Kulima', 'description' => 'M-Kulima by MEMA — farm-gate produce trade across Tanzania. Seasonal pricing, Contact us for today rates.'],
            '/faq'             => ['title' => 'FAQ', 'description' => 'MEMA help centre — answers on FWA, VodaFibre, SME, M2M, Lipa Till and M-Kulima.'],
            '/blog'            => ['title' => 'Resources', 'description' => 'MEMA Resources — guides for FWA, VodaFibre, SME, M2M, Lipa Till and M-Kulima across Tanzania.'],
            '/contact'         => ['title' => 'Contact', 'description' => 'Contact MEMA Holdings — call, mail or send the form. We reply within 1 business day.'],
            '/request-service' => ['title' => 'Request a service', 'description' => 'Request a MEMA service — site survey, fibre install, Lipa onboarding, M-Kulima. We reply within 1 business day.'],
            '/privacy'         => ['title' => 'Privacy', 'description' => 'MEMA Holdings privacy policy — how we handle your data.'],
            '/terms'           => ['title' => 'Terms', 'description' => 'MEMA Holdings terms of service.'],
        ];
    }
}

if (!function_exists('mema_seo_canonical')) {
    /** Absolute canonical URL for a site path. */
    function mema_seo_canonical(string $path, ?string $base = null): string
    {
        $base = $base ?? (defined('MEMA_BASE_URL') ? MEMA_BASE_URL : '');
        if ($path === '' || $path[0] !== '/') {
            $path = '/' . $path;
        }
        return rtrim((string) $base, '/') . $path;
    }
}

if (!function_exists('mema_seo_defaults')) {
    /**
     * Full SEO slot set for a path (matches views/layouts/base.php slots).
     * Dynamic slugs (/products/x, /services/x, /blog/x, /m2m/x, /lipa/x)
     * get sensible fallbacks; controllers override per-row from the DB.
     *
     * @return array<string,string>
     */
    function mema_seo_defaults(string $path): array
    {
        $static = mema_seo_static();
        $meta = $static[$path] ?? null;

        $title = $meta['title'] ?? 'MEMA Holdings';
        $desc  = $meta['description'] ?? 'MEMA Holdings — Vodacom Business Partner: FWA & SME internet, M2M, Lipa Till, M-Kulima, VodaFibre across Tanzania.';
        $type  = 'website';
        $robots = 'index, follow';

        // Dynamic catalogue slugs: humanised fallback (controller DB row wins).
        if ($meta === null && preg_match('#^/(products|services|blog|m2m|lipa)/([^/]+)$#', $path, $m)) {
            $slug = (string) $m[2];
            $label = ucwords(str_replace(['-', '_'], ' ', $slug));
            $kind = $m[1] === 'blog' ? 'Resources article' : ($m[1] === 'products' ? 'Product' : 'Service');
            $title = $label;
            $desc = "MEMA Holdings {$kind} — {$label}. Priced from the database, Contact us where seasonal.";
            if ($m[1] === 'blog') {
                $type = 'article';
            }
        }
        if ($path === '/search') {
            $robots = 'noindex, follow';
            $title = 'Search';
            $desc = 'Search MEMA Holdings — products, services, resources and FAQs.';
        }

        $canonical = mema_seo_canonical($path);
        $ogImage = rtrim(defined('MEMA_BASE_URL') ? MEMA_BASE_URL : '', '/') . '/assets/img/mema-logo.png';
        $subtitle = 'Vodacom Business Partner — Internet, M2M, Lipa & M-Kulima';

        return [
            'title'           => $title,
            'subtitle'        => $subtitle,
            'metaDescription' => mb_substr($desc, 0, 160),
            'canonical'       => $path,
            'ogTitle'         => $title . ' — MEMA Holdings',
            'ogDescription'   => mb_substr($desc, 0, 200),
            'ogImage'         => $ogImage,
            'ogType'          => $type,
            'robots'          => $robots,
            // Absolute canonical is derived in base.php; kept here for feeds.
            'canonicalUrl'    => $canonical,
        ];
    }
}

if (!function_exists('mema_sitemap_urls')) {
    /**
     * All sitemap URLs: static 200s + DB slugs that render HTTP 200
     * (products/services status=active, blog_posts status=published).
     * Drafts, inactive rows, /search (noindex), /admin/* and /download/*
     * are NEVER listed. Fail-closed to the static list when DB is down.
     *
     * @return array<int,array{loc:string,lastmod?:string,changefreq?:string,priority?:string}>
     */
    function mema_sitemap_urls(?PDO $pdo, ?string $base = null): array
    {
        $base = rtrim($base ?? (defined('MEMA_BASE_URL') ? MEMA_BASE_URL : ''), '/');
        $abs = static function (string $p) use ($base): string {
            return $base . $p;
        };
        $today = gmdate('Y-m-d');

        $urls = [];
        $staticFreq = [
            '/' => ['daily', '1.0'], '/solutions' => ['daily', '0.9'],
            '/m2m' => ['weekly', '0.8'], '/lipa' => ['weekly', '0.8'],
            '/lipa/register' => ['monthly', '0.6'], '/m-kulima' => ['weekly', '0.8'],
            '/about' => ['monthly', '0.6'], '/blog' => ['daily', '0.7'],
            '/faq' => ['weekly', '0.6'], '/contact' => ['monthly', '0.6'],
            '/request-service' => ['monthly', '0.7'],
            '/privacy' => ['yearly', '0.3'], '/terms' => ['yearly', '0.3'],
        ];
        foreach ($staticFreq as $p => [$freq, $prio]) {
            $urls[] = ['loc' => $abs($p), 'lastmod' => $today, 'changefreq' => $freq, 'priority' => $prio];
        }

        if ($pdo instanceof PDO) {
            // Catalogue slugs — 200s only (controller 404s otherwise, never listed).
            $queries = [
                ["SELECT `slug`, `updated_at` FROM `products` WHERE `status` = 'active' ORDER BY `id` ASC LIMIT 2000", '/products/', 'weekly', '0.8'],
                ["SELECT `slug`, `updated_at` FROM `services` WHERE `status` = 'active' ORDER BY `id` ASC LIMIT 1000", '/services/', 'weekly', '0.7'],
                ["SELECT `slug`, `updated_at` FROM `blog_posts` WHERE `status` = 'published' ORDER BY `published_at` DESC, `id` DESC LIMIT 2000", '/blog/', 'weekly', '0.6'],
            ];
            foreach ($queries as [$sql, $prefix, $freq, $prio]) {
                try {
                    $st = $pdo->query($sql);
                    if ($st === false) {
                        continue;
                    }
                    foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $row) {
                        $slug = trim((string) ($row['slug'] ?? ''));
                        if ($slug === '' || preg_match('#[^A-Za-z0-9\-_]#', $slug)) {
                            continue;
                        }
                        $lm = substr((string) ($row['updated_at'] ?? ''), 0, 10);
                        $urls[] = [
                            'loc' => $abs($prefix . $slug),
                            'lastmod' => preg_match('/^\d{4}-\d{2}-\d{2}$/', $lm) ? $lm : $today,
                            'changefreq' => $freq,
                            'priority' => $prio,
                        ];
                    }
                } catch (Throwable $ignored) {
                    // Fail-closed: keep the static list, skip this section.
                }
            }
        }

        return $urls;
    }
}

if (!function_exists('mema_sitemap_xml')) {
    /** Render sitemap.xml (UTF-8, escaped locs). */
    function mema_sitemap_xml(?PDO $pdo, ?string $base = null): string
    {
        $out = ['<?xml version="1.0" encoding="UTF-8"?>'];
        $out[] = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
        foreach (mema_sitemap_urls($pdo, $base) as $u) {
            $out[] = '  <url>';
            $out[] = '    <loc>' . htmlspecialchars($u['loc'], ENT_XML1, 'UTF-8') . '</loc>';
            if (!empty($u['lastmod'])) {
                $out[] = '    <lastmod>' . htmlspecialchars($u['lastmod'], ENT_XML1, 'UTF-8') . '</lastmod>';
            }
            if (!empty($u['changefreq'])) {
                $out[] = '    <changefreq>' . htmlspecialchars($u['changefreq'], ENT_XML1, 'UTF-8') . '</changefreq>';
            }
            if (!empty($u['priority'])) {
                $out[] = '    <priority>' . htmlspecialchars($u['priority'], ENT_XML1, 'UTF-8') . '</priority>';
            }
            $out[] = '  </url>';
        }
        $out[] = '</urlset>';
        return implode("\n", $out) . "\n";
    }
}

if (!function_exists('mema_robots_txt')) {
    /** Render robots.txt (sitemap absolute, admin/download/search disallowed). */
    function mema_robots_txt(?string $base = null): string
    {
        $base = rtrim($base ?? (defined('MEMA_BASE_URL') ? MEMA_BASE_URL : ''), '/');
        return "User-agent: *\n"
            . "Allow: /\n"
            . "Disallow: /admin\n"
            . "Disallow: /download/\n"
            . "Disallow: /search\n"
            . "\n"
            . "Sitemap: {$base}/sitemap.xml\n";
    }
}

// `require config/seo.php` returns the static map for inspection/tooling.
return mema_seo_static();
