<?php
/**
 * MEMA Holdings — Hero slides model (T2). PDO + prepared statements only.
 */

declare(strict_types=1);

namespace Mema\Models;

use PDO;

class Hero
{
    /** @var PDO|null */
    private $db;

    public function __construct(?PDO $db)
    {
        $this->db = $db;
    }

    /** Active slides in display order. */
    public function active(): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        $st = $this->db->prepare(
            'SELECT background_image, eyebrow, headline, description,
                    primary_label, primary_url, secondary_label, secondary_url
               FROM hero_slides
              WHERE is_active = 1
           ORDER BY sort_order ASC, id ASC'
        );
        $st->execute();
        return $st->fetchAll();
    }

    /** All slides for admin (active + hidden). */
    public function list(): array
    {
        if (!$this->db instanceof PDO) {
            return [];
        }
        $st = $this->db->prepare(
            'SELECT * FROM hero_slides ORDER BY sort_order ASC, id ASC'
        );
        $st->execute();
        return $st->fetchAll();
    }
}
