<?php /** MEMA page controllers (T5 — DB reads via Models, graceful null-DB fallback). */
declare(strict_types=1);
require_once __DIR__ . '/BaseController.php';
// T13: shared pagination math (clamped page/perPage/offset, no giant LIMITs).
if (!function_exists('mema_paginate')) {
    require_once dirname(__DIR__) . '/config/server.php';
}

class HomeController extends BaseController {
    public function index(array $p = []): array {
        $db = $this->db;
        $hero = $db ? (new HeroSlide($db))->active() : [];
        $settings = $db ? (new Setting($db))->all() : [];
        $featuredProducts = $db ? (new Product($db))->featured(8) : [];
        $featuredServices = $db ? (new Service($db))->featured(8) : [];
        $fibreTiers = $db ? (new Product($db))->fibreTiers() : [];
        $why = $db ? (new HomepageSection($db))->findByKey('why_mema') : null;
        $promo = $db ? (new HomepageSection($db))->findByKey('promo_banner') : null;
        $posts = $db ? (new BlogPost($db))->latest(3) : [];
        // Shop anchors (#products / #packages): FWA routers + unlimited plans
        // from products/category fwa. Split by sort_order (routers 10–50,
        // packages 300–370 per seeds.sql). Non-breaking additions only.
        $shopRouters = [];
        $shopPackages = [];
        if ($db) {
            try {
                $pm = new Product($db);
                $fwa = $pm->byCategorySlug('fwa', 20);
                $routerSlugs = ['vodacom-gl738-4g', 'zte-k12-4g-plus', 'atel-ld571-5g', 'nokia-fastmile-5g', 'zte-mc888-5g-flagship'];
                $bySlug = [];
                foreach ($fwa as $row) { $bySlug[(string)($row['slug'] ?? '')] = $row; }
                foreach ($routerSlugs as $s) { if (isset($bySlug[$s])) { $shopRouters[] = $bySlug[$s]; } }
                if (count($shopRouters) < 5) {
                    $routersByOrder = array_values(array_filter($fwa, static fn($r): bool => (int)($r['sort_order'] ?? 999) < 100));
                    foreach ($routersByOrder as $r) {
                        $exists = false;
                        foreach ($shopRouters as $s2) { if (($s2['slug'] ?? '') === ($r['slug'] ?? '')) { $exists = true; break; } }
                        if (!$exists) { $shopRouters[] = $r; }
                        if (count($shopRouters) >= 5) { break; }
                    }
                }
                $shopRouters = array_slice($shopRouters, 0, 5);
                $pkgs = array_values(array_filter($fwa, static fn($r): bool => (int)($r['sort_order'] ?? 0) >= 300));
                usort($pkgs, static fn($a, $b): int => ((float)($a['price'] ?? 0)) <=> ((float)($b['price'] ?? 0)));
                $shopPackages = array_slice($pkgs, 0, 8);
            } catch (Throwable $e) { $shopRouters = []; $shopPackages = []; }
        }
        // Stats: hidden unless explicitly verified in settings (show_stats=1).
        $showStats = (($settings['show_stats'] ?? '') === '1');
        return $this->view('home', [
            'title' => 'Home',
            'subtitle' => 'Vodacom Business Partner',
            'active' => '/',
            'canonical' => '/',
            'heroSlides' => $hero,
            'settings' => $settings,
            'featuredProducts' => $featuredProducts,
            'featuredServices' => $featuredServices,
            'fibreTiers' => $fibreTiers,
            'whySection' => $why,
            'whyItems' => HomepageSection::decodeContent($why['content'] ?? null),
            'promoSection' => $promo,
            'promoItems' => HomepageSection::decodeContent($promo['content'] ?? null),
            'posts' => $posts,
            'showStats' => $showStats,
            'shopRouters' => $shopRouters,
            'shopPackages' => $shopPackages,
        ]);
    }
}

