<?php /** MEMA models — PDO + prepared statements (T2 canonical + T5 reads). */
declare(strict_types=1);

class BaseModel {
    protected ?PDO $db;
    public function __construct(?PDO $db) { $this->db = $db; }
    protected function query(string $sql, array $params = []): array {
        if (!$this->db) return [];
        $st = $this->db->prepare($sql);
        $st->execute($params);
        return $st->fetchAll();
    }
    protected function queryOne(string $sql, array $params = []): ?array {
        $rows = $this->query($sql, $params);
        return $rows[0] ?? null;
    }
    protected function exec(string $sql, array $params = []): bool {
        if (!$this->db) return false;
        $st = $this->db->prepare($sql);
        return $st->execute($params);
    }
}

/** Settings key/value store. */
class Setting extends BaseModel {
    /** @return array<string,string> */
    public function all(): array {
        $rows = $this->query('SELECT `key_name`, `value` FROM `settings`');
        $out = [];
        foreach ($rows as $r) { $out[(string)($r['key_name'] ?? '')] = (string)($r['value'] ?? ''); }
        return $out;
    }
    public function get(string $key, string $default = ''): string {
        $row = $this->queryOne('SELECT `value` FROM `settings` WHERE `key_name` = :k LIMIT 1', ['k' => $key]);
        if (!$row) return $default;
        $v = $row['value'] ?? null;
        return $v === null ? $default : (string) $v;
    }
}

/** Homepage hero slides (admin-managed). */
class HeroSlide extends BaseModel {
    /** @return array<int,array> */
    public function active(): array {
        return $this->query(
            'SELECT * FROM `hero_slides` WHERE `is_active` = 1 ORDER BY `sort_order` ASC, `id` ASC'
        );
    }
}

/** Homepage sections (why_mema, promo_banner, ...). */
class HomepageSection extends BaseModel {
    public function findByKey(string $key): ?array {
        return $this->queryOne(
            'SELECT * FROM `homepage_sections` WHERE `section_key` = :k AND `is_active` = 1 LIMIT 1',
            ['k' => $key]
        );
    }
    /** Decode JSON content column safely. @return array<int,mixed> */
    public static function decodeContent(?string $json): array {
        if ($json === null || $json === '') return [];
        $d = json_decode($json, true);
        return is_array($d) ? array_values($d) : [];
    }
}

class Category extends BaseModel {
    /** @return array<int,array> */
    public function active(): array {
        return $this->query(
            "SELECT * FROM `categories` WHERE `is_active` = 1 ORDER BY `sort_order` ASC, `id` ASC"
        );
    }
    public function findBySlug(string $slug): ?array {
        return $this->queryOne('SELECT * FROM `categories` WHERE `slug` = :s LIMIT 1', ['s' => $slug]);
    }
}

