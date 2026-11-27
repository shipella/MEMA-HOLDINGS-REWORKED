<?php
/**
 * MEMA Holdings — AdminCMS (T10).
 * Vanilla PHP, no framework. Central CRUD service for /admin/*.
 * PDO + prepared statements only; whitelisted tables/columns, int-cast
 * LIMIT/OFFSET, slugify, 5MB upload w/ magic-bytes + finfo (never trust
 * $_FILES['type']). All templates stay DB-driven (no hard-code).
 *
 * SPLIT PLAN (1258 lines — no major refactor now, minimal note only):
 *  - Mema\CMS\CrudService   — generic whitelisted CRUD + pagination
 *  - Mema\CMS\UploadService — 5MB finfo/magic-bytes upload handling
 *  - Mema\CMS\AdminCMS      — thin facade delegating to the above
 * Split when touching upload/CRUD logic next; keep public method names stable.
 */

declare(strict_types=1);

namespace Mema\CMS;

use PDO;
use Throwable;
use Mema\Validation\Validator;

class AdminCMS
{
    private ?PDO $db;

    public const PRODUCT_BADGES = ['NEW', 'POPULAR', 'FEATURED', 'BUSINESS', 'PROMOTION'];
    public const PRODUCT_STATUS = ['active', 'inactive', 'draft'];
    public const SERVICE_STATUS = ['active', 'inactive', 'draft'];
    public const LEAD_STATUS = ['New', 'Contacted', 'In Progress', 'Qualified', 'Closed Won', 'Closed Lost'];
    public const REQ_STATUS = ['New', 'Contacted', 'Scheduled', 'Done', 'Closed'];
    public const MSG_STATUS = ['New', 'Read', 'Replied', 'Closed'];
    public const POST_STATUS = ['draft', 'published'];
    public const FAQ_CATS = ['Internet', 'FWA', 'VodaFibre', 'Lipa', 'M-Kulima', 'M2M', 'General'];

    public const MAX_UPLOAD_BYTES = 5242880; // 5MB

    /** @var array<string,string> ext => mime */
    public const ALLOWED_UPLOADS = [
        'pdf'  => 'application/pdf',
        'jpg'  => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'png'  => 'image/png',
        'webp' => 'image/webp',
    ];

    public function __construct(?PDO $db)
    {
        $this->db = $db;
    }

    public function db(): ?PDO
    {
        return $this->db;
    }

    // ── Dashboard ────────────────────────────────────────────────

    /** Counts for dashboard cards. Zeroes when DB down. */
    public function dashboard(): array
    {
        $out = [
            'products' => 0, 'services' => 0, 'categories' => 0,
            'leads_new' => 0, 'leads_total' => 0,
            'requests_new' => 0, 'messages_new' => 0,
            'posts' => 0, 'slides' => 0, 'faqs' => 0, 'media' => 0,
        ];
        if (!$this->db instanceof PDO) {
            return $out;
        }
        $count = function (string $sql, array $p = []): int {
            try {
                $st = $this->db->prepare($sql);
                $st->execute($p);
                return (int) $st->fetchColumn();
            } catch (Throwable $e) {
                error_log('[MEMA][AdminCMS] count failed: ' . Validator::logErrorInfo($e));
                return 0;
            }
        };
        $out['products']   = $count('SELECT COUNT(*) FROM `products`');
        $out['services']   = $count('SELECT COUNT(*) FROM `services`');
        $out['categories'] = $count('SELECT COUNT(*) FROM `categories`');
        $out['leads_new']  = $count("SELECT COUNT(*) FROM `leads` WHERE `status` = 'New'");
        $out['leads_total'] = $count('SELECT COUNT(*) FROM `leads`');
        $out['requests_new'] = $count("SELECT COUNT(*) FROM `service_requests` WHERE `status` = 'New'");
        $out['messages_new'] = $count("SELECT COUNT(*) FROM `contact_messages` WHERE `status` = 'New'");
        $out['posts']      = $count('SELECT COUNT(*) FROM `blog_posts`');
        $out['slides']     = $count('SELECT COUNT(*) FROM `hero_slides`');
        $out['faqs']       = $count('SELECT COUNT(*) FROM `faqs`');
        $out['media']      = $count('SELECT COUNT(*) FROM `media`');
        return $out;
    }

    /** Latest leads/requests/messages for dashboard feed. */
    public function recentActivity(int $limit = 8): array
    {
        $limit = max(1, min($limit, 20));
        if (!$this->db instanceof PDO) {
            return ['leads' => [], 'requests' => [], 'messages' => []];
        }
        $q = function (string $sql) use ($limit): array {
            try {
                $st = $this->db->prepare($sql . ' LIMIT ' . $limit);
                $st->execute();
                return $st->fetchAll() ?: [];
            } catch (Throwable $e) {
                return [];
            }
        };
        return [
            'leads'    => $q('SELECT `id`,`name`,`phone`,`package`,`status`,`created_at` FROM `leads` ORDER BY `id` DESC'),
            'requests' => $q('SELECT `id`,`name`,`phone`,`status`,`created_at` FROM `service_requests` ORDER BY `id` DESC'),
            'messages' => $q('SELECT `id`,`name`,`email`,`subject`,`status`,`created_at` FROM `contact_messages` ORDER BY `id` DESC'),
        ];
    }

    // ── Generic list helper ──────────────────────────────────────

    /**
     * @return array{rows:array<int,array<string,mixed>>,total:int,page:int,per:int,pages:int}
     */
    private function paginate(string $table, string $order, int $page, int $per, string $where = '', array $params = []): array
    {
        $page = max(1, $page);
        $per = max(1, min($per, 100));
        $allowed = ['products', 'services', 'categories', 'hero_slides', 'homepage_sections',
            'leads', 'service_requests', 'contact_messages', 'blog_posts', 'blog_categories',
            'faqs', 'media', 'settings', 'product_images', 'service_features', 'orders'];
        if (!in_array($table, $allowed, true)) {
            return ['rows' => [], 'total' => 0, 'page' => $page, 'per' => $per, 'pages' => 0];
        }
        if (!$this->db instanceof PDO) {
            return ['rows' => [], 'total' => 0, 'page' => $page, 'per' => $per, 'pages' => 0];
        }
        // $order is built by callers from whitelisted fragments only.
        try {
            $cst = $this->db->prepare("SELECT COUNT(*) FROM `{$table}`" . ($where !== '' ? ' WHERE ' . $where : ''));
            $cst->execute($params);
            $total = (int) $cst->fetchColumn();
        } catch (Throwable $e) {
            return ['rows' => [], 'total' => 0, 'page' => $page, 'per' => $per, 'pages' => 0];
        }
        $pages = (int) max(1, ceil($total / $per));
        $page = min($page, $pages);
        $off = ($page - 1) * $per;
        try {
            $st = $this->db->prepare(
                "SELECT * FROM `{$table}`" . ($where !== '' ? ' WHERE ' . $where : '')
                . ' ORDER BY ' . $order . ' LIMIT ' . $per . ' OFFSET ' . $off
            );
            $st->execute($params);
            $rows = $st->fetchAll() ?: [];
        } catch (Throwable $e) {
            error_log('[MEMA][AdminCMS] paginate ' . $table . ': ' . Validator::logErrorInfo($e));
            $rows = [];
        }
        return ['rows' => $rows, 'total' => $total, 'page' => $page, 'per' => $per, 'pages' => $pages];
    }