class PageController extends BaseController {
    public function about(array $p = []): array {
        $settings = $this->db ? (new Setting($this->db))->all() : [];
        // Team: normalized /assets/img lowercase-dash files (DB/settings override when present).
        $team = [
            ['name' => 'Michael Kitulizo', 'role' => 'Managing Director', 'image' => '/assets/img/team-michael-kitulizo.png'],
            ['name' => 'Mustafa Maulid', 'role' => 'Sales Manager', 'image' => '/assets/img/team-mustafa-maulid.png'],
            ['name' => 'Brian Shipella', 'role' => 'Lipa Supervisor', 'image' => '/assets/img/team-brian-shipella.png'],
            ['name' => 'Neema Shuletete', 'role' => 'Lipa Lead', 'image' => '/assets/img/team-neema-shuletete.png'],
            ['name' => 'Mbuva Meja', 'role' => 'M2M Lead', 'image' => '/assets/img/team-mbuva-meja.png'],
            ['name' => 'Loveness Kowero', 'role' => 'Agri Lead', 'image' => '/assets/img/team-loveness-kowero.png'],
            ['name' => 'Fransica Soka', 'role' => 'Agri Sales Executive', 'image' => '/assets/img/team-fransica-soka.png'],
        ];
        return $this->view('about', [
            'title' => 'About', 'active' => '/about', 'canonical' => '/about',
            'settings' => $settings, 'team' => $team,
        ]);
    }
    public function solutions(array $p = []): array {
        $db = $this->db;
        return $this->view('solutions', [
            'title' => 'Solutions', 'active' => '/solutions', 'canonical' => '/solutions',
            'categories' => $db ? (new Category($db))->active() : [],
            'products' => $db ? (new Product($db))->allActive(60) : [],
            'services' => $db ? (new Service($db))->allActive(40) : [],
        ]);
    }
    public function faq(array $p = []): array {
        $grouped = $this->db ? (new Faq($this->db))->grouped() : [];
        return $this->view('faq', [
            'title' => 'FAQ', 'active' => '/faq', 'canonical' => '/faq',
            'faqsGrouped' => $grouped,
        ]);
    }
    public function privacy(array $p = []): array {
        $settings = $this->db ? (new Setting($this->db))->all() : [];
        return $this->view('privacy', [
            'title' => 'Privacy', 'active' => '/privacy', 'canonical' => '/privacy',
            'body' => $settings['privacy_body'] ?? '',
        ]);
    }
    public function terms(array $p = []): array {
        $settings = $this->db ? (new Setting($this->db))->all() : [];
        return $this->view('terms', [
            'title' => 'Terms', 'active' => '/terms', 'canonical' => '/terms',
            'body' => $settings['terms_body'] ?? '',
        ]);
    }
}

class ProductController extends BaseController {
    public function show(array $p = []): array {
        $slug = trim((string)($p['slug'] ?? ''));
        require_once MEMA_ROOT . '/models/Models.php';
        $db = $this->db;
        $product = $db ? (new Product($db))->findBySlug($slug) : null;
        // findBySlug in global model returns row without join extras; enrich.
        if (is_array($product)) {
            $pm = new Product($db);
            $gallery = $pm->images((int)($product['id'] ?? 0));
            $related = $pm->related($product, 4);
            $catName = '';
            $catSlug = '';
            if ($db) {
                try {
                    $st = $db->prepare('SELECT c.`name`, c.`slug` FROM `categories` c INNER JOIN `products` p ON p.`category_id` = c.`id` WHERE p.`id` = :id LIMIT 1');
                    $st->execute(['id' => (int)($product['id'] ?? 0)]);
                    $c = $st->fetch();
                    if (is_array($c)) { $catName = (string)($c['name'] ?? ''); $catSlug = (string)($c['slug'] ?? ''); }
                } catch (Throwable $e) { /* leave blank */ }
            }
            $product['category_name'] = $product['category_name'] ?? $catName;
            $product['category_slug'] = $product['category_slug'] ?? $catSlug;
        } else { $gallery = []; $related = []; }
        $title = is_array($product) ? (string)($product['name'] ?? $slug) : ($slug !== '' ? ucwords(str_replace(['-', '_'], ' ', $slug)) : 'Product');
        $desc = is_array($product) ? (string)(($product['short_desc'] ?? '') !== '' ? $product['short_desc'] : ($product['description'] ?? '')) : 'MEMA Holdings product detail — priced from the database, Contact us where seasonal.';
        return $this->view('products/show', [
            'title' => $title, 'slug' => $slug,
            'active' => '/solutions', 'canonical' => '/products/' . $slug,
            'metaDescription' => mb_substr($desc, 0, 160),
            'ogTitle' => $title . ' — MEMA Holdings',
            'ogDescription' => mb_substr($desc, 0, 200),
            'ogImage' => is_array($product) && !empty($product['image']) ? (string)$product['image'] : '/assets/img/mema-logo.png',
            'ogType' => 'product',
            'product' => $product, 'gallery' => $gallery, 'related' => $related,
        ]);
    }
}