class Product extends BaseModel {
    public function findBySlug(string $slug): ?array {
        $rows = $this->query('SELECT * FROM products WHERE slug = :s LIMIT 1', ['s' => $slug]);
        return $rows[0] ?? null; // null → controller renders T1 placeholder view
    }
    /** @return array<int,array> */
    public function featured(int $limit = 8): array {
        $limit = max(1, min(24, $limit));
        return $this->query(
            "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
            . " FROM `products` p LEFT JOIN `categories` c ON c.`id` = p.`category_id`"
            . " WHERE p.`status` = 'active' AND p.`featured` = 1"
            . " ORDER BY p.`sort_order` ASC, p.`id` ASC LIMIT {$limit}"
        );
    }
    /** @return array<int,array> */
    public function allActive(int $limit = 60): array {
        $limit = max(1, min(200, $limit));
        return $this->query(
            "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
            . " FROM `products` p LEFT JOIN `categories` c ON c.`id` = p.`category_id`"
            . " WHERE p.`status` = 'active'"
            . " ORDER BY p.`sort_order` ASC, p.`id` ASC LIMIT {$limit}"
        );
    }
    /** @return array<int,array> */
    public function byCategorySlug(string $slug, int $limit = 12): array {
        $limit = max(1, min(60, $limit));
        return $this->query(
            "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
            . " FROM `products` p INNER JOIN `categories` c ON c.`id` = p.`category_id`"
            . " WHERE p.`status` = 'active' AND c.`slug` = :s"
            . " ORDER BY p.`sort_order` ASC, p.`id` ASC LIMIT {$limit}",
            ['s' => $slug]
        );
    }
    /** @return array<int,array> VodaFibre tiers (category fibre, active). */
    public function fibreTiers(): array {
        return $this->query(
            "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
            . " FROM `products` p INNER JOIN `categories` c ON c.`id` = p.`category_id`"
            . " WHERE p.`status` = 'active' AND c.`slug` = 'fibre'"
            . " ORDER BY p.`price` IS NULL, p.`price` ASC, p.`sort_order` ASC"
        );
    }
    /** Gallery rows for one product (product_images table). */
    public function images(int $productId): array {
        if (!$this->db) return [];
        try {
            $st = $this->db->prepare(
                'SELECT `image_path`, `alt` FROM `product_images` WHERE `product_id` = :id ORDER BY `sort_order` ASC, `id` ASC'
            );
            $st->execute(['id' => $productId]);
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) { return []; }
    }
    /** Related active products in same category (excludes self). */
    public function related(?array $row, int $limit = 4): array {
        if (!$this->db || !$row) return [];
        $limit = max(1, min(8, $limit));
        try {
            $catId = $row['category_id'] ?? null;
            if ($catId) {
                $st = $this->db->prepare(
                    "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
                    . " FROM `products` p LEFT JOIN `categories` c ON c.`id` = p.`category_id`"
                    . " WHERE p.`status` = 'active' AND p.`category_id` = :c AND p.`id` <> :id"
                    . " ORDER BY p.`featured` DESC, p.`sort_order` ASC LIMIT {$limit}"
                );
                $st->execute(['c' => $catId, 'id' => $row['id'] ?? 0]);
            } else {
                $st = $this->db->prepare(
                    "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
                    . " FROM `products` p LEFT JOIN `categories` c ON c.`id` = p.`category_id`"
                    . " WHERE p.`status` = 'active' AND p.`id` <> :id"
                    . " ORDER BY p.`featured` DESC, p.`sort_order` ASC LIMIT {$limit}"
                );
                $st->execute(['id' => $row['id'] ?? 0]);
            }
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) { return []; }
    }
    /** LIKE search across name/short_desc (active only). */
    public function search(string $q, int $limit = 12): array {
        if (!$this->db || trim($q) === '') return [];
        $limit = max(1, min(50, $limit));
        try {
            $st = $this->db->prepare(
                "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
                . " FROM `products` p LEFT JOIN `categories` c ON c.`id` = p.`category_id`"
                . " WHERE p.`status` = 'active' AND (p.`name` LIKE :q OR p.`short_desc` LIKE :q OR p.`description` LIKE :q)"
                . " ORDER BY p.`featured` DESC, p.`sort_order` ASC LIMIT {$limit}"
            );
            $st->execute(['q' => '%' . $q . '%']);
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) { return []; }
    }
}

class Service extends BaseModel {
    public function findBySlug(string $slug): ?array {
        $rows = $this->query('SELECT * FROM services WHERE slug = :s LIMIT 1', ['s' => $slug]);
        return $rows[0] ?? null;
    }
    /** @return array<int,array> */
    public function featured(int $limit = 8): array {
        $limit = max(1, min(24, $limit));
        return $this->query(
            "SELECT * FROM `services` WHERE `status` = 'active' AND `featured` = 1"
            . " ORDER BY `sort_order` ASC, `id` ASC LIMIT {$limit}"
        );
    }
    /** @return array<int,array> */
    public function allActive(int $limit = 40): array {
        $limit = max(1, min(100, $limit));
        return $this->query(
            "SELECT * FROM `services` WHERE `status` = 'active'"
            . " ORDER BY `sort_order` ASC, `id` ASC LIMIT {$limit}"
        );
    }
    /** Feature bullets for one service. */
    public function features(int $serviceId): array {
        if (!$this->db) return [];
        try {
            $st = $this->db->prepare(
                'SELECT `title`, `description`, `icon` FROM `service_features` WHERE `service_id` = :id ORDER BY `sort_order` ASC, `id` ASC'
            );
            $st->execute(['id' => $serviceId]);
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) { return []; }
    }
    /** Related services (excludes self, active first). */
    public function related(?array $row, int $limit = 3): array {
        if (!$this->db || !$row) return [];
        $limit = max(1, min(8, $limit));
        try {
            $st = $this->db->prepare(
                "SELECT * FROM `services` WHERE `status` = 'active' AND `id` <> :id"
                . " ORDER BY `featured` DESC, `sort_order` ASC LIMIT {$limit}"
            );
            $st->execute(['id' => $row['id'] ?? 0]);
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) { return []; }
    }
    /** LIKE search across name/short_desc (active only). */
    public function search(string $q, int $limit = 12): array {
        if (!$this->db || trim($q) === '') return [];
        $limit = max(1, min(50, $limit));
        try {
            $st = $this->db->prepare(
                "SELECT * FROM `services` WHERE `status` = 'active'"
                . " AND (`name` LIKE :q OR `short_desc` LIKE :q OR `description` LIKE :q)"
                . " ORDER BY `featured` DESC, `sort_order` ASC LIMIT {$limit}"
            );
            $st->execute(['q' => '%' . $q . '%']);
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) { return []; }
    }
}

