<?php
/**
 * MEMA Holdings — Product model (T2). PDO + prepared statements only.
 * No string-concatenated values; dynamic filters use whitelisted columns.
 */

declare(strict_types=1);

namespace Mema\Models;

use PDO;

class Product
{
    /** @var PDO|null */
    private $db;

    public function __construct(?PDO $db)
    {
        $this->db = $db;
    }

    /** Find one active product by slug. Null when DB down or missing. */
    public function findBySlug(string $slug): ?array
    {
        if (!$this->db instanceof PDO) {
            return null;
        }
        $st = $this->db->prepare(
            'SELECT p.*, c.slug AS category_slug, c.name AS category_name
               FROM products p
          LEFT JOIN categories c ON c.id = p.category_id
              WHERE p.slug = :slug AND p.status = :status
              LIMIT 1'
        );
        $st->execute(['slug' => $slug, 'status' => 'active']);
        $row = $st->fetch();
        return is_array($row) ? $row : null;
    }

    /** Featured active products for homepage rails. */
    public function featured(int $limit = 8): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        $limit = max(1, min($limit, 48));
        $st = $this->db->prepare(
            'SELECT p.*, c.slug AS category_slug, c.name AS category_name
               FROM products p
          LEFT JOIN categories c ON c.id = p.category_id
              WHERE p.status = :status AND p.featured = 1
           ORDER BY p.sort_order ASC, p.id ASC
              LIMIT ' . $limit
        );
        // NOTE: $limit is cast to int above (LIMIT cannot be bound on MySQL
        // native prepares); no user input is concatenated.
        $st->execute(['status' => 'active']);
        return $st->fetchAll();
    }

    /**
     * Filtered catalogue list. Allowed filters: category (slug), badge,
     * search (name/short_desc), inStock n/a. All values bound.
     */
    public function list(array $filters = [], int $limit = 24, int $offset = 0): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        $limit = max(1, min($limit, 100));
        $offset = max(0, $offset);

        $where = ['p.status = :status'];
        $params = ['status' => 'active'];

        if (!empty($filters['category'])) {
            $where[] = 'c.slug = :category';
            $params['category'] = (string) $filters['category'];
        }
        if (!empty($filters['badge'])) {
            $allowed = ['NEW', 'POPULAR', 'FEATURED', 'BUSINESS', 'PROMOTION'];
            $badge = strtoupper((string) $filters['badge']);
            if (in_array($badge, $allowed, true)) {
                $where[] = 'p.badge = :badge';
                $params['badge'] = $badge;
            }
        }
        if (!empty($filters['search'])) {
            $where[] = '(p.name LIKE :search OR p.short_desc LIKE :search)';
            $params['search'] = '%' . (string) $filters['search'] . '%';
        }

        $sql = 'SELECT p.*, c.slug AS category_slug, c.name AS category_name
                  FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
                 WHERE ' . implode(' AND ', $where) . '
              ORDER BY p.sort_order ASC, p.id ASC
                 LIMIT ' . $limit . ' OFFSET ' . $offset;
        // Only whitelisted column fragments are concatenated; values bound.
        $st = $this->db->prepare($sql);
        $st->execute($params);
        return $st->fetchAll();
    }

    /** Gallery images for a product id. */
    public function images(int $productId): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        $st = $this->db->prepare(
            'SELECT image_path, alt FROM product_images
              WHERE product_id = :id ORDER BY sort_order ASC, id ASC'
        );
        $st->execute(['id' => $productId]);
        return $st->fetchAll();
    }
}
