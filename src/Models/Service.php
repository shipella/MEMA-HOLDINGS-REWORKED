<?php
/**
 * MEMA Holdings — Service model (T2). PDO + prepared statements only.
 */

declare(strict_types=1);

namespace Mema\Models;

use PDO;

class Service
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
            'SELECT * FROM services WHERE slug = :slug AND status = :status LIMIT 1'
        );
        $st->execute(['slug' => $slug, 'status' => 'active']);
        $row = $st->fetch();
        if (!is_array($row)) {
            return null;
        }
        $row['features'] = $this->features((int) $row['id']);
        return $row;
    }

    /** All active services, ordered. */
    public function list(int $limit = 20): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        $limit = max(1, min($limit, 50));
        $st = $this->db->prepare(
            'SELECT * FROM services WHERE status = :status
              ORDER BY sort_order ASC, id ASC LIMIT ' . $limit
        );
        $st->execute(['status' => 'active']);
        return $st->fetchAll();
    }

    /** Featured services for homepage. */
    public function featured(int $limit = 4): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        $limit = max(1, min($limit, 12));
        $st = $this->db->prepare(
            'SELECT * FROM services WHERE status = :status AND featured = 1
              ORDER BY sort_order ASC, id ASC LIMIT ' . $limit
        );
        $st->execute(['status' => 'active']);
        return $st->fetchAll();
    }

    /** Feature bullets for one service. */
    public function features(int $serviceId): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        $st = $this->db->prepare(
            'SELECT title, description, icon FROM service_features
              WHERE service_id = :id ORDER BY sort_order ASC, id ASC'
        );
        $st->execute(['id' => $serviceId]);
        return $st->fetchAll();
    }
}
