<?php
/**
 * MEMA Holdings — Mailer (auto-mail receipt to info@mema.co.tz).
 * Vanilla PHP, no framework. PHPMailer when available, else mail() fallback.
 *
 * - SMTP via env: SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS /
 *   SMTP_SECURE (alias SMTP_ENCRYPTION) — empty host = mail() fallback.
 * - From: SMTP_FROM (default noreply@mema.co.tz). Reply-To: customer email.
 * - isHTML true + AltBody always. SMTP timeout 10s.
 * - NEVER throws: all failures return false + error_log only.
 */

declare(strict_types=1);

namespace Mema\Mail;

use Throwable;

class Mailer
{
    public const SHOP_INBOX = 'info@mema.co.tz';
    public const DEFAULT_FROM = 'noreply@mema.co.tz';
    public const TIMEOUT_SEC = 10;

    /**
     * Resolve shop inbox: explicit override → CONTACT_EMAIL env → constant.
     */
    public static function shopInbox(?string $override = null): string
    {
        if ($override !== null && filter_var(trim($override), FILTER_VALIDATE_EMAIL)) {
            return trim($override);
        }
        $env = self::env('CONTACT_EMAIL', '');
        if ($env !== '' && filter_var($env, FILTER_VALIDATE_EMAIL)) {
            return $env;
        }
        return self::SHOP_INBOX;
    }

    /**
     * Send one HTML email (with plain-text AltBody). Never throws.
     *
     * @return bool true on accepted-for-delivery, false on failure/disabled
     */
    public static function send(
        string $to,
        string $subject,
        string $htmlBody,
        ?string $replyTo = null,
        ?string $replyName = null,
        ?string $textAlt = null
    ): bool {
        try {
            $to = trim($to);
            if ($to === '' || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
                error_log('[MEMA][Mail] skip: invalid recipient');
                return false;
            }
            $subject = trim($subject) !== '' ? mb_substr(trim($subject), 0, 200) : '(no subject)';
            if (trim(strip_tags($htmlBody)) === '' && trim((string) $textAlt) === '') {
                error_log('[MEMA][Mail] skip: empty body');
                return false;
            }
            $alt = $textAlt !== null && trim($textAlt) !== ''
                ? mb_substr(trim($textAlt), 0, 10000)
                : mb_substr(trim(html_entity_decode(strip_tags(
                    (string) preg_replace('/<(br|p|li|tr)[^>]*>/i', "\n\$0", $htmlBody)
                ), ENT_QUOTES, 'UTF-8')), 0, 10000);

            $from = self::env('SMTP_FROM', '');
            if ($from === '' || !filter_var($from, FILTER_VALIDATE_EMAIL)) {
                $from = self::DEFAULT_FROM;
            }
            $fromName = self::env('SMTP_FROM_NAME', 'MEMA Holdings');
            $host = self::env('SMTP_HOST', '');
            $port = (int) self::env('SMTP_PORT', '587');
            if ($port <= 0) {
                $port = 587;
            }
            $user = self::env('SMTP_USER', '');
            $pass = self::env('SMTP_PASS', '');
            $secure = strtolower(self::env('SMTP_SECURE', self::env('SMTP_ENCRYPTION', 'tls')));
            if ($secure === 'none' || $secure === 'false' || $secure === '0') {
                $secure = '';
            }

            $cleanReply = null;
            if ($replyTo !== null && trim($replyTo) !== '' && filter_var(trim($replyTo), FILTER_VALIDATE_EMAIL)) {
                $cleanReply = trim($replyTo);
            }

            // ── Path A: PHPMailer + SMTP (preferred when configured) ──
            if ($host !== '' && class_exists('PHPMailer\\PHPMailer\\PHPMailer')) {
                return self::sendViaPhpMailer(
                    $to,
                    $subject,
                    $htmlBody,
                    $alt,
                    $from,
                    $fromName,
                    $cleanReply,
                    $replyName,
                    $host,
                    $port,
                    $user,
                    $pass,
                    $secure
                );
            }

            // ── Path B: mail() fallback (multipart/alternative) ──
            return self::sendViaMailFn($to, $subject, $htmlBody, $alt, $from, $fromName, $cleanReply, $replyName);
        } catch (Throwable $e) {
            error_log('[MEMA][Mail] send failed: ' . mb_substr(get_class($e) . ': ' . $e->getMessage(), 0, 300));
            return false;
        }
    }