class ServiceController extends BaseController {
    public function request(array $p = []): array {
        require_once MEMA_ROOT . '/models/Models.php';
        $db = $this->db;
        $services = $db ? (new Service($db))->allActive(40) : [];
        $pre = trim((string)($_GET['package'] ?? $_GET['service'] ?? ''));
        return $this->view('request-service', [
            'title' => 'Request a service',
            'active' => '/request-service', 'canonical' => '/request-service',
            'metaDescription' => 'Request a MEMA service — site survey, fibre install, Lipa onboarding, M-Kulima. We reply within 1 business day.',
            'services' => $services, 'preselect' => $pre,
            'sent' => ($_GET['sent'] ?? '') === '1',
            'errors' => [], 'old' => ['service' => $pre],
        ]);
    }
    public function store(array $p = []): void {
        require_once MEMA_ROOT . '/models/Models.php';
        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && !mema_csrf_check($_POST['_csrf'] ?? null)) {
            mema_view('errors/500', ['title' => 'Invalid session'], 419);
            exit;
        }
        $in = $_POST;
        $name = trim((string)($in['name'] ?? ''));
        $company = trim((string)($in['company'] ?? ''));
        $phone = trim((string)($in['phone'] ?? ''));
        $email = trim((string)($in['email'] ?? ''));
        $location = trim((string)($in['location'] ?? ''));
        $serviceSlug = trim((string)($in['service'] ?? ''));
        $message = trim((string)($in['message'] ?? ''));
        $old = [
            'name' => mb_substr($name, 0, 150), 'company' => mb_substr($company, 0, 191),
            'phone' => mb_substr($phone, 0, 30), 'email' => mb_substr($email, 0, 191),
            'location' => mb_substr($location, 0, 255), 'service' => mb_substr($serviceSlug, 0, 191),
            'message' => mb_substr($message, 0, 5000),
        ];
        $errors = [];
        if ($name === '' || mb_strlen($name) < 2) { $errors['Name'] = 'Please enter your name.'; }
        if ($phone === '') { $errors['Phone'] = 'Phone is required (07… or 255…).'; }
        elseif (!preg_match('/^(?:\+?255|0)?[67]\d{8}$/', preg_replace('/[\s\-]/', '', $phone))) {
            $errors['Phone'] = 'Enter a valid Tanzanian mobile number.';
        }
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) { $errors['Email'] = 'Enter a valid email or leave it blank.'; }
        if ($serviceSlug === '') { $errors['Service'] = 'Choose a service.'; }
        if ($message !== '' && mb_strlen($message) > 5000) { $errors['Message'] = 'Message is too long.'; }
        $db = $this->db;
        $services = $db ? (new Service($db))->allActive(40) : [];
        $serviceId = null;
        $serviceName = $serviceSlug;
        if ($serviceSlug !== '' && $db) {
            try {
                $row = (new Service($db))->findBySlug($serviceSlug);
                if (is_array($row) && isset($row['id'])) { $serviceId = (int)$row['id']; $serviceName = (string)($row['name'] ?? $serviceSlug); }
            } catch (Throwable $e) { /* keep slug as label */ }
        }
        if ($errors !== []) {
            mema_view('request-service', [
                'title' => 'Request a service', 'active' => '/request-service', 'canonical' => '/request-service',
                'services' => $services, 'preselect' => $serviceSlug,
                'sent' => false, 'errors' => $errors, 'old' => $old,
            ], 422);
            exit;
        }
        try {
            if (!$db) { throw new RuntimeException('Database unavailable; request not saved.'); }
            // 1) service_requests row.
            (new ServiceRequest($db))->create([
                'name' => $name, 'phone' => $phone,
                'email' => $email !== '' ? $email : null,
                'service_id' => $serviceId, 'location' => $location !== '' ? $location : null,
                'message' => trim(($company !== '' ? 'Company: ' . $company . "\n" : '') . $message) !== '' ? trim(($company !== '' ? 'Company: ' . $company . "\n" : '') . $message) : null,
            ]);
            // 2) mirror to leads (source WEBSITE, never silently dropped).
            (new Lead($db))->capture([
                'name' => $name, 'phone' => $phone,
                'email' => $email !== '' ? $email : null,
                'company' => $company !== '' ? $company : null,
                'location' => $location !== '' ? $location : null,
                'package' => $serviceName,
                'message' => $message !== '' ? $message : ('Service request: ' . $serviceName),
                'source' => 'WEBSITE', 'service_id' => $serviceId,
            ]);
        } catch (Throwable $e) {
            error_log('[MEMA][RequestService] save failed: ' . $e->getMessage());
            mema_view('request-service', [
                'title' => 'Request a service', 'active' => '/request-service', 'canonical' => '/request-service',
                'services' => $services, 'preselect' => $serviceSlug,
                'sent' => false,
                'errors' => ['Form' => 'We could not save your request just now. Please contact us and we will help manually.'],
                'old' => $old,
            ], 500);
            exit;
        }
        // PRG thank-you.
        mema_redirect(mema_url('/request-service?sent=1'), 303);
    }
    public function show(array $p = []): array {
        require_once MEMA_ROOT . '/models/Models.php';
        $slug = trim((string)($p['slug'] ?? ''));
        $db = $this->db;
        $service = $db ? (new Service($db))->findBySlug($slug) : null;
        $features = [];
        $related = [];
        if (is_array($service)) {
            $sm = new Service($db);
            try { $features = $sm->features((int)($service['id'] ?? 0)); } catch (Throwable $e) { $features = []; }
            if (empty($features) && isset($service['features']) && is_array($service['features'])) { $features = $service['features']; }
            $related = $sm->related($service, 3);
        }
        $title = is_array($service) ? (string)($service['name'] ?? $slug) : ($slug !== '' ? ucwords(str_replace(['-', '_'], ' ', $slug)) : 'Service');
        $desc = is_array($service) ? (string)(($service['short_desc'] ?? '') !== '' ? $service['short_desc'] : ($service['description'] ?? '')) : 'MEMA Holdings service detail — Contact us for today pricing.';
        return $this->view('services/show', [
            'title' => $title, 'slug' => $slug,
            'active' => '/solutions', 'canonical' => '/services/' . $slug,
            'metaDescription' => mb_substr($desc, 0, 160),
            'ogTitle' => $title . ' — MEMA Holdings',
            'ogDescription' => mb_substr($desc, 0, 200),
            'ogImage' => is_array($service) && !empty($service['image']) ? (string)$service['image'] : '/assets/img/mema-logo.png',
            'ogType' => 'website',
            'service' => $service, 'features' => $features, 'related' => $related,
        ]);
    }
}

