<?php
/**
 * MEMA Holdings — Blog post model (T2). PDO + prepared statements only.
 */

declare(strict_types=1);

namespace Mema\Models;

use PDO;

class Post
{
    /** @var PDO|null */
    private $db;

    public function __construct(?PDO $db)
    {
        $this->db = $db;
    }

    public function findBySlug(string $slug): ?array
    {
        if (!$this->db instanceof PDO) {
            return null;
        }
        $st = $this->db->prepare(
            'SELECT p.*, c.slug AS category_slug, c.name AS category_name
               FROM blog_posts p
          LEFT JOIN blog_categories c ON c.id = p.category_id
              WHERE p.slug = :slug AND p.status = :status LIMIT 1'
        );
        $st->execute(['slug' => $slug, 'status' => 'published']);
        $row = $st->fetch();
        return is_array($row) ? $row : null;
    }

    /** Published posts, newest first. Optional category slug filter. */
    public function list(?string $category = null, int $limit = 12, int $offset = 0): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        $limit = max(1, min($limit, 50));
        $offset = max(0, $offset);
        if ($category !== null && $category !== '') {
            $st = $this->db->prepare(
                'SELECT p.*, c.slug AS category_slug, c.name AS category_name
                   FROM blog_posts p
              LEFT JOIN blog_categories c ON c.id = p.category_id
                  WHERE p.status = :status AND c.slug = :category
               ORDER BY p.published_at DESC, p.id DESC
                  LIMIT ' . $limit . ' OFFSET ' . $offset
            );
            $st->execute(['status' => 'published', 'category' => $category]);
        } else {
            $st = $this->db->prepare(
                'SELECT p.*, c.slug AS category_slug, c.name AS category_name
                   FROM blog_posts p
              LEFT JOIN blog_categories c ON c.id = p.category_id
                  WHERE p.status = :status
               ORDER BY p.published_at DESC, p.id DESC
                  LIMIT ' . $limit . ' OFFSET ' . $offset
            );
            $st->execute(['status' => 'published']);
        }
        return $st->fetchAll();
    }
}
