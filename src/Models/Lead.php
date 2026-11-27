<?php
/**
 * MEMA Holdings — Lead capture model (T2). PDO + prepared statements only.
 * Website forms default source to WEBSITE (DB default also covers it).
 */

declare(strict_types=1);

namespace Mema\Models;

use PDO;

class Lead
{
    /** @var PDO|null */
    private $db;

    public function __construct(?PDO $db)
    {
        $this->db = $db;
    }

    /**
     * Persist a website lead. Returns insert id. Throws when DB is down
     * so controllers can show a friendly error (never silent loss).
     */
    public function capture(array $data): int
    {
        if (!$this->db instanceof PDO) {
            throw new \RuntimeException('Database unavailable; lead not saved.');
        }
        $name = trim((string) ($data['name'] ?? ''));
        $phone = trim((string) ($data['phone'] ?? ''));
        if ($name === '' || $phone === '') {
            throw new \InvalidArgumentException('Name and phone are required.');
        }
        $st = $this->db->prepare(
            'INSERT INTO leads
               (name, phone, email, company, location, `package`, message,
                source, status, service_id, customer_id)
             VALUES
               (:name, :phone, :email, :company, :location, :package, :message,
                :source, :status, :service_id, :customer_id)'
        );
        $st->execute([
            'name'        => $name,
            'phone'       => $phone,
            'email'       => ($data['email'] ?? '') !== '' ? trim((string) $data['email']) : null,
            'company'     => ($data['company'] ?? '') !== '' ? trim((string) $data['company']) : null,
            'location'    => ($data['location'] ?? '') !== '' ? trim((string) $data['location']) : null,
            'package'     => ($data['package'] ?? '') !== '' ? trim((string) $data['package']) : null,
            'message'     => ($data['message'] ?? '') !== '' ? trim((string) $data['message']) : null,
            'source'      => ($data['source'] ?? '') !== '' ? trim((string) $data['source']) : 'WEBSITE',
            'status'      => 'New',
            'service_id'  => isset($data['service_id']) ? (int) $data['service_id'] : null,
            'customer_id' => isset($data['customer_id']) ? (int) $data['customer_id'] : null,
        ]);
        return (int) $this->db->lastInsertId();
    }

    /** Recent leads for admin (paginated, newest first). */
    public function list(int $limit = 25, int $offset = 0): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        $limit = max(1, min($limit, 100));
        $offset = max(0, $offset);
        $st = $this->db->prepare(
            'SELECT l.*, s.slug AS service_slug, s.name AS service_name
               FROM leads l
          LEFT JOIN services s ON s.id = l.service_id
           ORDER BY l.created_at DESC, l.id DESC
              LIMIT ' . $limit . ' OFFSET ' . $offset
        );
        $st->execute();
        return $st->fetchAll();
    }
}
