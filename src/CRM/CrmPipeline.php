<?php
/**
 * MEMA Holdings — CrmPipeline (T11).
 * Vanilla PHP, no framework. PDO + prepared statements only.
 *
 * Clean API layer between website forms and the CRM:
 *   Form → LeadController::capture() → MySQL (leads + service_requests)
 *     → CrmPipeline::sync() → customers link + legacy mirror (opt-in).
 *
 * Guarantees:
 * - Same `mema_crm` MySQL database (reuses the caller's PDO handle).
 *   Never opens a second database, never creates lead/customer tables.
 * - Leads stay source WEBSITE / status New (verified, never overwritten).
 * - Reuses customers / leads / users / products / services /
 *   service_requests via the config/crm.php table map.
 * - mema-crm/ legacy is preserved; legacy mirror runs only when
 *   configured AND the legacy table exists — missing tables are skipped.
 * - NEVER throws to callers and NEVER breaks the web 201: every failure
 *   is logged and the payload is file-queued (JSONL) for later replay.
 */

declare(strict_types=1);

namespace Mema\CRM;

use PDO;
use Throwable;

class CrmPipeline
{
    private ?PDO $db;

    /** @var array<string,mixed> */
    private array $config;

    /** @var array<string,bool> table-existence cache */
    private array $tableCache = [];

    /** @var array<string,bool> column-existence cache ("table.col") */
    private array $columnCache = [];

    public function __construct(?PDO $db, array $config = [])
    {
        $this->db = $db;
        $this->config = $config;
    }

    public function isEnabled(): bool
    {
        return (bool) ($this->config['enabled'] ?? true);
    }

    /**
     * Load config/crm.php for a project root (defaults to MEMA root).
     * @return array<string,mixed>
     */
    public static function loadConfig(?string $root = null): array
    {
        $root = $root ?? (defined('MEMA_ROOT') ? (string) MEMA_ROOT : dirname(__DIR__, 2));
        $file = rtrim($root, '/\\') . '/config/crm.php';
        if (!is_file($file)) {
            return [];
        }
        $cfg = require $file;
        return is_array($cfg) ? $cfg : [];
    }

    /**
     * Best-effort CRM sync for one saved website lead. Never throws.
     *
     * Payload keys: lead_id, request_id, name, phone, email, company,
     * location, package, message, service_id, service_label, source,
     * status, contract.
     *
     * @param array<string,mixed> $payload
     * @return array{ok:bool,skipped:bool,customer_id:?int,legacy:string,queued:bool,error:?string}
     */
    public function sync(array $payload): array
    {
        if (!$this->isEnabled()) {
            return $this->result(false, true, null, 'disabled', false, null);
        }

        if (!$this->db instanceof PDO) {
            $this->enqueue($payload, 'DB unavailable (PDO handle is null).');
            return $this->result(false, false, null, 'skipped', true, 'DB unavailable.');
        }

        try {
            $customerId = $this->ensureCustomer($payload);
            $leadId = isset($payload['lead_id']) ? (int) $payload['lead_id'] : 0;
            if ($leadId > 0) {
                $this->touchLead($leadId, $customerId);
            }
            $legacy = $this->mirrorLegacy($payload);
            return $this->result(true, false, $customerId, $legacy, false, null);
        } catch (Throwable $e) {
            error_log('[MEMA][CrmPipeline] sync failed: ' . $e->getMessage());
            $this->enqueue($payload, $e->getMessage());
            return $this->result(false, false, null, 'failed', true, 'CRM sync deferred; lead already saved.');
        }
    }

    /** Alias for sync() (Form → … → CRM wording). */
    public function push(array $payload): array
    {
        return $this->sync($payload);
    }

    // ── Customer reuse (find-or-create by phone) ───────────────────

