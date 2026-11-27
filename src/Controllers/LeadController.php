<?php
/**
 * MEMA Holdings — LeadController (T9).
 * Vanilla PHP, no framework. PDO + prepared statements only.
 *
 * capture(): validates Name/Company/Phone(TZ→255)/Email/Location/
 *   Service(planType)/Message + CSRF + 20/h rate-limit, then a PDO
 *   transaction INSERTs `leads` (source WEBSITE, status New) AND
 *   `service_requests`. Contract file: 5MB PDF/JPG/PNG + magic bytes,
 *   stored outside webroot (storage/uploads, 0644). PRG on web success.
 * list(): latest 50 leads for staff (contract blob omitted — MySQL
 *   schema stores the basename in `media`, never inline).
 *
 * Every website form MUST persist to MySQL (contact_messages, leads,
 * service_requests) — never email-only, never silently dropped.
 */

declare(strict_types=1);

namespace Mema\Controllers;

use PDO;
use Throwable;
use Mema\CRM\CrmPipeline;
use Mema\Middleware\RateLimit;
use Mema\Validation\Validator;
use Mema\Mail\Mailer;

class LeadController
{
    private ?PDO $db;
    /** @var array<string,mixed> */
    private array $config;

    public function __construct(?PDO $db, array $config = [])
    {
        $this->db = $db;
        $this->config = $config;
    }

