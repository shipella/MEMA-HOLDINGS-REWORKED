<?php
/**
 * MEMA Holdings — PDO store (T2).
 * Namespaced singleton around config/database.php. Vanilla, no framework.
 */

declare(strict_types=1);

namespace Mema\Store;

use PDO;
use Throwable;

class PdoStore
{
    /** @var PDO|null */
    private static $instance = null;

    /** @var bool */
    private static $failed = false;

    /**
     * Shared PDO handle (lazy). Returns null when DB is unreachable —
     * callers must handle null (controllers render placeholders).
     */
    public static function pdo(?array $override = null): ?PDO
    {
        if ($override !== null) {
            return self::connectOnce($override);
        }
        if (self::$instance instanceof PDO) {
            return self::$instance;
        }
        if (self::$failed) {
            return null;
        }
        $pdo = self::connectOnce(null);
        if ($pdo instanceof PDO) {
            self::$instance = $pdo;
            return $pdo;
        }
        self::$failed = true;
        return null;
    }

    /**
     * Run $fn(PDO) inside a transaction. Commits on success,
     * rolls back and rethrows on failure.
     *
     * @param callable(PDO):mixed $fn
     * @return mixed
     */
    public static function tx(callable $fn)
    {
        $pdo = self::pdo();
        if (!$pdo instanceof PDO) {
            throw new \RuntimeException('Database unavailable (PDO connect failed).');
        }
        if (function_exists('mema_db_tx')) {
            return \mema_db_tx($fn, $pdo);
        }
        $nested = $pdo->inTransaction();
        if ($nested) {
            return $fn($pdo);
        }
        $pdo->beginTransaction();
        try {
            $result = $fn($pdo);
            $pdo->commit();
            return $result;
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    /** Force-drop the cached handle (tests only). */
    public static function reset(): void
    {
        self::$instance = null;
        self::$failed = false;
    }

    private static function connectOnce(?array $override): ?PDO
    {
        $configFile = dirname(__DIR__, 2) . '/config/database.php';
        if (is_file($configFile)) {
            // Defines mema_database_connect()/mema_database_config() once.
            require_once $configFile;
        }
        if (function_exists('mema_database_connect')) {
            return \mema_database_connect($override);
        }
        // Standalone fallback (same DSN/options contract as config/database.php).
        try {
            return new PDO(
                'mysql:host=localhost;port=3306;dbname=mema_crm;charset=utf8mb4',
                'root',
                '',
                [
                    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES   => false,
                ]
            );
        } catch (Throwable $e) {
            error_log('[MEMA][PdoStore] connection failed: ' . $e->getMessage());
            return null;
        }
    }
}