    /**
     * Find the customer by phone, else INSERT. Fills empty email/company/
     * location on the existing row (never overwrites staff data).
     */
    private function ensureCustomer(array $payload): ?int
    {
        $db = $this->db;
        assert($db instanceof PDO);
        $customers = $this->table('customers');
        $phone = trim((string) ($payload['phone'] ?? ''));
        $name = mb_substr(trim((string) ($payload['name'] ?? '')), 0, 150);
        if ($phone === '' || $name === '') {
            return null;
        }
        $email = trim((string) ($payload['email'] ?? ''));
        $company = mb_substr(trim((string) ($payload['company'] ?? '')), 0, 191);
        $location = mb_substr(trim((string) ($payload['location'] ?? '')), 0, 255);

        $st = $db->prepare("SELECT `id`,`email`,`company`,`location` FROM `{$customers}` WHERE `phone` = :p LIMIT 1");
        $st->execute(['p' => $phone]);
        $row = $st->fetch();
        if (is_array($row) && isset($row['id'])) {
            $id = (int) $row['id'];
            $patch = [];
            if (($row['email'] ?? '') === '' && $email !== '') {
                $patch['email'] = $email;
            }
            if (($row['company'] ?? '') === '' && $company !== '') {
                $patch['company'] = $company;
            }
            if (($row['location'] ?? '') === '' && $location !== '') {
                $patch['location'] = $location;
            }
            if ($patch !== []) {
                $sets = [];
                foreach ($patch as $col => $ignored) {
                    $sets[] = "`{$col}` = :{$col}";
                }
                $up = $db->prepare("UPDATE `{$customers}` SET " . implode(', ', $sets) . ' WHERE `id` = :id LIMIT 1');
                $patch['id'] = $id;
                $up->execute($patch);
            }
            return $id;
        }

        $ins = $db->prepare(
            "INSERT INTO `{$customers}` (`name`,`phone`,`email`,`company`,`location`)"
            . ' VALUES (:name,:phone,:email,:company,:location)'
        );
        $ins->execute([
            'name' => $name,
            'phone' => $phone,
            'email' => $email !== '' ? $email : null,
            'company' => $company !== '' ? $company : null,
            'location' => $location !== '' ? $location : null,
        ]);
        return (int) $db->lastInsertId();
    }

    // ── Lead touch (verify source/status/created, link customer) ───

    /**
     * Link customer_id (when still NULL) and backfill an empty source with
     * the WEBSITE default. Status is NEVER overwritten (staff-owned).
     */
    private function touchLead(int $leadId, ?int $customerId): void
    {
        $db = $this->db;
        assert($db instanceof PDO);
        $leads = $this->table('leads');
        $defaults = $this->config['defaults'] ?? [];
        $source = (string) ($defaults['source'] ?? 'WEBSITE');

        $st = $db->prepare("SELECT `source`,`customer_id` FROM `{$leads}` WHERE `id` = :id LIMIT 1");
        $st->execute(['id' => $leadId]);
        $row = $st->fetch();
        if (!is_array($row)) {
            return;
        }
        $sets = [];
        $params = ['id' => $leadId];
        if ($customerId !== null && $customerId > 0 && ($row['customer_id'] === null || (int) $row['customer_id'] <= 0)) {
            $sets[] = '`customer_id` = :customer_id';
            $params['customer_id'] = $customerId;
        }
        if (trim((string) ($row['source'] ?? '')) === '' && $source !== '') {
            $sets[] = '`source` = :source';
            $params['source'] = $source;
        }
        if ($sets === []) {
            return;
        }
        $up = $db->prepare("UPDATE `{$leads}` SET " . implode(', ', $sets) . ' WHERE `id` = :id LIMIT 1');
        $up->execute($params);
    }

    // ── Legacy mirror (opt-in, table-aware, best-effort) ───────────

    /**
     * Dual-write into legacy mema-crm/ tables ONLY when
     * legacy.enabled + legacy.dual_write are set AND the legacy table
     * exists in mema_crm. Anything missing → 'skipped'. Failures are
     * recorded, never thrown (canonical data is already saved).
     */
    private function mirrorLegacy(array $payload): string
    {
        $legacy = $this->config['legacy'] ?? [];
        if (empty($legacy['enabled']) || empty($legacy['dual_write'])) {
            return 'disabled';
        }
        $db = $this->db;
        assert($db instanceof PDO);
        $table = (string) ($this->config['tables']['opportunities'] ?? 'opportunities');
        if (!$this->tableExists($table)) {
            return 'skipped';
        }
        try {
            $name = mb_substr(trim((string) ($payload['name'] ?? '')), 0, 100);
            $phone = mb_substr(trim((string) ($payload['phone'] ?? '')), 0, 20);
            if ($name === '' || $phone === '') {
                return 'skipped';
            }
            $cols = ['name', 'phone', 'status'];
            $vals = ['name' => $name, 'phone' => $phone, 'status' => 'New'];
            // Legacy opportunities columns are optional per install.
            if ($this->columnExists($table, 'business_type')) {
                $cols[] = 'business_type';
                $vals['business_type'] = mb_substr(trim((string) ($payload['company'] ?? '')), 0, 100) ?: null;
            }
            if ($this->columnExists($table, 'district')) {
                $cols[] = 'district';
                $vals['district'] = mb_substr(trim((string) ($payload['location'] ?? '')), 0, 100) ?: null;
            }
            if ($this->columnExists($table, 'region')) {
                $cols[] = 'region';
                $vals['region'] = mb_substr(trim((string) ($payload['location'] ?? '')), 0, 100) ?: null;
            }
            $list = implode(',', array_map(static fn($c) => "`{$c}`", $cols));
            $ph = implode(',', array_map(static fn($c) => ":{$c}", $cols));
            $st = $db->prepare("INSERT INTO `{$table}` ({$list}) VALUES ({$ph})");
            $st->execute($vals);
            return 'mirrored';
        } catch (Throwable $e) {
            error_log('[MEMA][CrmPipeline] legacy mirror failed: ' . $e->getMessage());
            return 'failed';
        }
    }