class VerticalController extends BaseController {
    public function mkulima(array $p = []): array { return $this->view('m-kulima', ['title' => 'M-Kulima']); }
    public function m2mIndex(array $p = []): array { return $this->view('m2m/index', ['title' => 'M2M & Internet']); }
    public function m2mShow(array $p = []): array { return $this->view('m2m/show', ['title' => 'M2M', 'slug' => $p['slug'] ?? '']); }
    public function lipaIndex(array $p = []): array { return $this->view('lipa/index', ['title' => 'Lipa']); }
    public function lipaShow(array $p = []): array { return $this->view('lipa/show', ['title' => 'Lipa', 'slug' => $p['slug'] ?? '']); }
    public function lipaRegister(array $p = []): array {
        return $this->view('lipa/register', ['title' => 'Become Lipa Merchant', 'sent' => ($_GET['sent'] ?? '') === '1']);
    }
    public function lipaRegisterStore(array $p = []): void {
        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && !mema_csrf_check($_POST['_csrf'] ?? null)) {
            mema_view('errors/500', ['title' => 'Invalid session'], 419);
            exit;
        }
        $in = $_POST;
        $company = trim((string) ($in['company'] ?? ''));
        $name = trim((string) ($in['name'] ?? ''));
        $phone = trim((string) ($in['phone'] ?? ''));
        $bizType = trim((string) ($in['business_type'] ?? ''));
        $location = trim((string) ($in['location'] ?? ''));
        $expectedTx = trim((string) ($in['expected_tx'] ?? ''));
        $prefContact = trim((string) ($in['preferred_contact'] ?? ''));
        $errors = [];
        $old = [
            'company' => mb_substr($company, 0, 191),
            'name' => mb_substr($name, 0, 150),
            'phone' => mb_substr($phone, 0, 30),
            'business_type' => mb_substr($bizType, 0, 100),
            'location' => mb_substr($location, 0, 255),
            'expected_tx' => mb_substr($expectedTx, 0, 100),
            'preferred_contact' => mb_substr($prefContact, 0, 50),
        ];
        if ($company === '') { $errors['Business Name'] = 'Business name is required.'; }
        if ($name === '') { $errors['Owner Name'] = 'Owner name is required.'; }
        if ($phone === '') {
            $errors['Phone'] = 'Phone is required (07… or 255…).';
        } elseif (!preg_match('/^(?:\+?255|0)?[67]\d{8}$/', preg_replace('/[\s\-]/', '', $phone))) {
            $errors['Phone'] = 'Enter a valid Tanzanian mobile number.';
        }
        $allowedBiz = ['Retail Shop', 'Salon / Barbershop', 'Restaurant / Café', 'Pharmacy', 'Services', 'Other'];
        if ($bizType === '' || !in_array($bizType, $allowedBiz, true)) { $errors['Business Type'] = 'Choose a business type.'; }
        if ($location === '') { $errors['Location'] = 'Location is required.'; }
        $allowedTx = ['Under 50 per day', '50 – 200 per day', '200+ per day'];
        if ($expectedTx === '' || !in_array($expectedTx, $allowedTx, true)) { $errors['Expected Transactions'] = 'Choose expected transactions.'; }
        $allowedPref = ['Phone call', 'WhatsApp'];
        if ($prefContact === '' || !in_array($prefContact, $allowedPref, true)) { $errors['Preferred Contact'] = 'Choose a preferred contact.'; }
        if ($errors !== []) {
            mema_view('lipa/register', ['title' => 'Become Lipa Merchant', 'errors' => $errors, 'old' => $old, 'active' => '/lipa/register'], 422);
            exit;
        }
        // Persist as website lead (source WEBSITE). Never silently drop.
        try {
            $serviceId = null;
            if (class_exists(\Mema\Models\Service::class)) {
                $svc = new \Mema\Models\Service($this->db);
                $svcRow = $svc->findBySlug('lipa-onboarding');
                if (is_array($svcRow) && isset($svcRow['id'])) { $serviceId = (int) $svcRow['id']; }
            }
            $message = 'Lipa merchant request — Business Type: ' . $bizType
                . '; Expected Tx: ' . $expectedTx
                . '; Preferred Contact: ' . $prefContact;
            if (class_exists(\Mema\Models\Lead::class)) {
                $lead = new \Mema\Models\Lead($this->db);
                $lead->capture([
                    'name' => $name,
                    'phone' => $phone,
                    'company' => $company,
                    'location' => $location,
                    'package' => 'Lipa Till — ' . $bizType,
                    'message' => mb_substr($message, 0, 2000),
                    'source' => 'WEBSITE',
                    'service_id' => $serviceId,
                ]);
            } elseif ($this->db instanceof PDO) {
                $st = $this->db->prepare(
                    'INSERT INTO leads (name, phone, company, location, `package`, message, source, status, service_id)
                     VALUES (:name, :phone, :company, :location, :package, :message, :source, :status, :service_id)'
                );
                $st->execute([
                    'name' => $name, 'phone' => $phone, 'company' => $company,
                    'location' => $location, 'package' => 'Lipa Till — ' . $bizType,
                    'message' => mb_substr($message, 0, 2000), 'source' => 'WEBSITE',
                    'status' => 'New', 'service_id' => $serviceId,
                ]);
            } else {
                throw new RuntimeException('Database unavailable; lead not saved.');
            }
        } catch (Throwable $e) {
            error_log('[MEMA][LipaRegister] lead capture failed: ' . $e->getMessage());
            mema_view('lipa/register', [
                'title' => 'Become Lipa Merchant',
                'errors' => ['Form' => 'We could not save your request just now. Please contact us and we will register you manually.'],
                'old' => $old, 'active' => '/lipa/register',
            ], 500);
            exit;
        }
        mema_redirect(mema_url('/lipa/register?sent=1'), 303);
    }
}