    /**
     * @return bool
     */
    private static function sendViaPhpMailer(
        string $to,
        string $subject,
        string $html,
        string $alt,
        string $from,
        string $fromName,
        ?string $replyTo,
        ?string $replyName,
        string $host,
        int $port,
        string $user,
        string $pass,
        string $secure
    ): bool {
        try {
            /** @var object $mail */
            $mail = new \PHPMailer\PHPMailer\PHPMailer(true);
            $mail->isSMTP();
            $mail->Host = $host;
            $mail->Port = $port;
            $mail->Timeout = self::TIMEOUT_SEC;
            // PHPMailer 6.x: Timelimit guards SMTP get-lines; keep equal.
            if (property_exists($mail, 'Timelimit')) {
                $mail->Timelimit = self::TIMEOUT_SEC;
            }
            $mail->CharSet = 'UTF-8';
            if ($user !== '') {
                $mail->SMTPAuth = true;
                $mail->Username = $user;
                $mail->Password = $pass;
            } else {
                $mail->SMTPAuth = false;
            }
            if ($secure === 'ssl') {
                $mail->SMTPSecure = 'ssl';
            } elseif ($secure === 'tls' || $secure === 'starttls') {
                $mail->SMTPSecure = 'tls';
            } else {
                $mail->SMTPSecure = '';
                $mail->SMTPAutoTLS = false;
            }
            $mail->setFrom($from, mb_substr($fromName, 0, 80));
            $mail->addAddress($to);
            if ($replyTo !== null) {
                $mail->addReplyTo($replyTo, mb_substr((string) ($replyName ?? $replyTo), 0, 80));
            }
            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body = $html;
            $mail->AltBody = $alt;
            $ok = $mail->send();
            if (!$ok) {
                error_log('[MEMA][Mail] phpmailer failed to ' . $to . ': ' . mb_substr((string) $mail->ErrorInfo, 0, 300));
            }
            return (bool) $ok;
        } catch (Throwable $e) {
            error_log('[MEMA][Mail] phpmailer exception: ' . mb_substr(get_class($e) . ': ' . $e->getMessage(), 0, 300));
            return false;
        }
    }

    private static function sendViaMailFn(
        string $to,
        string $subject,
        string $html,
        string $alt,
        string $from,
        string $fromName,
        ?string $replyTo,
        ?string $replyName
    ): bool {
        try {
            $boundary = 'mema_' . bin2hex(random_bytes(12));
            $safeFrom = str_replace(["\r", "\n"], '', $from);
            $safeName = str_replace(["\r", "\n", '"'], '', mb_substr($fromName, 0, 80));
            $headers = [];
            $headers[] = 'From: "' . addslashes($safeName) . '" <' . $safeFrom . '>';
            if ($replyTo !== null) {
                $safeReply = str_replace(["\r", "\n"], '', $replyTo);
                $headers[] = 'Reply-To: ' . $safeReply;
            }
            $headers[] = 'MIME-Version: 1.0';
            $headers[] = 'Content-Type: multipart/alternative; boundary="' . $boundary . '"';
            $headers[] = 'X-Mailer: MEMA-Mailer';
            $body = '--' . $boundary . "\r\n"
                . "Content-Type: text/plain; charset=UTF-8\r\n"
                . "Content-Transfer-Encoding: 8bit\r\n\r\n"
                . $alt . "\r\n\r\n"
                . '--' . $boundary . "\r\n"
                . "Content-Type: text/html; charset=UTF-8\r\n"
                . "Content-Transfer-Encoding: 8bit\r\n\r\n"
                . $html . "\r\n\r\n"
                . '--' . $boundary . '--';
            $safeSubject = str_replace(["\r", "\n"], '', $subject);
            $ok = @mail($to, $safeSubject, $body, implode("\r\n", $headers));
            if (!$ok) {
                error_log('[MEMA][Mail] mail() fallback failed to ' . $to);
            }
            return (bool) $ok;
        } catch (Throwable $e) {
            error_log('[MEMA][Mail] mail() exception: ' . mb_substr(get_class($e) . ': ' . $e->getMessage(), 0, 300));
            return false;
        }
    }

    private static function env(string $key, string $default = ''): string
    {
        $v = getenv($key);
        if ($v !== false && trim((string) $v) !== '') {
            return trim((string) $v);
        }
        if (isset($_ENV[$key]) && trim((string) $_ENV[$key]) !== '') {
            return trim((string) $_ENV[$key]);
        }
        if (isset($_SERVER[$key]) && trim((string) $_SERVER[$key]) !== '') {
            return trim((string) $_SERVER[$key]);
        }
        return $default;
    }
}