    /**
     * API-style capture. Returns {status, result} — caller sends HTTP code.
     * $post: $_POST-like, $files: $_FILES-like, $sessionToken: CSRF value.
     *
     * @param array<string,mixed> $post
     * @param array<string,mixed> $files
     * @return array{status:int,result:array<string,mixed>}
     */
    public function capture(array $post, array $files = [], ?string $sessionToken = null, ?string $clientIp = null): array
    {
        // ── Rate limit: 20/h per IP → 429 ──
        $ip = $clientIp ?? RateLimit::clientIp();
        if (!RateLimit::allow(RateLimit::key('leads', $ip), 20, 60 * 60 * 1000)) {
            return ['status' => 429, 'result' => ['error' => 'Too many requests']];
        }

        // ── CSRF (web forms; API callers pass null + skip via config) ──
        $csrfRequired = (bool) ($this->config['CSRF'] ?? true);
        if ($csrfRequired && function_exists('mema_csrf_check')) {
            $token = (string) ($post['_csrf'] ?? '');
            if (!\mema_csrf_check($token)) {
                return ['status' => 419, 'result' => ['error' => 'Invalid session. Please reload and try again.']];
            }
        } elseif ($csrfRequired && $sessionToken !== null) {
            $given = (string) ($post['_csrf'] ?? '');
            if ($given === '' || !hash_equals($sessionToken, $given)) {
                return ['status' => 419, 'result' => ['error' => 'Invalid session. Please reload and try again.']];
            }
        }

        // ── Extract + caps ──
        $name = Validator::cap((string) ($post['name'] ?? ''), Validator::NAME_MAX);
        $company = Validator::cap((string) ($post['company'] ?? ''), Validator::COMPANY_MAX);
        $phoneRaw = trim((string) ($post['phone'] ?? ''));
        $email = Validator::cap((string) ($post['email'] ?? ''), Validator::EMAIL_MAX);
        $location = Validator::cap((string) ($post['location'] ?? ''), Validator::LOCATION_MAX);
        $service = trim((string) ($post['service'] ?? ($post['planType'] ?? '')));
        $package = Validator::cap((string) ($post['packageSelected'] ?? ($post['package'] ?? $service)), Validator::PACKAGE_MAX);
        $message = Validator::cap((string) ($post['message'] ?? ''), Validator::MESSAGE_MAX);
        $gps = Validator::cap((string) ($post['gpsLocation'] ?? ''), Validator::GPS_MAX);

        // ── Validate ──
        $errors = [];
        if ($name === '' || mb_strlen($name) < 2) {
            $errors['name'] = 'Please enter your name.';
        }
        $phoneCheck = Validator::validateTzPhone($phoneRaw);
        if (!$phoneCheck['valid']) {
            $errors['phone'] = $phoneCheck['error'];
        }
        if ($email !== '' && !Validator::validateEmail($email, false)) {
            $errors['email'] = 'Enter a valid email or leave it blank.';
        }
        if ($service === '') {
            $errors['service'] = 'Choose a service / plan type.';
        } elseif (!Validator::validPlanType($service) && !$this->serviceSlugExists($service)) {
            $errors['service'] = 'Invalid plan type.';
        }
        if ($errors !== []) {
            return ['status' => 400, 'result' => ['error' => 'Validation failed.', 'errors' => $errors]];
        }
        $phone = (string) $phoneCheck['normalized'];

        // ── Contract upload (optional, 5MB + magic bytes) ──
        $contractBase = null;
        $contractMime = null;
        if (isset($files['contract']) && is_array($files['contract']) && (int) ($files['contract']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            $check = Validator::validateContractFile($files['contract']);
            if (!$check['ok']) {
                return ['status' => 400, 'result' => ['error' => (string) $check['error']]];
            }
            $contractMime = (string) $check['mime'];
            try {
                $contractBase = $this->storeContract($files['contract'], (string) $check['ext']);
            } catch (Throwable $e) {
                error_log('[MEMA][Lead] contract store failed: ' . Validator::logErrorInfo($e));
                return ['status' => 500, 'result' => ['error' => 'Could not store the contract file.']];
            }
        }

        if (!$this->db instanceof PDO) {
            error_log('[MEMA][Lead] save failed for ' . Validator::maskPhone($phone) . ': DB unavailable');
            return ['status' => 500, 'result' => ['error' => 'We could not save your request just now. Please contact us and we will help manually.']];
        }

        // ── Resolve service_id (slug → id, nullable) ──
        $serviceId = $this->resolveServiceId($service);
        $serviceLabel = $this->resolveServiceName($service, $serviceId);

        // ── PDO transaction: leads + service_requests (never partial) ──
        try {
            $ids = $this->persist($name, $phone, $email, $company, $location, $package, $message, $gps, $serviceId, $serviceLabel, $contractBase, $contractMime);
        } catch (Throwable $e) {
            error_log('[MEMA][Lead] save failed for ' . Validator::maskPhone($phone) . ': ' . Validator::logErrorInfo($e));
            return ['status' => 500, 'result' => ['error' => 'We could not save your request just now. Please contact us and we will help manually.']];
        }

        // ── T11 CRM pipeline (best-effort, never breaks the 201) ──
        $this->syncCrm([
            'lead_id' => $ids['leadId'],
            'request_id' => $ids['requestId'],
            'name' => $name, 'phone' => $phone, 'email' => $email,
            'company' => $company, 'location' => $location,
            'package' => $package, 'message' => $message,
            'service_id' => $serviceId, 'service_label' => $serviceLabel,
            'source' => 'WEBSITE', 'status' => 'New',
            'contract' => $contractBase,
        ]);

        // ── Auto-mail receipt to info@mema.co.tz (post-commit, best-effort, never in tx) ──
        $this->sendLeadMails($ids, $name, $phone, $email, $company, $location, $package, $message, $service, $serviceLabel);

        return ['status' => 201, 'result' => [
            'id' => $ids['leadId'],
            'serviceRequestId' => $ids['requestId'],
            'name' => $name,
            'phone' => $phone,
            'planType' => mb_substr($service, 0, Validator::PLAN_TYPE_MAX),
            'packageSelected' => $package !== '' ? $package : null,
            'location' => $location !== '' ? $location : null,
            'contractMimeType' => $contractMime,
            'message' => 'Asante! We received your request and will call you back within 1 business day.',
        ]];
    }

    /**
     * Web (PRG) wrapper for classic form POSTs: renders or redirects.
     * @param array<string,mixed> $post
     * @param array<string,mixed> $files
     */
    public function captureWeb(array $post, array $files = [], string $redirectTo = '/request-service?sent=1'): void
    {
        $out = $this->capture($post, $files);
        if ($out['status'] === 201) {
            if (function_exists('mema_redirect') && function_exists('mema_url')) {
                \mema_redirect(\mema_url($redirectTo), 303);
            }
            http_response_code(303);
            header('Location: ' . $redirectTo, true, 303);
            exit;
        }
        $code = $out['status'] === 429 ? 429 : ($out['status'] === 419 ? 419 : ($out['status'] >= 500 ? 500 : 422));
        $errors = $out['result']['errors'] ?? ['Form' => (string) ($out['result']['error'] ?? 'Could not save.')];
        if (function_exists('mema_view')) {
            \mema_view('request-service', [
                'title' => 'Request a service', 'active' => '/request-service',
                'canonical' => '/request-service', 'sent' => false,
                'errors' => $errors, 'old' => $post,
            ], $code);
            exit;
        }
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($out['result']);
        exit;
    }

    /** Latest 50 leads (contract content omitted). */
    public function list(int $limit = 50): array
    {
        $limit = max(1, min($limit, 50));
        if (!$this->db instanceof PDO) {
            return [];
        }
        try {
            $st = $this->db->prepare(
                'SELECT l.`id`, l.`name`, l.`phone`, l.`email`, l.`company`, l.`location`,'
                . ' l.`package`, l.`message`, l.`source`, l.`status`, l.`service_id`,'
                . ' s.`slug` AS service_slug, s.`name` AS service_name,'
                . ' l.`created_at`, l.`updated_at`'
                . ' FROM `leads` l LEFT JOIN `services` s ON s.`id` = l.`service_id`'
                . ' ORDER BY l.`created_at` DESC, l.`id` DESC LIMIT ' . $limit
            );
            $st->execute();
            return $st->fetchAll() ?: [];
        } catch (Throwable $e) {
            error_log('[MEMA][Lead] list failed: ' . Validator::logErrorInfo($e));
            return [];
        }
    }

    // ── Persistence (PDO tx) ───────────────────────────────────

    /**
     * @return array{leadId:int,requestId:int}
     * @throws \Throwable
     */
    private function persist(string $name, string $phone, string $email, string $company, string $location, string $package, string $message, string $gps, ?int $serviceId, string $serviceLabel, ?string $contractBase, ?string $contractMime): array
    {
        $db = $this->db;
        assert($db instanceof PDO);
        $db->beginTransaction();
        try {
            // 1) service_requests row.
            $reqMsg = trim(($company !== '' ? 'Company: ' . $company . "\n" : '')
                . ($gps !== '' ? 'GPS: ' . $gps . "\n" : '')
                . ($contractBase !== null ? 'Contract: ' . $contractBase . "\n" : '')
                . $message);
            $st = $db->prepare(
                'INSERT INTO `service_requests` (`name`,`phone`,`email`,`service_id`,`location`,`message`,`status`)'
                . ' VALUES (:name,:phone,:email,:service_id,:location,:message,\'New\')'
            );
            $st->execute([
                'name' => $name, 'phone' => $phone,
                'email' => $email !== '' ? $email : null,
                'service_id' => $serviceId,
                'location' => $location !== '' ? $location : null,
                'message' => $reqMsg !== '' ? mb_substr($reqMsg, 0, 5000) : null,
            ]);
            $requestId = (int) $db->lastInsertId();

            // 2) mirror to leads (source WEBSITE, status New).
            $leadMsg = $message !== '' ? $message : ('Service request: ' . $serviceLabel);
            if ($contractBase !== null) {
                $leadMsg .= "\nContract: " . $contractBase;
            }
            $st = $db->prepare(
                'INSERT INTO `leads` (`name`,`phone`,`email`,`company`,`location`,`package`,`message`,`source`,`status`,`service_id`)'
                . ' VALUES (:name,:phone,:email,:company,:location,:package,:message,\'WEBSITE\',\'New\',:service_id)'
            );
            $st->execute([
                'name' => $name, 'phone' => $phone,
                'email' => $email !== '' ? $email : null,
                'company' => $company !== '' ? $company : null,
                'location' => $location !== '' ? $location : null,
                'package' => $package !== '' ? $package : $serviceLabel,
                'message' => mb_substr($leadMsg, 0, 5000),
                'service_id' => $serviceId,
            ]);
            $leadId = (int) $db->lastInsertId();

            // 3) media row for the contract (basename only, never inline blob).
            if ($contractBase !== null) {
                try {
                    $mst = $db->prepare(
                        'INSERT INTO `media` (`file_path`,`file_name`,`mime_type`,`size_bytes`) VALUES (:p,:n,:m,:s)'
                    );
                    $mst->execute([
                        'p' => 'storage/uploads/' . $contractBase,
                        'n' => $contractBase, 'm' => $contractMime, 's' => null,
                    ]);
                } catch (Throwable $ignored) {
                    // media table optional — lead/request already saved.
                }
            }
            $db->commit();
            return ['leadId' => $leadId, 'requestId' => $requestId];
        } catch (Throwable $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            throw $e;
        }
    }

    // ── Service helpers ────────────────────────────────────────

    private function resolveServiceId(string $slug): ?int
    {
        if (!$this->db instanceof PDO || trim($slug) === '') {
            return null;
        }
        try {
            $st = $this->db->prepare('SELECT `id` FROM `services` WHERE `slug` = :s LIMIT 1');
            $st->execute(['s' => $slug]);
            $row = $st->fetch();
            return is_array($row) && isset($row['id']) ? (int) $row['id'] : null;
        } catch (Throwable $e) {
            return null;
        }
    }

    private function resolveServiceName(string $slug, ?int $id): string
    {
        if ($id !== null && $this->db instanceof PDO) {
            try {
                $st = $this->db->prepare('SELECT `name` FROM `services` WHERE `id` = :id LIMIT 1');
                $st->execute(['id' => $id]);
                $row = $st->fetch();
                if (is_array($row) && ($row['name'] ?? '') !== '') {
                    return (string) $row['name'];
                }
            } catch (Throwable $ignored) {
            }
        }
        return $slug;
    }

    private function serviceSlugExists(string $slug): bool
    {
        return $this->resolveServiceId($slug) !== null;
    }

    /**
     * T11: push the saved lead into the CRM pipeline (customer link +
     * legacy dual-write when configured). Best-effort only: any failure
     * is logged + file-queued by the pipeline; the web 201 is unaffected.
     * @param array<string,mixed> $payload
     */
    private function syncCrm(array $payload): void
    {
        try {
            if (!class_exists(CrmPipeline::class)) {
                $file = dirname(__DIR__) . '/CRM/CrmPipeline.php';
                if (is_file($file)) {
                    require_once $file;
                }
            }
            if (!class_exists(CrmPipeline::class)) {
                return;
            }
            $crmConfig = $this->config['CRM'] ?? null;
            if (!is_array($crmConfig)) {
                $crmFile = dirname(__DIR__, 2) . '/config/crm.php';
                $crmConfig = is_file($crmFile) ? (require $crmFile) : [];
                if (!is_array($crmConfig)) {
                    $crmConfig = [];
                }
            }
            $pipeline = new CrmPipeline($this->db, $crmConfig);
            $out = $pipeline->sync($payload);
            if (!($out['ok'] ?? false) && ($out['queued'] ?? false)) {
                error_log('[MEMA][Lead] CRM pipeline queued lead #' . (int) ($payload['lead_id'] ?? 0));
            }
        } catch (Throwable $e) {
            error_log('[MEMA][Lead] CRM pipeline failed: ' . $e->getMessage());
        }
    }

    /**
     * Auto-mail receipt to info@mema.co.tz + customer thank-you copy.
     * Post-commit, best-effort, log-only. Never throws.
     * @param array{leadId:int,requestId:int} $ids
     */
    private function sendLeadMails(array $ids, string $name, string $phone, string $email, string $company, string $location, string $package, string $message, string $service, string $serviceLabel): void
    {
        try {
            if (!class_exists(Mailer::class)) {
                $f = dirname(__DIR__) . '/Mail/Mailer.php';
                if (is_file($f)) {
                    require_once $f;
                }
            }
            if (!class_exists(Mailer::class)) {
                return;
            }
            $esc = static fn(string $v): string => htmlspecialchars($v, ENT_QUOTES, 'UTF-8');
            $subject = 'New Lead — ' . mb_substr($name, 0, 60) . ' — ' . mb_substr($serviceLabel !== '' ? $serviceLabel : $service, 0, 60);
            $html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;">'
                . '<h2 style="margin:0 0 8px;">New lead #' . (int) ($ids['leadId'] ?? 0) . '</h2>'
                . '<table style="border-collapse:collapse;margin:0 0 12px;">'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Name</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $esc($name) . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Phone</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $esc($phone) . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Email</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $esc($email !== '' ? $email : '—') . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Company</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $esc($company !== '' ? $company : '—') . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Location</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $esc($location !== '' ? $location : '—') . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Service</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $esc($serviceLabel !== '' ? $serviceLabel : $service) . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Package</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . $esc($package !== '' ? $package : '—') . '</td></tr>'
                . '<tr><td style="padding:4px 8px;border:1px solid #ddd;"><b>Request #</b></td><td style="padding:4px 8px;border:1px solid #ddd;">' . (int) ($ids['requestId'] ?? 0) . '</td></tr>'
                . '</table>'
                . ($message !== '' ? '<p style="margin:0 0 8px;"><b>Message:</b><br>' . nl2br($esc($message)) . '</p>' : '')
                . '<p style="margin:0;color:#666;font-size:12px;">Source: WEBSITE · Status: New</p>'
                . '</div>';
            $inbox = Mailer::shopInbox(isset($this->config['CONTACT_EMAIL']) && is_string($this->config['CONTACT_EMAIL']) ? $this->config['CONTACT_EMAIL'] : null);
            $replyTo = ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) ? $email : null;
            Mailer::send($inbox, $subject, $html, $replyTo, $name !== '' ? $name : null);

            if ($replyTo !== null) {
                $thanks = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;">'
                    . '<p>Asante ' . $esc($name) . '!</p>'
                    . '<p>We received your request for <b>' . $esc($serviceLabel !== '' ? $serviceLabel : $service) . '</b>'
                    . ' and will call you back within 1 business day.</p>'
                    . '<p style="color:#666;font-size:12px;">MEMA Holdings — Vodacom Business Partner<br>info@mema.co.tz · +255655210316</p>'
                    . '</div>';
                Mailer::send($replyTo, 'Asante! We received your request — MEMA Holdings', $thanks, $inbox, 'MEMA Holdings');
            }
        } catch (Throwable $e) {
            error_log('[MEMA][Lead] automail failed: ' . Validator::logErrorInfo($e));
        }
    }

    /** Store a validated contract outside the webroot (random name, 0644). */
    private function storeContract(array $file, string $ext): string
    {
        if (function_exists('mema_upload_store')) {
            return \mema_upload_store($file, $ext);
        }
        $root = defined('MEMA_ROOT') ? (string) MEMA_ROOT : dirname(__DIR__, 2);
        $dir = $root . '/storage/uploads';
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        $name = bin2hex(random_bytes(16)) . '.' . $ext;
        $dest = $dir . '/' . $name;
        $tmp = (string) ($file['tmp_name'] ?? '');
        $moved = is_uploaded_file($tmp) ? move_uploaded_file($tmp, $dest) : copy($tmp, $dest);
        if (!$moved) {
            throw new \RuntimeException('Could not store upload.');
        }
        @chmod($dest, 0644);
        return $name;
    }
}