class Post extends BaseModel {
    public function findBySlug(string $slug): ?array {
        $rows = $this->query('SELECT * FROM posts WHERE slug = :s LIMIT 1', ['s' => $slug]);
        return $rows[0] ?? null;
    }
}

/** Blog posts (published). */
class BlogPost extends BaseModel {
    /** @return array<int,array> */
    public function latest(int $limit = 3): array {
        $limit = max(1, min(12, $limit));
        return $this->query(
            "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
            . " FROM `blog_posts` p LEFT JOIN `blog_categories` c ON c.`id` = p.`category_id`"
            . " WHERE p.`status` = 'published'"
            . " ORDER BY p.`published_at` IS NULL, p.`published_at` DESC, p.`id` DESC LIMIT {$limit}"
        );
    }
    public function findBySlug(string $slug): ?array {
        return $this->queryOne(
            "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
            . " FROM `blog_posts` p LEFT JOIN `blog_categories` c ON c.`id` = p.`category_id`"
            . " WHERE p.`slug` = :s AND p.`status` = 'published' LIMIT 1",
            ['s' => $slug]
        );
    }
    /** Paginated list with optional category slug + search. */
    public function list(int $limit = 9, int $offset = 0, ?string $category = null, string $q = ''): array {
        if (!$this->db) return [];
        $limit = max(1, min(50, $limit));
        $offset = max(0, $offset);
        try {
            $where = ["p.`status` = 'published'"];
            $params = [];
            if ($category !== null && $category !== '') { $where[] = 'c.`slug` = :cat'; $params['cat'] = $category; }
            if (trim($q) !== '') { $where[] = '(p.`title` LIKE :q OR p.`excerpt` LIKE :q OR p.`body` LIKE :q)'; $params['q'] = '%' . trim($q) . '%'; }
            $st = $this->db->prepare(
                "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
                . " FROM `blog_posts` p LEFT JOIN `blog_categories` c ON c.`id` = p.`category_id`"
                . " WHERE " . implode(' AND ', $where)
                . " ORDER BY p.`featured` DESC, p.`published_at` IS NULL, p.`published_at` DESC, p.`id` DESC"
                . " LIMIT {$limit} OFFSET {$offset}"
            );
            $st->execute($params);
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) { return []; }
    }
    public function count(?string $category = null, string $q = ''): int {
        if (!$this->db) return 0;
        try {
            $where = ["p.`status` = 'published'"];
            $params = [];
            if ($category !== null && $category !== '') { $where[] = 'c.`slug` = :cat'; $params['cat'] = $category; }
            if (trim($q) !== '') { $where[] = '(p.`title` LIKE :q OR p.`excerpt` LIKE :q OR p.`body` LIKE :q)'; $params['q'] = '%' . trim($q) . '%'; }
            $st = $this->db->prepare(
                "SELECT COUNT(*) AS n FROM `blog_posts` p LEFT JOIN `blog_categories` c ON c.`id` = p.`category_id`"
                . " WHERE " . implode(' AND ', $where)
            );
            $st->execute($params);
            $row = $st->fetch();
            return (int) ($row['n'] ?? 0);
        } catch (Throwable $e) { return 0; }
    }
    /** @return array<int,array> */
    public function featured(int $limit = 1): array {
        $limit = max(1, min(6, $limit));
        return $this->query(
            "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
            . " FROM `blog_posts` p LEFT JOIN `blog_categories` c ON c.`id` = p.`category_id`"
            . " WHERE p.`status` = 'published' AND p.`featured` = 1"
            . " ORDER BY p.`published_at` IS NULL, p.`published_at` DESC LIMIT {$limit}"
        );
    }
    /** @return array<int,array> */
    public function categories(): array {
        return $this->query('SELECT * FROM `blog_categories` ORDER BY `name` ASC');
    }
    /** Related posts in same category (excludes self). */
    public function related(?array $row, int $limit = 3): array {
        if (!$this->db || !$row) return [];
        $limit = max(1, min(8, $limit));
        try {
            $catId = $row['category_id'] ?? null;
            if ($catId) {
                $st = $this->db->prepare(
                    "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
                    . " FROM `blog_posts` p LEFT JOIN `blog_categories` c ON c.`id` = p.`category_id`"
                    . " WHERE p.`status` = 'published' AND p.`category_id` = :c AND p.`id` <> :id"
                    . " ORDER BY p.`published_at` DESC LIMIT {$limit}"
                );
                $st->execute(['c' => $catId, 'id' => $row['id'] ?? 0]);
            } else {
                $st = $this->db->prepare(
                    "SELECT p.*, c.`name` AS `category_name`, c.`slug` AS `category_slug`"
                    . " FROM `blog_posts` p LEFT JOIN `blog_categories` c ON c.`id` = p.`category_id`"
                    . " WHERE p.`status` = 'published' AND p.`id` <> :id"
                    . " ORDER BY p.`published_at` DESC LIMIT {$limit}"
                );
                $st->execute(['id' => $row['id'] ?? 0]);
            }
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) { return []; }
    }
}