    // ── Products ─────────────────────────────────────────────────

    public function listProducts(int $page = 1, int $per = 20, string $search = ''): array
    {
        if (!$this->db instanceof PDO) {
            return ['rows' => [], 'total' => 0, 'page' => 1, 'per' => $per, 'pages' => 0];
        }
        $search = trim($search);
        if ($search === '') {
            $r = $this->paginate('products', '`sort_order` ASC, `id` DESC', $page, $per);
        } else {
            $r = $this->paginate('products', '`sort_order` ASC, `id` DESC', $page, $per,
                '(`name` LIKE :q OR `slug` LIKE :q)', ['q' => '%' . $search . '%']);
        }
        // Attach category names (DB-driven, no hard-code).
        try {
            $ids = array_values(array_unique(array_filter(array_map(
                static fn($x) => (int) ($x['category_id'] ?? 0), $r['rows']))));
            $map = [];
            if ($ids !== []) {
                $in = implode(',', array_map('intval', $ids));
                $st = $this->db->query('SELECT `id`,`name` FROM `categories` WHERE `id` IN (' . $in . ')');
                foreach (($st ? $st->fetchAll() : []) as $c) {
                    $map[(int) $c['id']] = (string) $c['name'];
                }
            }
            foreach ($r['rows'] as &$row) {
                $cid = (int) ($row['category_id'] ?? 0);
                $row['category_name'] = $map[$cid] ?? '—';
            }
            unset($row);
        } catch (Throwable $ignored) {
        }
        return $r;
    }