    // ── Queue fallback (file JSONL, replayable) ────────────────────

    private function enqueue(array $payload, string $reason): void
    {
        $queue = $this->config['queue'] ?? [];
        if (isset($queue['enabled']) && !$queue['enabled']) {
            return;
        }
        try {
            $dir = (string) ($queue['dir'] ?? '');
            if ($dir === '') {
                $root = defined('MEMA_ROOT') ? (string) MEMA_ROOT : dirname(__DIR__, 2);
                $dir = $root . '/storage/crm-queue';
            }
            if (!is_dir($dir)) {
                @mkdir($dir, 0755, true);
            }
            if (!is_dir($dir)) {
                error_log('[MEMA][CrmPipeline] queue dir unavailable: ' . $dir);
                return;
            }
            $record = [
                'ts' => gmdate('c'),
                'reason' => mb_substr($reason, 0, 500),
                'payload' => $payload,
            ];
            $file = rtrim($dir, '/\\') . '/crm-' . gmdate('Ymd') . '.jsonl';
            @file_put_contents($file, json_encode($record) . "\n", FILE_APPEND | LOCK_EX);
        } catch (Throwable $e) {
            error_log('[MEMA][CrmPipeline] enqueue failed: ' . $e->getMessage());
        }
    }

    // ── Table-map + schema helpers ─────────────────────────────────

    private function table(string $key): string
    {
        $tables = $this->config['tables'] ?? [];
        $name = (string) ($tables[$key] ?? $key);
        if (!preg_match('/^[A-Za-z0-9_]{1,64}$/', $name)) {
            throw new \InvalidArgumentException('Invalid CRM table name.');
        }
        return $name;
    }

    private function tableExists(string $table): bool
    {
        if (array_key_exists($table, $this->tableCache)) {
            return $this->tableCache[$table];
        }
        $db = $this->db;
        assert($db instanceof PDO);
        try {
            $st = $db->prepare('SHOW TABLES LIKE :t');
            $st->execute(['t' => $table]);
            $exists = $st->fetch() !== false;
        } catch (Throwable $e) {
            $exists = false;
        }
        $this->tableCache[$table] = $exists;
        return $exists;
    }

    private function columnExists(string $table, string $column): bool
    {
        $key = $table . '.' . $column;
        if (array_key_exists($key, $this->columnCache)) {
            return $this->columnCache[$key];
        }
        $db = $this->db;
        assert($db instanceof PDO);
        try {
            // Table/column are internally whitelisted; LIKE takes the value.
            $st = $db->prepare("SHOW COLUMNS FROM `{$table}` LIKE :c");
            $st->execute(['c' => $column]);
            $exists = $st->fetch() !== false;
        } catch (Throwable $e) {
            $exists = false;
        }
        $this->columnCache[$key] = $exists;
        return $exists;
    }

    /**
     * @return array{ok:bool,skipped:bool,customer_id:?int,legacy:string,queued:bool,error:?string}
     */
    private function result(bool $ok, bool $skipped, ?int $customerId, string $legacy, bool $queued, ?string $error): array
    {
        return [
            'ok' => $ok,
            'skipped' => $skipped,
            'customer_id' => $customerId,
            'legacy' => $legacy,
            'queued' => $queued,
            'error' => $error,
        ];
    }
}