class BlogController extends BaseController {
    public function index(array $p = []): array {
        require_once MEMA_ROOT . '/models/Models.php';
        $db = $this->db;
        $q = trim((string)($_GET['q'] ?? ''));
        $cat = trim((string)($_GET['cat'] ?? ''));
        // T13: shared clamped pagination (out-of-range pages show last page).
        $bm = $db ? new BlogPost($db) : null;
        $total = $bm ? $bm->count($cat !== '' ? $cat : null, $q) : 0;
        $pg = mema_paginate($total, (int)($_GET['page'] ?? 1), 9);
        $page = $pg['page'];
        $perPage = $pg['perPage'];
        $offset = $pg['offset'];
        $posts = $bm ? $bm->list($perPage, $offset, $cat !== '' ? $cat : null, $q) : [];
        $pages = $pg['pages'];
        $categories = $bm ? $bm->categories() : [];
        $featured = $bm ? $bm->featured(1) : [];
        return $this->view('blog/index', [
            'title' => 'Resources', 'active' => '/blog', 'canonical' => '/blog',
            'metaDescription' => 'MEMA Resources — guides for FWA, VodaFibre, SME, M2M, Lipa Till and M-Kulima across Tanzania.',
            'q' => $q, 'cat' => $cat, 'page' => $page, 'pages' => $pages, 'total' => $total,
            'posts' => $posts, 'categories' => $categories, 'featured' => $featured,
        ]);
    }
    public function show(array $p = []): array {
        require_once MEMA_ROOT . '/models/Models.php';
        $slug = trim((string)($p['slug'] ?? ''));
        $db = $this->db;
        $bm = $db ? new BlogPost($db) : null;
        $post = $bm ? $bm->findBySlug($slug) : null;
        $related = ($bm && is_array($post)) ? $bm->related($post, 3) : [];
        $title = is_array($post) ? (string)($post['title'] ?? $slug) : ($slug !== '' ? ucwords(str_replace(['-', '_'], ' ', $slug)) : 'Article');
        $desc = is_array($post) ? (string)(($post['excerpt'] ?? '') !== '' ? $post['excerpt'] : mb_substr(strip_tags((string)($post['body'] ?? '')), 0, 160)) : 'MEMA Resources article.';
        return $this->view('blog/show', [
            'title' => $title, 'slug' => $slug,
            'active' => '/blog', 'canonical' => '/blog/' . $slug,
            'metaDescription' => mb_substr($desc, 0, 160),
            'ogTitle' => $title . ' — MEMA Holdings',
            'ogDescription' => mb_substr($desc, 0, 200),
            'ogImage' => is_array($post) && !empty($post['image']) ? (string)$post['image'] : '/assets/img/mema-logo.png',
            'ogType' => 'article',
            'post' => $post, 'related' => $related,
        ]);
    }
}