/** FAQs grouped by admin category. */
class Faq extends BaseModel {
    /** @return array<int,array> */
    public function active(): array {
        return $this->query(
            "SELECT * FROM `faqs` WHERE `is_active` = 1 ORDER BY FIELD(`category`,'Internet','FWA','VodaFibre','Lipa','M-Kulima','M2M','General'), `sort_order` ASC, `id` ASC"
        );
    }    /** @return array<string,array<int,array>> category => rows */
    public function grouped(): array {
        $order = ['Internet', 'FWA', 'VodaFibre', 'Lipa', 'M-Kulima', 'M2M', 'General'];
        $grouped = [];
        foreach ($order as $c) { $grouped[$c] = []; }
        foreach ($this->active() as $row) {
            $cat = (string)($row['category'] ?? 'General');
            if (!isset($grouped[$cat])) { $grouped[$cat] = []; }
            $grouped[$cat][] = $row;
        }
        return array_filter($grouped, static fn($v) => $v !== []);
    }
    /** LIKE search across question/answer (active only). */
    public function search(string $q, int $limit = 8): array {
        if (!$this->db || trim($q) === '') return [];
        $limit = max(1, min(30, $limit));
        try {
            $st = $this->db->prepare(
                "SELECT * FROM `faqs` WHERE `is_active` = 1"
                . " AND (`question` LIKE :q OR `answer` LIKE :q)"
                . " ORDER BY `sort_order` ASC LIMIT {$limit}"
            );
            $st->execute(['q' => '%' . trim($q) . '%']);
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) { return []; }
    }
}

/** Contact messages (website form). */
class ContactMessage extends BaseModel {
    public function create(array $data): bool {
        return $this->exec(
            'INSERT INTO `contact_messages` (`name`,`phone`,`email`,`subject`,`message`,`status`)'
            . ' VALUES (:name,:phone,:email,:subject,:message,\'New\')',
            [
                'name'    => mb_substr((string)($data['name'] ?? ''), 0, 150),
                'phone'   => ($data['phone'] ?? null) !== null && (string)$data['phone'] !== ''
                    ? mb_substr((string)$data['phone'], 0, 30) : null,
                'email'   => mb_substr((string)($data['email'] ?? ''), 0, 191),
                'subject' => ($data['subject'] ?? null) !== null && (string)$data['subject'] !== ''
                    ? mb_substr((string)$data['subject'], 0, 191) : null,
                'message' => mb_substr((string)($data['message'] ?? ''), 0, 5000),
            ]
        );
    }
}