    public function getProduct(int $id): ?array
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return null;
        }
        $st = $this->db->prepare('SELECT * FROM `products` WHERE `id` = :id LIMIT 1');
        $st->execute(['id' => $id]);
        $row = $st->fetch();
        if (!is_array($row)) {
            return null;
        }
        $row['images'] = $this->productImages($id);
        return $row;
    }

    /** @return array<int,array<string,mixed>> */
    public function productImages(int $productId): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        $st = $this->db->prepare('SELECT * FROM `product_images` WHERE `product_id` = :id ORDER BY `sort_order` ASC, `id` ASC');
        $st->execute(['id' => $productId]);
        return $st->fetchAll() ?: [];
    }

    /**
     * Validate product input. Returns [errors, clean].
     * @param array<string,mixed> $in
     * @return array{0:array<string,string>,1:array<string,mixed>}
     */
    public function validateProduct(array $in): array
    {
        $errors = [];
        $name = Validator::cap((string) ($in['name'] ?? ''), 191);
        $slug = self::slugify((string) ($in['slug'] ?? $name), 191);
        $short = Validator::cap((string) ($in['short_desc'] ?? ''), 255);
        $desc = mb_substr(trim((string) ($in['description'] ?? '')), 0, 20000);
        $badge = strtoupper(trim((string) ($in['badge'] ?? '')));
        $status = strtolower(trim((string) ($in['status'] ?? 'active')));
        if ($name === '' || mb_strlen($name) < 2) {
            $errors['name'] = 'Name is required (min 2 chars).';
        }
        if ($slug === '') {
            $errors['slug'] = 'Slug is required.';
        } elseif (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug)) {
            $errors['slug'] = 'Slug: lowercase letters, numbers, dashes.';
        }
        if ($badge !== '' && !in_array($badge, self::PRODUCT_BADGES, true)) {
            $errors['badge'] = 'Invalid badge.';
        }
        if (!in_array($status, self::PRODUCT_STATUS, true)) {
            $errors['status'] = 'Invalid status.';
        }
        $price = $this->parsePrice($in['price'] ?? null, true);
        if ($price === false) {
            $errors['price'] = 'Price must be a number or empty (Contact us).';
        }
        $old = $this->parsePrice($in['old_price'] ?? null, true);
        if ($old === false) {
            $errors['old_price'] = 'Old price must be a number or empty.';
        }
        $clean = [
            'category_id' => isset($in['category_id']) && (int) $in['category_id'] > 0 ? (int) $in['category_id'] : null,
            'name' => $name, 'slug' => $slug, 'short_desc' => $short !== '' ? $short : null,
            'description' => $desc !== '' ? $desc : null,
            'price' => $price === false ? null : $price,
            'old_price' => $old === false ? null : $old,
            'badge' => $badge !== '' ? $badge : null,
            'status' => $status !== '' ? $status : 'active',
            'featured' => !empty($in['featured']) ? 1 : 0,
            'sort_order' => (int) ($in['sort_order'] ?? 0),
            'meta_title' => Validator::cap((string) ($in['meta_title'] ?? ''), 191) ?: null,
            'meta_desc' => Validator::cap((string) ($in['meta_desc'] ?? ''), 255) ?: null,
        ];
        return [$errors, $clean];
    }

    /**
     * Insert/update product. Handles single image upload via $file ($_FILES entry).
     * @param array<string,mixed> $in
     * @return array{ok:bool,errors:array<string,string>,id?:int}
     */
    public function saveProduct(array $in, ?array $file = null, int $id = 0): array
    {
        [$errors, $clean] = $this->validateProduct($in);
        if (!$this->db instanceof PDO) {
            $errors['db'] = 'Database unavailable.';
            return ['ok' => false, 'errors' => $errors];
        }
        // Unique slug (excluding self).
        try {
            $st = $this->db->prepare('SELECT `id` FROM `products` WHERE `slug` = :s' . ($id > 0 ? ' AND `id` <> :id' : '') . ' LIMIT 1');
            $p = ['s' => $clean['slug']];
            if ($id > 0) {
                $p['id'] = $id;
            }
            $st->execute($p);
            if ($st->fetch()) {
                $errors['slug'] = 'Slug already exists.';
            }
        } catch (Throwable $e) {
            $errors['db'] = 'Could not verify slug.';
        }
        // Category must exist when set.
        if ($clean['category_id'] !== null) {
            try {
                $st = $this->db->prepare('SELECT `id` FROM `categories` WHERE `id` = :id LIMIT 1');
                $st->execute(['id' => $clean['category_id']]);
                if (!$st->fetch()) {
                    $errors['category_id'] = 'Unknown category.';
                }
            } catch (Throwable $e) {
                $errors['db'] = 'Could not verify category.';
            }
        }
        // Optional image upload.
        $imagePath = trim((string) ($in['image'] ?? ''));
        if (is_array($file) && (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            $up = $this->storeUpload($file, 'products');
            if (!$up['ok']) {
                $errors['image'] = (string) $up['error'];
            } else {
                $imagePath = (string) $up['path'];
            }
        }
        if ($errors !== []) {
            return ['ok' => false, 'errors' => $errors];
        }
        try {
            if ($id > 0) {
                $old = $this->getProduct($id);
                $img = $imagePath !== '' ? $imagePath : (string) ($old['image'] ?? '');
                $st = $this->db->prepare(
                    'UPDATE `products` SET `category_id`=:c,`name`=:n,`slug`=:s,`short_desc`=:sh,'
                    . '`description`=:d,`price`=:p,`old_price`=:o,`image`=:i,`badge`=:b,'
                    . '`status`=:st,`featured`=:f,`sort_order`=:so,`meta_title`=:mt,`meta_desc`=:md WHERE `id`=:id LIMIT 1'
                );
                $st->execute([
                    'c' => $clean['category_id'], 'n' => $clean['name'], 's' => $clean['slug'],
                    'sh' => $clean['short_desc'], 'd' => $clean['description'],
                    'p' => $clean['price'], 'o' => $clean['old_price'],
                    'i' => $img !== '' ? $img : null, 'b' => $clean['badge'],
                    'st' => $clean['status'], 'f' => $clean['featured'], 'so' => $clean['sort_order'],
                    'mt' => $clean['meta_title'], 'md' => $clean['meta_desc'], 'id' => $id,
                ]);
                return ['ok' => true, 'errors' => [], 'id' => $id];
            }
            $st = $this->db->prepare(
                'INSERT INTO `products` (`category_id`,`name`,`slug`,`short_desc`,`description`,`price`,`old_price`,`image`,`badge`,`status`,`featured`,`sort_order`,`meta_title`,`meta_desc`)'
                . ' VALUES (:c,:n,:s,:sh,:d,:p,:o,:i,:b,:st,:f,:so,:mt,:md)'
            );
            $st->execute([
                'c' => $clean['category_id'], 'n' => $clean['name'], 's' => $clean['slug'],
                'sh' => $clean['short_desc'], 'd' => $clean['description'],
                'p' => $clean['price'], 'o' => $clean['old_price'],
                'i' => $imagePath !== '' ? $imagePath : null, 'b' => $clean['badge'],
                'st' => $clean['status'], 'f' => $clean['featured'], 'so' => $clean['sort_order'],
                'mt' => $clean['meta_title'], 'md' => $clean['meta_desc'],
            ]);
            return ['ok' => true, 'errors' => [], 'id' => (int) $this->db->lastInsertId()];
        } catch (Throwable $e) {
            error_log('[MEMA][AdminCMS] saveProduct: ' . Validator::logErrorInfo($e));
            return ['ok' => false, 'errors' => ['db' => 'Could not save product.']];
        }
    }

    public function deleteProduct(int $id): bool
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return false;
        }
        try {
            $st = $this->db->prepare('DELETE FROM `products` WHERE `id` = :id LIMIT 1');
            return $st->execute(['id' => $id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    /** Prices view: id/name/price/old_price/status for quick repricing. */
    public function listPrices(int $page = 1, int $per = 30): array
    {
        return $this->paginate('products', '`sort_order` ASC, `id` ASC', $page, $per);
    }

    public function updatePrice(int $id, $price, $oldPrice = null): bool
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return false;
        }
        $p = $this->parsePrice($price, true);
        $o = $this->parsePrice($oldPrice, true);
        if ($p === false || $o === false) {
            return false;
        }
        try {
            $st = $this->db->prepare('UPDATE `products` SET `price`=:p,`old_price`=:o WHERE `id`=:id LIMIT 1');
            return $st->execute(['p' => $p, 'o' => $o, 'id' => $id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    // ── Categories ───────────────────────────────────────────────

    public function listCategories(): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        try {
            $st = $this->db->prepare('SELECT c.*, (SELECT COUNT(*) FROM `products` p WHERE p.`category_id` = c.`id`) AS product_count FROM `categories` c ORDER BY `sort_order` ASC, `id` ASC');
            $st->execute();
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) {
            return [];
        }
    }

    public function getCategory(int $id): ?array
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return null;
        }
        $st = $this->db->prepare('SELECT * FROM `categories` WHERE `id` = :id LIMIT 1');
        $st->execute(['id' => $id]);
        $row = $st->fetch();
        return is_array($row) ? $row : null;
    }

    /** @param array<string,mixed> $in */
    public function saveCategory(array $in, int $id = 0): array
    {
        $errors = [];
        $name = Validator::cap((string) ($in['name'] ?? ''), 120);
        $slug = self::slugify((string) ($in['slug'] ?? $name), 191);
        if ($name === '') {
            $errors['name'] = 'Name is required.';
        }
        if ($slug === '' || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug)) {
            $errors['slug'] = 'Invalid slug.';
        }
        if (!$this->db instanceof PDO) {
            $errors['db'] = 'Database unavailable.';
            return ['ok' => false, 'errors' => $errors];
        }
        try {
            $st = $this->db->prepare('SELECT `id` FROM `categories` WHERE `slug` = :s' . ($id > 0 ? ' AND `id` <> :id' : '') . ' LIMIT 1');
            $p = ['s' => $slug];
            if ($id > 0) {
                $p['id'] = $id;
            }
            $st->execute($p);
            if ($st->fetch()) {
                $errors['slug'] = 'Slug already exists.';
            }
        } catch (Throwable $ignored) {
        }
        if ($errors !== []) {
            return ['ok' => false, 'errors' => $errors];
        }
        $desc = mb_substr(trim((string) ($in['description'] ?? '')), 0, 5000) ?: null;
        $so = (int) ($in['sort_order'] ?? 0);
        $active = !empty($in['is_active']) ? 1 : 0;
        try {
            if ($id > 0) {
                $st = $this->db->prepare('UPDATE `categories` SET `name`=:n,`slug`=:s,`description`=:d,`sort_order`=:o,`is_active`=:a WHERE `id`=:id LIMIT 1');
                $st->execute(['n' => $name, 's' => $slug, 'd' => $desc, 'o' => $so, 'a' => $active, 'id' => $id]);
                return ['ok' => true, 'errors' => [], 'id' => $id];
            }
            $st = $this->db->prepare('INSERT INTO `categories` (`name`,`slug`,`description`,`sort_order`,`is_active`) VALUES (:n,:s,:d,:o,:a)');
            $st->execute(['n' => $name, 's' => $slug, 'd' => $desc, 'o' => $so, 'a' => $active]);
            return ['ok' => true, 'errors' => [], 'id' => (int) $this->db->lastInsertId()];
        } catch (Throwable $e) {
            return ['ok' => false, 'errors' => ['db' => 'Could not save category.']];
        }
    }

    public function deleteCategory(int $id): bool
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return false;
        }
        try {
            $st = $this->db->prepare('DELETE FROM `categories` WHERE `id` = :id LIMIT 1');
            return $st->execute(['id' => $id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    // ── Services ─────────────────────────────────────────────────

    public function listServices(int $page = 1, int $per = 20): array
    {
        return $this->paginate('services', '`sort_order` ASC, `id` ASC', $page, $per);
    }

    public function getService(int $id): ?array
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return null;
        }
        $st = $this->db->prepare('SELECT * FROM `services` WHERE `id` = :id LIMIT 1');
        $st->execute(['id' => $id]);
        $row = $st->fetch();
        if (!is_array($row)) {
            return null;
        }
        try {
            $f = $this->db->prepare('SELECT * FROM `service_features` WHERE `service_id` = :id ORDER BY `sort_order` ASC, `id` ASC');
            $f->execute(['id' => $id]);
            $row['features'] = $f->fetchAll() ?: [];
        } catch (Throwable $ignored) {
            $row['features'] = [];
        }
        return $row;
    }

    /** @param array<string,mixed> $in */
    public function saveService(array $in, ?array $file = null, int $id = 0): array
    {
        $errors = [];
        $name = Validator::cap((string) ($in['name'] ?? ''), 191);
        $slug = self::slugify((string) ($in['slug'] ?? $name), 191);
        $status = strtolower(trim((string) ($in['status'] ?? 'active')));
        if ($name === '') {
            $errors['name'] = 'Name is required.';
        }
        if ($slug === '' || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug)) {
            $errors['slug'] = 'Invalid slug.';
        }
        if (!in_array($status, self::SERVICE_STATUS, true)) {
            $errors['status'] = 'Invalid status.';
        }
        if (!$this->db instanceof PDO) {
            $errors['db'] = 'Database unavailable.';
            return ['ok' => false, 'errors' => $errors];
        }
        $imagePath = trim((string) ($in['image'] ?? ''));
        if (is_array($file) && (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            $up = $this->storeUpload($file, 'services');
            if (!$up['ok']) {
                $errors['image'] = (string) $up['error'];
            } else {
                $imagePath = (string) $up['path'];
            }
        }
        if ($errors !== []) {
            return ['ok' => false, 'errors' => $errors];
        }
        $short = Validator::cap((string) ($in['short_desc'] ?? ''), 255) ?: null;
        $desc = mb_substr(trim((string) ($in['description'] ?? '')), 0, 20000) ?: null;
        $icon = Validator::cap((string) ($in['icon'] ?? ''), 100) ?: null;
        $price = $this->parsePrice($in['price'] ?? null, true);
        if ($price === false) {
            return ['ok' => false, 'errors' => ['price' => 'Invalid price.']];
        }
        try {
            if ($id > 0) {
                $old = $this->getService($id);
                $img = $imagePath !== '' ? $imagePath : (string) ($old['image'] ?? '');
                $st = $this->db->prepare(
                    'UPDATE `services` SET `name`=:n,`slug`=:s,`short_desc`=:sh,`description`=:d,`icon`=:ic,`image`=:im,`price`=:p,`status`=:st,`featured`=:f,`sort_order`=:o WHERE `id`=:id LIMIT 1'
                );
                $st->execute([
                    'n' => $name, 's' => $slug, 'sh' => $short, 'd' => $desc, 'ic' => $icon,
                    'im' => $img !== '' ? $img : null, 'p' => $price, 'st' => $status,
                    'f' => !empty($in['featured']) ? 1 : 0, 'o' => (int) ($in['sort_order'] ?? 0), 'id' => $id,
                ]);
                return ['ok' => true, 'errors' => [], 'id' => $id];
            }
            $st = $this->db->prepare(
                'INSERT INTO `services` (`name`,`slug`,`short_desc`,`description`,`icon`,`image`,`price`,`status`,`featured`,`sort_order`)'
                . ' VALUES (:n,:s,:sh,:d,:ic,:im,:p,:st,:f,:o)'
            );
            $st->execute([
                'n' => $name, 's' => $slug, 'sh' => $short, 'd' => $desc, 'ic' => $icon,
                'im' => $imagePath !== '' ? $imagePath : null, 'p' => $price, 'st' => $status,
                'f' => !empty($in['featured']) ? 1 : 0, 'o' => (int) ($in['sort_order'] ?? 0),
            ]);
            return ['ok' => true, 'errors' => [], 'id' => (int) $this->db->lastInsertId()];
        } catch (Throwable $e) {
            error_log('[MEMA][AdminCMS] saveService: ' . Validator::logErrorInfo($e));
            return ['ok' => false, 'errors' => ['db' => 'Could not save service.']];
        }
    }

    public function deleteService(int $id): bool
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return false;
        }
        try {
            $st = $this->db->prepare('DELETE FROM `services` WHERE `id` = :id LIMIT 1');
            return $st->execute(['id' => $id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    // ── Hero banners ─────────────────────────────────────────────

    public function listSlides(): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        try {
            $st = $this->db->prepare('SELECT * FROM `hero_slides` ORDER BY `sort_order` ASC, `id` ASC');
            $st->execute();
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) {
            return [];
        }
    }

    public function getSlide(int $id): ?array
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return null;
        }
        $st = $this->db->prepare('SELECT * FROM `hero_slides` WHERE `id` = :id LIMIT 1');
        $st->execute(['id' => $id]);
        $row = $st->fetch();
        return is_array($row) ? $row : null;
    }

    /** @param array<string,mixed> $in */
    public function saveSlide(array $in, ?array $file = null, int $id = 0): array
    {
        $errors = [];
        $headline = Validator::cap((string) ($in['headline'] ?? ''), 255);
        if ($headline === '') {
            $errors['headline'] = 'Headline is required.';
        }
        if (!$this->db instanceof PDO) {
            $errors['db'] = 'Database unavailable.';
            return ['ok' => false, 'errors' => $errors];
        }
        $bg = trim((string) ($in['background_image'] ?? ''));
        if (is_array($file) && (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            $up = $this->storeUpload($file, 'hero');
            if (!$up['ok']) {
                $errors['background_image'] = (string) $up['error'];
            } else {
                $bg = (string) $up['path'];
            }
        }
        if ($errors !== []) {
            return ['ok' => false, 'errors' => $errors];
        }
        $row = [
            'background_image' => $bg !== '' ? $bg : null,
            'eyebrow' => Validator::cap((string) ($in['eyebrow'] ?? ''), 191) ?: null,
            'headline' => $headline,
            'description' => mb_substr(trim((string) ($in['description'] ?? '')), 0, 5000) ?: null,
            'primary_label' => Validator::cap((string) ($in['primary_label'] ?? ''), 120) ?: null,
            'primary_url' => Validator::cap((string) ($in['primary_url'] ?? ''), 255) ?: null,
            'secondary_label' => Validator::cap((string) ($in['secondary_label'] ?? ''), 120) ?: null,
            'secondary_url' => Validator::cap((string) ($in['secondary_url'] ?? ''), 255) ?: null,
            'sort_order' => (int) ($in['sort_order'] ?? 0),
            'is_active' => !empty($in['is_active']) ? 1 : 0,
        ];
        try {
            if ($id > 0) {
                $old = $this->getSlide($id);
                if ($row['background_image'] === null && $old !== null) {
                    $row['background_image'] = $old['background_image'];
                }
                $st = $this->db->prepare(
                    'UPDATE `hero_slides` SET `background_image`=:bg,`eyebrow`=:e,`headline`=:h,`description`=:d,'
                    . '`primary_label`=:pl,`primary_url`=:pu,`secondary_label`=:sl,`secondary_url`=:su,`sort_order`=:o,`is_active`=:a WHERE `id`=:id LIMIT 1'
                );
                $st->execute(['bg' => $row['background_image'], 'e' => $row['eyebrow'], 'h' => $row['headline'], 'd' => $row['description'], 'pl' => $row['primary_label'], 'pu' => $row['primary_url'], 'sl' => $row['secondary_label'], 'su' => $row['secondary_url'], 'o' => $row['sort_order'], 'a' => $row['is_active'], 'id' => $id]);
                return ['ok' => true, 'errors' => [], 'id' => $id];
            }
            $st = $this->db->prepare(
                'INSERT INTO `hero_slides` (`background_image`,`eyebrow`,`headline`,`description`,`primary_label`,`primary_url`,`secondary_label`,`secondary_url`,`sort_order`,`is_active`)'
                . ' VALUES (:bg,:e,:h,:d,:pl,:pu,:sl,:su,:o,:a)'
            );
            $st->execute(['bg' => $row['background_image'], 'e' => $row['eyebrow'], 'h' => $row['headline'], 'd' => $row['description'], 'pl' => $row['primary_label'], 'pu' => $row['primary_url'], 'sl' => $row['secondary_label'], 'su' => $row['secondary_url'], 'o' => $row['sort_order'], 'a' => $row['is_active']]);
            return ['ok' => true, 'errors' => [], 'id' => (int) $this->db->lastInsertId()];
        } catch (Throwable $e) {
            return ['ok' => false, 'errors' => ['db' => 'Could not save banner.']];
        }
    }

    public function deleteSlide(int $id): bool
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return false;
        }
        try {
            $st = $this->db->prepare('DELETE FROM `hero_slides` WHERE `id` = :id LIMIT 1');
            return $st->execute(['id' => $id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    // ── Homepage sections + promotions ───────────────────────────

    public function listSections(): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        try {
            $st = $this->db->prepare('SELECT * FROM `homepage_sections` ORDER BY `sort_order` ASC, `id` ASC');
            $st->execute();
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) {
            return [];
        }
    }

    public function getSection(string $key): ?array
    {
        if (!$this->db instanceof PDO || trim($key) === '') {
            return null;
        }
        $st = $this->db->prepare('SELECT * FROM `homepage_sections` WHERE `section_key` = :k LIMIT 1');
        $st->execute(['k' => trim($key)]);
        $row = $st->fetch();
        return is_array($row) ? $row : null;
    }

    /** @param array<string,mixed> $in */
    public function saveSection(array $in, int $id = 0): array
    {
        $errors = [];
        $key = strtolower(trim((string) ($in['section_key'] ?? '')));
        if ($key === '' || !preg_match('/^[a-z0-9_]{2,100}$/', $key)) {
            $errors['section_key'] = 'Key: lowercase, numbers, underscore.';
        }
        if (!$this->db instanceof PDO) {
            $errors['db'] = 'Database unavailable.';
            return ['ok' => false, 'errors' => $errors];
        }
        if ($errors !== []) {
            return ['ok' => false, 'errors' => $errors];
        }
        $row = [
            'section_key' => $key,
            'title' => Validator::cap((string) ($in['title'] ?? ''), 255) ?: null,
            'subtitle' => Validator::cap((string) ($in['subtitle'] ?? ''), 255) ?: null,
            'body' => mb_substr(trim((string) ($in['body'] ?? '')), 0, 20000) ?: null,
            'sort_order' => (int) ($in['sort_order'] ?? 0),
            'is_active' => !empty($in['is_active']) ? 1 : 0,
        ];
        try {
            if ($id > 0) {
                $st = $this->db->prepare('UPDATE `homepage_sections` SET `section_key`=:k,`title`=:t,`subtitle`=:s,`body`=:b,`sort_order`=:o,`is_active`=:a WHERE `id`=:id LIMIT 1');
                $st->execute(['k' => $row['section_key'], 't' => $row['title'], 's' => $row['subtitle'], 'b' => $row['body'], 'o' => $row['sort_order'], 'a' => $row['is_active'], 'id' => $id]);
                return ['ok' => true, 'errors' => [], 'id' => $id];
            }
            $st = $this->db->prepare('INSERT INTO `homepage_sections` (`section_key`,`title`,`subtitle`,`body`,`sort_order`,`is_active`) VALUES (:k,:t,:s,:b,:o,:a)');
            $st->execute(['k' => $row['section_key'], 't' => $row['title'], 's' => $row['subtitle'], 'b' => $row['body'], 'o' => $row['sort_order'], 'a' => $row['is_active']]);
            return ['ok' => true, 'errors' => [], 'id' => (int) $this->db->lastInsertId()];
        } catch (Throwable $e) {
            $msg = str_contains($e->getMessage(), 'uq_homepage_sections_key') ? 'Key already exists.' : 'Could not save section.';
            return ['ok' => false, 'errors' => ['db' => $msg]];
        }
    }

    public function deleteSection(int $id): bool
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return false;
        }
        try {
            $st = $this->db->prepare('DELETE FROM `homepage_sections` WHERE `id` = :id LIMIT 1');
            return $st->execute(['id' => $id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    // ── Blog ─────────────────────────────────────────────────────

    public function listPosts(int $page = 1, int $per = 20): array
    {
        return $this->paginate('blog_posts', '`id` DESC', $page, $per);
    }

    public function listBlogCategories(): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        try {
            $st = $this->db->prepare('SELECT * FROM `blog_categories` ORDER BY `name` ASC');
            $st->execute();
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) {
            return [];
        }
    }

    public function getPost(int $id): ?array
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return null;
        }
        $st = $this->db->prepare('SELECT * FROM `blog_posts` WHERE `id` = :id LIMIT 1');
        $st->execute(['id' => $id]);
        $row = $st->fetch();
        return is_array($row) ? $row : null;
    }

    /** @param array<string,mixed> $in */
    public function savePost(array $in, ?array $file = null, int $id = 0): array
    {
        $errors = [];
        $title = Validator::cap((string) ($in['title'] ?? ''), 255);
        $slug = self::slugify((string) ($in['slug'] ?? $title), 191);
        $status = strtolower(trim((string) ($in['status'] ?? 'draft')));
        if ($title === '') {
            $errors['title'] = 'Title is required.';
        }
        if ($slug === '') {
            $errors['slug'] = 'Slug is required.';
        }
        if (!in_array($status, self::POST_STATUS, true)) {
            $errors['status'] = 'Invalid status.';
        }
        if (!$this->db instanceof PDO) {
            $errors['db'] = 'Database unavailable.';
            return ['ok' => false, 'errors' => $errors];
        }
        $imagePath = trim((string) ($in['image'] ?? ''));
        if (is_array($file) && (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            $up = $this->storeUpload($file, 'blog');
            if (!$up['ok']) {
                $errors['image'] = (string) $up['error'];
            } else {
                $imagePath = (string) $up['path'];
            }
        }
        if ($errors !== []) {
            return ['ok' => false, 'errors' => $errors];
        }
        $row = [
            'category_id' => isset($in['category_id']) && (int) $in['category_id'] > 0 ? (int) $in['category_id'] : null,
            'title' => $title, 'slug' => $slug,
            'author' => Validator::cap((string) ($in['author'] ?? ''), 120) ?: null,
            'excerpt' => mb_substr(trim((string) ($in['excerpt'] ?? '')), 0, 5000) ?: null,
            'body' => mb_substr(trim((string) ($in['body'] ?? '')), 0, 50000) ?: null,
            'status' => $status,
            'featured' => !empty($in['featured']) ? 1 : 0,
            'meta_title' => Validator::cap((string) ($in['meta_title'] ?? ''), 191) ?: null,
            'meta_desc' => Validator::cap((string) ($in['meta_desc'] ?? ''), 255) ?: null,
        ];
        try {
            if ($id > 0) {
                $old = $this->getPost($id);
                $img = $imagePath !== '' ? $imagePath : (string) ($old['image'] ?? '');
                $pub = trim((string) ($in['published_at'] ?? ''));
                $st = $this->db->prepare(
                    'UPDATE `blog_posts` SET `category_id`=:c,`title`=:t,`slug`=:s,`author`=:a,`image`=:im,`excerpt`=:e,`body`=:b,`status`=:st,`featured`=:f,`meta_title`=:mt,`meta_desc`=:md'
                    . ($pub !== '' ? ',`published_at`=:pu' : '') . ' WHERE `id`=:id LIMIT 1'
                );
                $p = ['c' => $row['category_id'], 't' => $row['title'], 's' => $row['slug'], 'a' => $row['author'], 'im' => $img !== '' ? $img : null, 'e' => $row['excerpt'], 'b' => $row['body'], 'st' => $row['status'], 'f' => $row['featured'], 'mt' => $row['meta_title'], 'md' => $row['meta_desc'], 'id' => $id];
                if ($pub !== '') {
                    $p['pu'] = $pub;
                }
                $st->execute($p);
                return ['ok' => true, 'errors' => [], 'id' => $id];
            }
            $st = $this->db->prepare(
                'INSERT INTO `blog_posts` (`category_id`,`title`,`slug`,`author`,`image`,`excerpt`,`body`,`status`,`featured`,`meta_title`,`meta_desc`,`published_at`)'
                . ' VALUES (:c,:t,:s,:a,:im,:e,:b,:st,:f,:mt,:md,' . ($status === 'published' ? 'NOW()' : 'NULL') . ')'
            );
            $st->execute(['c' => $row['category_id'], 't' => $row['title'], 's' => $row['slug'], 'a' => $row['author'], 'im' => $imagePath !== '' ? $imagePath : null, 'e' => $row['excerpt'], 'b' => $row['body'], 'st' => $row['status'], 'f' => $row['featured'], 'mt' => $row['meta_title'], 'md' => $row['meta_desc']]);
            return ['ok' => true, 'errors' => [], 'id' => (int) $this->db->lastInsertId()];
        } catch (Throwable $e) {
            $msg = str_contains($e->getMessage(), 'uq_blog_posts_slug') ? 'Slug already exists.' : 'Could not save post.';
            return ['ok' => false, 'errors' => ['db' => $msg]];
        }
    }

    public function deletePost(int $id): bool
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return false;
        }
        try {
            $st = $this->db->prepare('DELETE FROM `blog_posts` WHERE `id` = :id LIMIT 1');
            return $st->execute(['id' => $id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    // ── FAQs ─────────────────────────────────────────────────────

    public function listFaqs(): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        try {
            $st = $this->db->prepare('SELECT * FROM `faqs` ORDER BY `sort_order` ASC, `id` ASC');
            $st->execute();
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) {
            return [];
        }
    }

    public function getFaq(int $id): ?array
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return null;
        }
        $st = $this->db->prepare('SELECT * FROM `faqs` WHERE `id` = :id LIMIT 1');
        $st->execute(['id' => $id]);
        $row = $st->fetch();
        return is_array($row) ? $row : null;
    }

    /** @param array<string,mixed> $in */
    public function saveFaq(array $in, int $id = 0): array
    {
        $errors = [];
        $q = Validator::cap((string) ($in['question'] ?? ''), 255);
        $a = mb_substr(trim((string) ($in['answer'] ?? '')), 0, 10000);
        $cat = Validator::cap((string) ($in['category'] ?? 'General'), 50) ?: 'General';
        if ($q === '') {
            $errors['question'] = 'Question is required.';
        }
        if ($a === '') {
            $errors['answer'] = 'Answer is required.';
        }
        if (!in_array($cat, self::FAQ_CATS, true)) {
            $errors['category'] = 'Invalid category.';
        }
        if (!$this->db instanceof PDO) {
            $errors['db'] = 'Database unavailable.';
            return ['ok' => false, 'errors' => $errors];
        }
        if ($errors !== []) {
            return ['ok' => false, 'errors' => $errors];
        }
        try {
            if ($id > 0) {
                $st = $this->db->prepare('UPDATE `faqs` SET `category`=:c,`question`=:q,`answer`=:a,`sort_order`=:o,`is_active`=:ac WHERE `id`=:id LIMIT 1');
                $st->execute(['c' => $cat, 'q' => $q, 'a' => $a, 'o' => (int) ($in['sort_order'] ?? 0), 'ac' => !empty($in['is_active']) ? 1 : 0, 'id' => $id]);
                return ['ok' => true, 'errors' => [], 'id' => $id];
            }
            $st = $this->db->prepare('INSERT INTO `faqs` (`category`,`question`,`answer`,`sort_order`,`is_active`) VALUES (:c,:q,:a,:o,:ac)');
            $st->execute(['c' => $cat, 'q' => $q, 'a' => $a, 'o' => (int) ($in['sort_order'] ?? 0), 'ac' => !empty($in['is_active']) ? 1 : 0]);
            return ['ok' => true, 'errors' => [], 'id' => (int) $this->db->lastInsertId()];
        } catch (Throwable $e) {
            return ['ok' => false, 'errors' => ['db' => 'Could not save FAQ.']];
        }
    }

    public function deleteFaq(int $id): bool
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return false;
        }
        try {
            $st = $this->db->prepare('DELETE FROM `faqs` WHERE `id` = :id LIMIT 1');
            return $st->execute(['id' => $id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    // ── Leads / inquiries / messages ─────────────────────────────

    public function listLeads(int $page = 1, int $per = 20, string $status = ''): array
    {
        $status = trim($status);
        if ($status !== '' && !in_array($status, self::LEAD_STATUS, true)) {
            $status = '';
        }
        if ($status === '') {
            return $this->paginate('leads', '`id` DESC', $page, $per);
        }
        return $this->paginate('leads', '`id` DESC', $page, $per, '`status` = :s', ['s' => $status]);
    }

    public function updateLeadStatus(int $id, string $status): bool
    {
        if (!$this->db instanceof PDO || $id <= 0 || !in_array($status, self::LEAD_STATUS, true)) {
            return false;
        }
        try {
            $st = $this->db->prepare('UPDATE `leads` SET `status` = :s WHERE `id` = :id LIMIT 1');
            return $st->execute(['s' => $status, 'id' => $id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    public function deleteLead(int $id): bool
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return false;
        }
        try {
            $st = $this->db->prepare('DELETE FROM `leads` WHERE `id` = :id LIMIT 1');
            return $st->execute(['id' => $id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    public function listRequests(int $page = 1, int $per = 20): array
    {
        return $this->paginate('service_requests', '`id` DESC', $page, $per);
    }

    public function updateRequestStatus(int $id, string $status): bool
    {
        if (!$this->db instanceof PDO || $id <= 0 || !in_array($status, self::REQ_STATUS, true)) {
            return false;
        }
        try {
            $st = $this->db->prepare('UPDATE `service_requests` SET `status` = :s WHERE `id` = :id LIMIT 1');
            return $st->execute(['s' => $status, 'id' => $id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    public function listMessages(int $page = 1, int $per = 20): array
    {
        return $this->paginate('contact_messages', '`id` DESC', $page, $per);
    }

    public function updateMessageStatus(int $id, string $status): bool
    {
        if (!$this->db instanceof PDO || $id <= 0 || !in_array($status, self::MSG_STATUS, true)) {
            return false;
        }
        try {
            $st = $this->db->prepare('UPDATE `contact_messages` SET `status` = :s WHERE `id` = :id LIMIT 1');
            return $st->execute(['s' => $status, 'id' => $id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    // ── Media library ────────────────────────────────────────────

    public function listMedia(int $page = 1, int $per = 24): array
    {
        return $this->paginate('media', '`id` DESC', $page, $per);
    }

    public function deleteMedia(int $id): bool
    {
        if (!$this->db instanceof PDO || $id <= 0) {
            return false;
        }
        try {
            $st = $this->db->prepare('SELECT `file_path` FROM `media` WHERE `id` = :id LIMIT 1');
            $st->execute(['id' => $id]);
            $row = $st->fetch();
            $del = $this->db->prepare('DELETE FROM `media` WHERE `id` = :id LIMIT 1');
            $ok = $del->execute(['id' => $id]);
            if ($ok && is_array($row) && isset($row['file_path'])) {
                $this->deleteStoredFile((string) $row['file_path']);
            }
            return $ok;
        } catch (Throwable $e) {
            return false;
        }
    }

    // ── Settings (incl. contact info + promotions) ───────────────

    /** @return array<string,array{value:string,description:string}> */
    public function getSettings(): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        try {
            $st = $this->db->prepare('SELECT `key_name`,`value`,`description` FROM `settings` ORDER BY `key_name` ASC');
            $st->execute();
            $out = [];
            foreach (($st->fetchAll() ?: []) as $r) {
                $out[(string) $r['key_name']] = ['value' => (string) ($r['value'] ?? ''), 'description' => (string) ($r['description'] ?? '')];
            }
            return $out;
        } catch (Throwable $e) {
            return [];
        }
    }

    /**
     * Bulk-save settings. Keys whitelisted to [a-z0-9_]{2,64}; values capped 5k.
     * @param array<string,mixed> $pairs
     */
    public function saveSettings(array $pairs): int
    {
        if (!$this->db instanceof PDO) {
            return 0;
        }
        $n = 0;
        foreach ($pairs as $k => $v) {
            $key = strtolower(trim((string) $k));
            if (!preg_match('/^[a-z0-9_]{2,64}$/', $key)) {
                continue;
            }
            $val = mb_substr(trim((string) $v), 0, 5000);
            try {
                $st = $this->db->prepare('INSERT INTO `settings` (`key_name`,`value`) VALUES (:k,:v) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)');
                $st->execute(['k' => $key, 'v' => $val]);
                $n++;
            } catch (Throwable $e) {
                error_log('[MEMA][AdminCMS] saveSetting ' . $key . ': ' . Validator::logErrorInfo($e));
            }
        }
        return $n;
    }

    // ── Uploads (5MB + MIME magic, never trust client type) ──────

    /**
     * Validate + store one $_FILES entry under storage/uploads/<prefix>_*.ext.
     * @return array{ok:bool,error:?string,path?:string,mime?:string,ext?:string}
     */
    public function storeUpload(array $file, string $prefix = 'cms'): array
    {
        $err = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($err !== UPLOAD_ERR_OK) {
            return ['ok' => false, 'error' => 'Upload failed (code ' . $err . ').'];
        }
        $tmp = (string) ($file['tmp_name'] ?? '');
        $isHttp = is_uploaded_file($tmp);
        if ($tmp === '' || (!$isHttp && !is_file($tmp))) {
            return ['ok' => false, 'error' => 'Invalid upload.'];
        }
        $size = (int) ($file['size'] ?? 0);
        if ($size <= 0 && is_file($tmp)) {
            $size = (int) filesize($tmp);
        }
        if ($size <= 0 || $size > self::MAX_UPLOAD_BYTES) {
            return ['ok' => false, 'error' => 'File too large — maximum is 5 MB.'];
        }
        $ext = strtolower(pathinfo((string) ($file['name'] ?? ''), PATHINFO_EXTENSION));
        if ($ext === 'jpeg') {
            $ext = 'jpg';
        }
        if (!isset(self::ALLOWED_UPLOADS[$ext])) {
            return ['ok' => false, 'error' => 'Type not allowed — PDF, JPG, PNG, WEBP only.'];
        }
        $expected = self::ALLOWED_UPLOADS[$ext];
        // Magic-bytes sniff (authoritative).
        $sniffed = $this->sniffMime($tmp, $ext);
        if ($sniffed === null || $sniffed !== $expected) {
            return ['ok' => false, 'error' => 'File content does not match its type.'];
        }
        // Defence in depth: finfo must agree.
        if (function_exists('finfo_open')) {
            $fi = finfo_open(FILEINFO_MIME_TYPE);
            if ($fi !== false) {
                $det = (string) finfo_file($fi, $tmp);
                finfo_close($fi);
                if ($det === 'image/jpg') {
                    $det = 'image/jpeg';
                }
                if ($det !== $expected) {
                    return ['ok' => false, 'error' => 'File content does not match its type.'];
                }
            }
        }
        $root = defined('MEMA_ROOT') ? (string) MEMA_ROOT : dirname(__DIR__, 2);
        $dir = $root . '/storage/uploads';
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }
        $safe = preg_replace('/[^a-z0-9_-]/', '', strtolower($prefix)) ?: 'cms';
        try {
            $name = $safe . '_' . bin2hex(random_bytes(12)) . '.' . $ext;
        } catch (Throwable $e) {
            $name = $safe . '_' . md5(uniqid((string) mt_rand(), true)) . '.' . $ext;
        }
        $dest = $dir . '/' . $name;
        $moved = $isHttp ? @move_uploaded_file($tmp, $dest) : @copy($tmp, $dest);
        if (!$moved) {
            return ['ok' => false, 'error' => 'Could not store upload.'];
        }
        @chmod($dest, 0644);
        // Record in media library (best-effort).
        try {
            if ($this->db instanceof PDO) {
                $st = $this->db->prepare('INSERT INTO `media` (`file_path`,`file_name`,`mime_type`,`size_bytes`) VALUES (:p,:n,:m,:s)');
                $st->execute(['p' => 'storage/uploads/' . $name, 'n' => (string) ($file['name'] ?? $name), 'm' => $expected, 's' => $size]);
            }
        } catch (Throwable $ignored) {
        }
        return ['ok' => true, 'error' => null, 'path' => '/storage/uploads/' . $name, 'mime' => $expected, 'ext' => $ext];
    }

    private function sniffMime(string $tmp, string $ext): ?string
    {
        $fh = @fopen($tmp, 'rb');
        if ($fh === false) {
            return null;
        }
        $head = (string) fread($fh, 12);
        fclose($fh);
        if ($ext === 'pdf' && str_starts_with($head, '%PDF')) {
            return 'application/pdf';
        }
        if (($ext === 'jpg' || $ext === 'jpeg') && strlen($head) >= 3 && $head[0] === "\xFF" && $head[1] === "\xD8" && $head[2] === "\xFF") {
            return 'image/jpeg';
        }
        if ($ext === 'png' && $head === "\x89PNG\r\n\x1A\n" . substr($head, 8, 4) && str_starts_with($head, "\x89PNG\r\n\x1A\n")) {
            return 'image/png';
        }
        if ($ext === 'webp' && strlen($head) >= 12 && str_starts_with($head, 'RIFF') && substr($head, 8, 4) === 'WEBP') {
            return 'image/webp';
        }
        return null;
    }

    private function deleteStoredFile(string $stored): void
    {
        $root = defined('MEMA_ROOT') ? (string) MEMA_ROOT : dirname(__DIR__, 2);
        // Only delete inside storage/uploads (traversal-safe).
        $base = basename($stored);
        if (!preg_match('/^[A-Za-z0-9_.-]{3,128}$/', $base)) {
            return;
        }
        $abs = $root . '/storage/uploads/' . $base;
        if (is_file($abs)) {
            @unlink($abs);
        }
    }

    // ── Helpers ──────────────────────────────────────────────────

    public static function slugify(string $v, int $max = 191): string
    {
        $v = strtolower(trim($v));
        $v = (string) preg_replace('/[^a-z0-9]+/', '-', $v);
        $v = trim($v, '-');
        $v = (string) preg_replace('/-{2,}/', '-', $v);
        return mb_substr($v, 0, $max);
    }

    /** @return float|null|false null=empty(Contact us), false=invalid */
    private function parsePrice($v, bool $allowEmpty = true)
    {
        if ($v === null || $v === '') {
            return $allowEmpty ? null : false;
        }
        if (is_numeric($v)) {
            $f = (float) $v;
            if ($f < 0 || $f > 999999999) {
                return false;
            }
            return round($f, 2);
        }
        return false;
    }
}