class SearchController extends BaseController {
    public function index(array $p = []): array {
        require_once MEMA_ROOT . '/models/Models.php';
        $q = trim((string)($_GET['q'] ?? ''));
        $db = $this->db;
        $products = $db && $q !== '' ? (new Product($db))->search($q, 8) : [];
        $services = $db && $q !== '' ? (new Service($db))->search($q, 8) : [];
        $posts = [];
        $faqs = [];
        if ($db && $q !== '') {
            try {
                $bm = new BlogPost($db);
                $posts = $bm->list(8, 0, null, $q);
            } catch (Throwable $e) { $posts = []; }
            try { $faqs = (new Faq($db))->search($q, 8); } catch (Throwable $e) { $faqs = []; }
        }
        return $this->view('search', [
            'title' => $q !== '' ? ('Search: ' . $q) : 'Search',
            'active' => '/search', 'canonical' => '/search',
            'metaDescription' => 'Search MEMA Holdings — products, services, resources and FAQs.',
            'robots' => 'noindex, follow',
            'q' => $q, 'products' => $products, 'services' => $services,
            'posts' => $posts, 'faqs' => $faqs,
        ]);
    }
}

class ContactController extends BaseController {
    public function show(array $p = []): array {
        return $this->view('contact', [
            'title' => 'Contact', 'active' => '/contact', 'canonical' => '/contact',
            'sent' => ($_GET['sent'] ?? '') === '1',
            'errors' => [], 'old' => [],
        ]);
    }
    public function store(array $p = []): void {
        require_once MEMA_ROOT . '/models/Models.php';
        if (!mema_csrf_check($_POST['_csrf'] ?? null)) {
            mema_view('errors/500', ['title' => 'Invalid session'], 419);
            exit;
        }
        $name = trim((string)($_POST['name'] ?? ''));
        $email = trim((string)($_POST['email'] ?? ''));
        $subject = trim((string)($_POST['subject'] ?? ''));
        $message = trim((string)($_POST['message'] ?? ''));
        $phone = trim((string)($_POST['phone'] ?? ''));
        $errors = [];
        if ($name === '' || mb_strlen($name) < 2) { $errors['name'] = 'Please enter your name.'; }
        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) { $errors['email'] = 'Please enter a valid email.'; }
        if ($subject !== '' && mb_strlen($subject) > 191) { $errors['subject'] = 'Subject is too long.'; }
        if ($message === '' || mb_strlen($message) < 5) { $errors['message'] = 'Please enter your message.'; }
        // Validate phone format when provided (callback triage needs a dialable number).
        if ($phone !== '' && !preg_match('/^(?:\+?255|0)?[67]\d{8}$/', preg_replace('/[\s\-]/', '', $phone))) { $errors['phone'] = 'Enter a valid Tanzanian mobile number.'; }
        if ($errors !== []) {
            mema_view('contact', [
                'title' => 'Contact', 'active' => '/contact', 'canonical' => '/contact',
                'sent' => false, 'errors' => $errors,
                'old' => ['name' => $name, 'email' => $email, 'subject' => $subject, 'message' => $message, 'phone' => $phone],
            ]);
            exit;
        }
        // Persist to contact_messages + mirror to leads queue (never silent success).
        try {
            if (!$this->db) { throw new RuntimeException('Database unavailable; message not saved.'); }
            (new ContactMessage($this->db))->create([
                'name' => $name, 'phone' => $phone !== '' ? $phone : null,
                'email' => $email, 'subject' => $subject !== '' ? $subject : null, 'message' => $message,
            ]);
            // Mirror to leads for callback triage (Lead requires phone; skip when absent).
            if ($phone !== '') {
                try {
                    (new Lead($this->db))->capture([
                        'name' => $name, 'phone' => $phone, 'email' => $email !== '' ? $email : null,
                        'package' => $subject !== '' ? mb_substr($subject, 0, 191) : 'Contact form',
                        'message' => $message, 'source' => 'WEBSITE', 'service_id' => null,
                    ]);
                } catch (Throwable $mirrorErr) {
                    error_log('[MEMA][Contact] leads mirror failed: ' . $mirrorErr->getMessage());
                }
            }
        } catch (Throwable $e) {
            error_log('[MEMA][Contact] save failed: ' . $e->getMessage());
            $cfg = $this->config + ($GLOBALS['memaConfig'] ?? []);
            $tel = (string)($cfg['CONTACT_PHONE'] ?? '+255655210316');
            $wa = preg_replace('/\D+/', '', (string)($cfg['SHOP_WHATSAPP'] ?? '255763444442')) ?: '255763444442';
            $mail = (string)($cfg['CONTACT_EMAIL'] ?? 'info@mema.co.tz');
            mema_view('contact', [
                'title' => 'Contact', 'active' => '/contact', 'canonical' => '/contact',
                'sent' => false,
                'errors' => ['Form' => 'We could not save your message just now. Please call ' . $tel
                    . ', WhatsApp ' . $wa . ' or email ' . $mail . ' and we will help manually.'],
                'old' => ['name' => $name, 'email' => $email, 'subject' => $subject, 'message' => $message, 'phone' => $phone],
            ], 500);
            exit;
        }
        // PRG thank-you.
        mema_redirect(mema_url('/contact?sent=1'), 303);
    }
}

class AdminController extends BaseController {
    public function dashboard(array $p = []): void { require MEMA_ROOT . '/admin/index.php'; exit; }
    public function route(array $p = []): void {
        $_GET['mema_admin_path'] = $p['path'] ?? '';
        require MEMA_ROOT . '/admin/index.php'; exit;
    }
}