/** Shared catalogue formatting — single source, no invented prices. */
if (!function_exists('mema_format_tzs')) {
    function mema_format_tzs($price, string $currency = 'TSh'): string {
        if ($price === null || $price === '') return 'Contact us';
        if (!is_numeric($price)) return 'Contact us';
        $n = (float) $price;
        if ($n == 0.0) return 'Free';
        return $currency . ' ' . number_format((int) round($n), 0, '.', ',');
    }
}
if (!function_exists('mema_price_label')) {
    /** Human price line: "Starting at TSh X" or Contact us / Free. */
    function mema_price_label(?array $row, string $currency = 'TSh'): string {
        if (!$row) return 'Contact us';
        $cur = (string)($row['currency'] ?? $currency ?: 'TSh');
        if ($cur === '') $cur = 'TSh';
        $p = $row['price'] ?? null;
        if ($p === null || $p === '') return 'Contact us';
        if ((float) $p == 0.0) return 'Free registration';
        return 'Starting at ' . mema_format_tzs($p, $cur);
    }
}
if (!function_exists('mema_badge_class')) {
    /** Map DB badge enum to CSS modifier. Returns '' for unknown. */
    function mema_badge_class(?string $badge): string {
        $b = strtoupper((string)($badge ?? ''));
        return match ($b) {
            'NEW' => 'badge--new', 'POPULAR' => 'badge--popular',
            'FEATURED' => 'badge--featured', 'BUSINESS' => 'badge--business',
            'PROMOTION' => 'badge--promotion', default => '',
        };
    }
}
if (!function_exists('mema_product_image')) {
    function mema_product_image(?array $row, string $fallback = '/images/vodacom-logo.png'): string {
        $img = trim((string)($row['image'] ?? ''));
        if ($img !== '') return $img;
        return $fallback;
    }
}

/** Website leads (source defaults to WEBSITE, never silently dropped). */
class Lead extends BaseModel {
    public function capture(array $data): int {
        if (!$this->db) { throw new RuntimeException('Database unavailable; lead not saved.'); }
        $name = trim((string)($data['name'] ?? ''));
        $phone = trim((string)($data['phone'] ?? ''));
        if ($name === '' || $phone === '') { throw new InvalidArgumentException('Name and phone are required.'); }
        $st = $this->db->prepare(
            'INSERT INTO `leads` (`name`,`phone`,`email`,`company`,`location`,`package`,`message`,`source`,`status`,`service_id`)'
            . ' VALUES (:name,:phone,:email,:company,:location,:package,:message,:source,\'New\',:service_id)'
        );
        $st->execute([
            'name' => mb_substr($name, 0, 150),
            'phone' => mb_substr($phone, 0, 30),
            'email' => ($data['email'] ?? '') !== '' ? mb_substr(trim((string)$data['email']), 0, 191) : null,
            'company' => ($data['company'] ?? '') !== '' ? mb_substr(trim((string)$data['company']), 0, 191) : null,
            'location' => ($data['location'] ?? '') !== '' ? mb_substr(trim((string)$data['location']), 0, 255) : null,
            'package' => ($data['package'] ?? '') !== '' ? mb_substr(trim((string)$data['package']), 0, 191) : null,
            'message' => ($data['message'] ?? '') !== '' ? mb_substr(trim((string)$data['message']), 0, 5000) : null,
            'source' => ($data['source'] ?? '') !== '' ? mb_substr(trim((string)$data['source']), 0, 50) : 'WEBSITE',
            'service_id' => isset($data['service_id']) && $data['service_id'] !== null ? (int)$data['service_id'] : null,
        ]);
        return (int)$this->db->lastInsertId();
    }
}

/** Service requests (request-service form; mirrored to leads). */
class ServiceRequest extends BaseModel {
    public function create(array $data): int {
        if (!$this->db) { throw new RuntimeException('Database unavailable; request not saved.'); }
        $st = $this->db->prepare(
            'INSERT INTO `service_requests` (`name`,`phone`,`email`,`service_id`,`location`,`message`,`status`)'
            . ' VALUES (:name,:phone,:email,:service_id,:location,:message,\'New\')'
        );
        $st->execute([
            'name' => mb_substr(trim((string)($data['name'] ?? '')), 0, 150),
            'phone' => mb_substr(trim((string)($data['phone'] ?? '')), 0, 30),
            'email' => ($data['email'] ?? '') !== '' ? mb_substr(trim((string)$data['email']), 0, 191) : null,
            'service_id' => isset($data['service_id']) && $data['service_id'] !== null ? (int)$data['service_id'] : null,
            'location' => ($data['location'] ?? '') !== '' ? mb_substr(trim((string)$data['location']), 0, 255) : null,
            'message' => ($data['message'] ?? '') !== '' ? mb_substr(trim((string)$data['message']), 0, 5000) : null,
        ]);
        return (int)$this->db->lastInsertId();
    }
}
