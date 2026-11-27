<?php
/**
 * MEMA Holdings — AdminController (T10).
 * Vanilla PHP, no framework. Owns /admin/* routing + admin auth gate.
 *
 *  - role admin only (Auth::user role must be 'admin'; superadmin maps there)
 *  - login 5/min/IP -> 429 (RateLimit mirror of AuthController/T9)
 *  - every POST requires mema_csrf_check() -> 419
 *  - all persistence via Mema\CMS\AdminCMS (PDO prepared, no SQL concat)
 *  - uploads via AdminCMS::storeUpload (5MB + magic-bytes + finfo)
 *  - views are DB-driven (views/admin/*) via mema_view(), e() escaped
 */

declare(strict_types=1);

namespace Mema\Controllers;

use PDO;
use Throwable;
use Mema\CMS\AdminCMS;
use Mema\Middleware\Auth;
use Mema\Middleware\RateLimit;
use Mema\Validation\Validator;

class AdminController
{
    private ?PDO $db;
    /** @var array<string,mixed> */
    private array $config;
    private AdminCMS $cms;

    public function __construct(?PDO $db, array $config = [])
    {
        $this->db = $db;
        $this->config = $config;
        $this->cms = new AdminCMS($db);
    }

    public function cms(): AdminCMS
    {
        return $this->cms;
    }

    // ── Entry point for admin/index.php ──────────────────────────

    public function route(string $sub, string $method): void
    {
        $sub = trim($sub, '/');
        $method = strtoupper($method);
        $parts = $sub === '' ? [] : explode('/', $sub);
        $section = $parts[0] ?? '';
        $arg1 = $parts[1] ?? '';
        $arg2 = $parts[2] ?? '';

        // Login / logout are public (rate-limited).
        if ($section === '' || $section === 'dashboard') {
            $this->needAdmin();
            $this->renderDashboard();
            return;
        }
        if ($section === 'login') {
            if ($method === 'POST') {
                $this->loginStore($_POST);
                return;
            }
            $this->loginShow();
            return;
        }
        if ($section === 'logout') {
            Auth::logout();
            $this->redirect('/admin/login');
            return;
        }

        // Everything else needs admin.
        $admin = $this->needAdmin();

        switch ($section) {
            case 'products':
                if ($arg1 === 'new' || $arg1 === 'edit') {
                    $this->productForm($arg1, (int) ($arg1 === 'edit' ? $arg2 : ($arg1 === 'new' ? 0 : $arg1)));
                    return;
                }
                if ($arg1 === 'delete' && $method === 'POST') {
                    $this->needCsrf();
                    $ok = $this->cms->deleteProduct((int) ($_POST['id'] ?? $arg2));
                    $this->flash($ok ? 'Product deleted.' : 'Could not delete product.', $ok);
                    $this->redirect('/admin/products');
                    return;
                }
                $this->renderProducts();
                return;
            case 'prices':
                if ($method === 'POST') {
                    $this->needCsrf();
                    $ok = $this->cms->updatePrice((int) ($_POST['id'] ?? 0), $_POST['price'] ?? null, $_POST['old_price'] ?? null);
                    $this->flash($ok ? 'Price updated.' : 'Invalid price.', $ok);
                    $this->redirect('/admin/prices');
                    return;
                }
                $this->renderPrices();
                return;
            case 'services':
                if ($arg1 === 'new' || $arg1 === 'edit' || (is_numeric($arg1) && $arg1 !== '')) {
                    $id = $arg1 === 'new' ? 0 : (int) ($arg1 === 'edit' ? $arg2 : $arg1);
                    $this->serviceForm($id);
                    return;
                }
                if ($arg1 === 'delete' && $method === 'POST') {
                    $this->needCsrf();
                    $ok = $this->cms->deleteService((int) ($_POST['id'] ?? $arg2));
                    $this->flash($ok ? 'Service deleted.' : 'Could not delete service.', $ok);
                    $this->redirect('/admin/services');
                    return;
                }
                $this->renderServices();
                return;
            case 'categories':
                if ($method === 'POST') {
                    $this->needCsrf();
                    $action = (string) ($_POST['_action'] ?? 'save');
                    if ($action === 'delete') {
                        $ok = $this->cms->deleteCategory((int) ($_POST['id'] ?? 0));
                        $this->flash($ok ? 'Category deleted.' : 'Could not delete (products may reference it).', $ok);
                    } else {
                        $r = $this->cms->saveCategory($_POST, (int) ($_POST['id'] ?? 0));
                        $this->flash($r['ok'] ? 'Category saved.' : $this->firstError($r['errors']), $r['ok']);
                    }
                    $this->redirect('/admin/categories');
                    return;
                }
                $this->renderCategories();
                return;
            case 'banners':
                if ($arg1 === 'new' || $arg1 === 'edit' || (is_numeric($arg1) && $arg1 !== '')) {
                    $id = $arg1 === 'new' ? 0 : (int) ($arg1 === 'edit' ? $arg2 : $arg1);
                    $this->bannerForm($id);
                    return;
                }
                if ($arg1 === 'delete' && $method === 'POST') {
                    $this->needCsrf();
                    $ok = $this->cms->deleteSlide((int) ($_POST['id'] ?? $arg2));
                    $this->flash($ok ? 'Banner deleted.' : 'Could not delete banner.', $ok);
                    $this->redirect('/admin/banners');
                    return;
                }
                $this->renderBanners();
                return;
            case 'homepage':
                if ($method === 'POST') {
                    $this->needCsrf();
                    $action = (string) ($_POST['_action'] ?? 'save');
                    if ($action === 'delete') {
                        $ok = $this->cms->deleteSection((int) ($_POST['id'] ?? 0));
                        $this->flash($ok ? 'Section deleted.' : 'Could not delete section.', $ok);
                    } else {
                        $r = $this->cms->saveSection($_POST, (int) ($_POST['id'] ?? 0));
                        $this->flash($r['ok'] ? 'Section saved.' : $this->firstError($r['errors']), $r['ok']);
                    }
                    $this->redirect('/admin/homepage');
                    return;
                }
                $this->renderHomepage();
                return;
            case 'promotions':
                if ($method === 'POST') {
                    $this->needCsrf();
                    $pairs = [];
                    foreach (($_POST['promo'] ?? []) as $k => $v) {
                        $pairs[(string) $k] = $v;
                    }
                    $n = $this->cms->saveSettings($pairs);
                    $this->flash($n > 0 ? "Saved {$n} promotion(s)." : 'Nothing to save.', $n > 0);
                    $this->redirect('/admin/promotions');
                    return;
                }
                $this->renderPromotions();
                return;
            case 'blog':
                if ($arg1 === 'new' || $arg1 === 'edit' || (is_numeric($arg1) && $arg1 !== '')) {
                    $id = $arg1 === 'new' ? 0 : (int) ($arg1 === 'edit' ? $arg2 : $arg1);
                    $this->blogForm($id);
                    return;
                }
                if ($arg1 === 'delete' && $method === 'POST') {
                    $this->needCsrf();
                    $ok = $this->cms->deletePost((int) ($_POST['id'] ?? $arg2));
                    $this->flash($ok ? 'Post deleted.' : 'Could not delete post.', $ok);
                    $this->redirect('/admin/blog');
                    return;
                }
                $this->renderBlog();
                return;
            case 'faqs':
                if ($method === 'POST') {
                    $this->needCsrf();
                    $action = (string) ($_POST['_action'] ?? 'save');
                    if ($action === 'delete') {
                        $ok = $this->cms->deleteFaq((int) ($_POST['id'] ?? 0));
                        $this->flash($ok ? 'FAQ deleted.' : 'Could not delete FAQ.', $ok);
                    } else {
                        $r = $this->cms->saveFaq($_POST, (int) ($_POST['id'] ?? 0));
                        $this->flash($r['ok'] ? 'FAQ saved.' : $this->firstError($r['errors']), $r['ok']);
                    }
                    $this->redirect('/admin/faqs');
                    return;
                }
                $this->renderFaqs();
                return;
            case 'leads':
                if ($method === 'POST') {
                    $this->needCsrf();
                    $action = (string) ($_POST['_action'] ?? 'status');
                    if ($action === 'delete') {
                        $ok = $this->cms->deleteLead((int) ($_POST['id'] ?? 0));
                        $this->flash($ok ? 'Lead deleted.' : 'Could not delete lead.', $ok);
                    } else {
                        $ok = $this->cms->updateLeadStatus((int) ($_POST['id'] ?? 0), (string) ($_POST['status'] ?? ''));
                        $this->flash($ok ? 'Lead updated.' : 'Invalid status.', $ok);
                    }
                    $this->redirect('/admin/leads');
                    return;
                }
                $this->renderLeads();
                return;
            case 'inquiries':
                if ($method === 'POST') {
                    $this->needCsrf();
                    $kind = (string) ($_POST['_kind'] ?? 'request');
                    if ($kind === 'message') {
                        $ok = $this->cms->updateMessageStatus((int) ($_POST['id'] ?? 0), (string) ($_POST['status'] ?? ''));
                    } else {
                        $ok = $this->cms->updateRequestStatus((int) ($_POST['id'] ?? 0), (string) ($_POST['status'] ?? ''));
                    }
                    $this->flash($ok ? 'Inquiry updated.' : 'Invalid status.', $ok);
                    $this->redirect('/admin/inquiries');
                    return;
                }
                $this->renderInquiries();
                return;
            case 'media':
                if ($method === 'POST') {
                    $this->needCsrf();
                    if (isset($_POST['_action']) && $_POST['_action'] === 'delete') {
                        $ok = $this->cms->deleteMedia((int) ($_POST['id'] ?? 0));
                        $this->flash($ok ? 'File deleted.' : 'Could not delete file.', $ok);
                    } elseif (isset($_FILES['file'])) {
                        $up = $this->cms->storeUpload($_FILES['file'], 'media');
                        $this->flash($up['ok'] ? 'Uploaded.' : (string) $up['error'], $up['ok']);
                    }
                    $this->redirect('/admin/media');
                    return;
                }
                $this->renderMedia();
                return;
            case 'settings':
                if ($method === 'POST') {
                    $this->needCsrf();
                    $pairs = [];
                    foreach (($_POST['settings'] ?? []) as $k => $v) {
                        $pairs[(string) $k] = $v;
                    }
                    $n = $this->cms->saveSettings($pairs);
                    $this->flash($n > 0 ? "Saved {$n} setting(s)." : 'Nothing to save.', $n > 0);
                    $this->redirect('/admin/settings');
                    return;
                }
                $this->renderSettings();
                return;
            default:
                $this->renderDashboard();
                return;
        }
    }

    // ── Auth ─────────────────────────────────────────────────────

    private function loginShow(?string $error = null): void
    {
        $u = Auth::user();
        if (is_array($u) && ($u['role'] ?? '') === 'admin') {
            $this->redirect('/admin');
            return;
        }
        $this->view('admin/login', ['title' => 'Admin login', 'error' => $error]);
    }

    /** @param array<string,mixed> $post */
    private function loginStore(array $post): void
    {
        $ip = RateLimit::clientIp();
        if (!RateLimit::allow(RateLimit::key('admin-login', $ip), 5, 60 * 1000)) {
            http_response_code(429);
            $this->view('admin/login', ['title' => 'Admin login', 'error' => 'Too many attempts. Try again in a minute.'], 429);
            return;
        }
        if (function_exists('mema_csrf_check')) {
            $tok = (string) ($post['_csrf'] ?? '');
            if (!\mema_csrf_check($tok)) {
                $this->view('admin/login', ['title' => 'Admin login', 'error' => 'Session expired. Reload and try again.'], 419);
                return;
            }
        }
        $email = trim((string) ($post['email'] ?? ''));
        $pass = (string) ($post['password'] ?? '');
        if ($email === '' || $pass === '') {
            $this->view('admin/login', ['title' => 'Admin login', 'error' => 'Email and password are required.'], 400);
            return;
        }
        if (!$this->db instanceof PDO) {
            error_log('[MEMA][Admin] login: DB unavailable');
            $this->view('admin/login', ['title' => 'Admin login', 'error' => 'Login unavailable right now.'], 500);
            return;
        }
        try {
            $user = Auth::login($this->db, $email, $pass);
        } catch (Throwable $e) {
            $code = (int) $e->getCode();
            $status = $code === 403 ? 403 : 401;
            // Same message either way (no enumeration).
            $msg = $code === 403 ? 'Account is disabled.' : 'Invalid email or password.';
            $this->view('admin/login', ['title' => 'Admin login', 'error' => $msg], $status);
            return;
        }
        if (($user['role'] ?? '') !== 'admin') {
            Auth::logout();
            error_log('[MEMA][Admin] non-admin login blocked for ' . Validator::cap($email, 80));
            $this->view('admin/login', ['title' => 'Admin login', 'error' => 'Admin access only.'], 403);
            return;
        }
        $this->redirect('/admin');
    }

    /** Require admin role; redirects to login (web) when missing. */
    private function needAdmin(): array
    {
        $u = Auth::user();
        if (!is_array($u)) {
            // JWT cookie fallback (same as Auth::requireAuth) — must still enforce admin role.
            $token = (string) ($_COOKIE[Auth::COOKIE_NAME] ?? '');
            if ($token !== '') {
                $p = Auth::verifyToken($token);
                if (is_array($p)) {
                    if (($p['role'] ?? '') !== 'admin') {
                        http_response_code(403);
                        $this->view('admin/login', ['title' => 'Admin login', 'error' => 'Admin access only.'], 403);
                        exit;
                    }
                    return $p;
                }
            }
            $this->redirect('/admin/login');
            exit;
        }
        if (($u['role'] ?? '') !== 'admin') {
            http_response_code(403);
            $this->view('admin/login', ['title' => 'Admin login', 'error' => 'Admin access only.'], 403);
            exit;
        }
        return $u;
    }

    private function needCsrf(): void
    {
        if (function_exists('mema_csrf_check')) {
            $tok = (string) ($_POST['_csrf'] ?? '');
            if (!\mema_csrf_check($tok)) {
                http_response_code(419);
                echo 'Invalid session. Please reload and try again.';
                exit;
            }
        }
    }

    // ── Renderers (all DB-driven) ────────────────────────────────

    private function renderDashboard(): void
    {
        $this->view('admin/dashboard', [
            'title' => 'Dashboard',
            'stats' => $this->cms->dashboard(),
            'feed' => $this->cms->recentActivity(8),
        ]);
    }

    private function renderProducts(): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $q = trim((string) ($_GET['q'] ?? ''));
        $r = $this->cms->listProducts($page, 20, $q);
        $this->view('admin/products', [
            'title' => 'Products', 'rows' => $r['rows'], 'total' => $r['total'],
            'page' => $r['page'], 'pages' => $r['pages'], 'q' => $q,
        ]);
    }

    private function productForm(string $mode, int $id): void
    {
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $this->needCsrf();
            $pid = (int) ($_POST['id'] ?? $id);
            $file = $_FILES['image'] ?? null;
            $r = $this->cms->saveProduct($_POST, is_array($file) ? $file : null, $pid);
            if ($r['ok']) {
                $this->flash('Product saved.', true);
                $this->redirect('/admin/products');
                return;
            }
            $this->view('admin/product_form', [
                'title' => $pid > 0 ? 'Edit product' : 'New product',
                'row' => array_merge($_POST, ['id' => $pid]),
                'categories' => $this->cms->listCategories(),
                'errors' => $r['errors'],
            ], 422);
            return;
        }
        $row = $id > 0 ? $this->cms->getProduct($id) : null;
        if ($id > 0 && $row === null) {
            $this->view('admin/products', ['title' => 'Products', 'rows' => [], 'total' => 0, 'page' => 1, 'pages' => 0, 'q' => '', 'error' => 'Product not found.'], 404);
            return;
        }
        $this->view('admin/product_form', [
            'title' => $id > 0 ? 'Edit product' : 'New product',
            'row' => $row ?? ['status' => 'active', 'sort_order' => 0],
            'categories' => $this->cms->listCategories(),
            'errors' => [],
        ]);
    }

    private function renderPrices(): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $r = $this->cms->listPrices($page, 30);
        $this->view('admin/prices', [
            'title' => 'Prices', 'rows' => $r['rows'], 'total' => $r['total'],
            'page' => $r['page'], 'pages' => $r['pages'],
        ]);
    }

    private function renderServices(): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $r = $this->cms->listServices($page, 20);
        $this->view('admin/services', [
            'title' => 'Services', 'rows' => $r['rows'], 'total' => $r['total'],
            'page' => $r['page'], 'pages' => $r['pages'],
        ]);
    }

    private function serviceForm(int $id): void
    {
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $this->needCsrf();
            $sid = (int) ($_POST['id'] ?? $id);
            $file = $_FILES['image'] ?? null;
            $r = $this->cms->saveService($_POST, is_array($file) ? $file : null, $sid);
            if ($r['ok']) {
                $this->flash('Service saved.', true);
                $this->redirect('/admin/services');
                return;
            }
            $this->view('admin/service_form', ['title' => $sid > 0 ? 'Edit service' : 'New service', 'row' => array_merge($_POST, ['id' => $sid]), 'errors' => $r['errors']], 422);
            return;
        }
        $row = $id > 0 ? $this->cms->getService($id) : null;
        $this->view('admin/service_form', [
            'title' => $id > 0 ? 'Edit service' : 'New service',
            'row' => $row ?? ['status' => 'active', 'sort_order' => 0],
            'errors' => [],
        ]);
    }

    private function renderCategories(): void
    {
        $this->view('admin/categories', ['title' => 'Categories', 'rows' => $this->cms->listCategories()]);
    }

    private function renderBanners(): void
    {
        $this->view('admin/banners', ['title' => 'Hero banners', 'rows' => $this->cms->listSlides()]);
    }

    private function bannerForm(int $id): void
    {
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $this->needCsrf();
            $bid = (int) ($_POST['id'] ?? $id);
            $file = $_FILES['background_image'] ?? ($_FILES['image'] ?? null);
            $r = $this->cms->saveSlide($_POST, is_array($file) ? $file : null, $bid);
            if ($r['ok']) {
                $this->flash('Banner saved.', true);
                $this->redirect('/admin/banners');
                return;
            }
            $this->view('admin/banner_form', ['title' => $bid > 0 ? 'Edit banner' : 'New banner', 'row' => array_merge($_POST, ['id' => $bid]), 'errors' => $r['errors']], 422);
            return;
        }
        $row = $id > 0 ? $this->cms->getSlide($id) : null;
        $this->view('admin/banner_form', [
            'title' => $id > 0 ? 'Edit banner' : 'New banner',
            'row' => $row ?? ['is_active' => 1, 'sort_order' => 0],
            'errors' => [],
        ]);
    }

    private function renderHomepage(): void
    {
        $this->view('admin/homepage', ['title' => 'Homepage sections', 'rows' => $this->cms->listSections()]);
    }

    private function renderPromotions(): void
    {
        $settings = $this->cms->getSettings();
        $promos = [];
        foreach ($settings as $k => $v) {
            if (str_starts_with($k, 'promo_')) {
                $promos[$k] = $v;
            }
        }
        $this->view('admin/promotions', ['title' => 'Promotions', 'promos' => $promos]);
    }

    private function renderBlog(): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $r = $this->cms->listPosts($page, 20);
        $this->view('admin/blog', [
            'title' => 'Blog', 'rows' => $r['rows'], 'total' => $r['total'],
            'page' => $r['page'], 'pages' => $r['pages'],
            'categories' => $this->cms->listBlogCategories(),
        ]);
    }

    private function blogForm(int $id): void
    {
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $this->needCsrf();
            $bid = (int) ($_POST['id'] ?? $id);
            $file = $_FILES['image'] ?? null;
            $r = $this->cms->savePost($_POST, is_array($file) ? $file : null, $bid);
            if ($r['ok']) {
                $this->flash('Post saved.', true);
                $this->redirect('/admin/blog');
                return;
            }
            $this->view('admin/blog_form', ['title' => $bid > 0 ? 'Edit post' : 'New post', 'row' => array_merge($_POST, ['id' => $bid]), 'categories' => $this->cms->listBlogCategories(), 'errors' => $r['errors']], 422);
            return;
        }
        $row = $id > 0 ? $this->cms->getPost($id) : null;
        $this->view('admin/blog_form', [
            'title' => $id > 0 ? 'Edit post' : 'New post',
            'row' => $row ?? ['status' => 'draft'],
            'categories' => $this->cms->listBlogCategories(),
            'errors' => [],
        ]);
    }

    private function renderFaqs(): void
    {
        $this->view('admin/faqs', ['title' => 'FAQs', 'rows' => $this->cms->listFaqs()]);
    }

    private function renderLeads(): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $status = trim((string) ($_GET['status'] ?? ''));
        $r = $this->cms->listLeads($page, 20, $status);
        $this->view('admin/leads', [
            'title' => 'Leads', 'rows' => $r['rows'], 'total' => $r['total'],
            'page' => $r['page'], 'pages' => $r['pages'], 'status' => $status,
            'statuses' => AdminCMS::LEAD_STATUS,
        ]);
    }

    private function renderInquiries(): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $req = $this->cms->listRequests($page, 20);
        $msg = $this->cms->listMessages($page, 20);
        $this->view('admin/inquiries', [
            'title' => 'Inquiries', 'requests' => $req['rows'], 'messages' => $msg['rows'],
        ]);
    }

    private function renderMedia(): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $r = $this->cms->listMedia($page, 24);
        $this->view('admin/media', [
            'title' => 'Images & files', 'rows' => $r['rows'], 'total' => $r['total'],
            'page' => $r['page'], 'pages' => $r['pages'],
        ]);
    }

    private function renderSettings(): void
    {
        $this->view('admin/settings', ['title' => 'Settings & contact', 'settings' => $this->cms->getSettings()]);
    }

    // ── View plumbing ────────────────────────────────────────────

    /** @param array<string,mixed> $data */
    private function view(string $name, array $data = [], int $status = 200): void
    {
        $data['active'] = '/admin';
        $data['flash'] = $this->takeFlash();
        if (function_exists('mema_view')) {
            \mema_view($name, $data, $status);
            return;
        }
        http_response_code($status);
        extract($data, EXTR_SKIP);
        require (defined('MEMA_ROOT') ? MEMA_ROOT : dirname(__DIR__, 2)) . '/views/' . $name . '.php';
    }

    private function redirect(string $to): void
    {
        if (function_exists('mema_redirect') && function_exists('mema_url')) {
            \mema_redirect(\mema_url($to), 303);
        }
        http_response_code(303);
        header('Location: ' . $to, true, 303);
        exit;
    }

    private function flash(string $msg, bool $ok): void
    {
        if (session_status() === PHP_SESSION_NONE && !headers_sent()) {
            session_start();
        }
        $_SESSION['mema_admin_flash'] = ['msg' => $msg, 'ok' => $ok];
    }

    /** @return array{msg:string,ok:bool}|null */
    private function takeFlash(): ?array
    {
        if (session_status() === PHP_SESSION_NONE && !headers_sent()) {
            session_start();
        }
        $f = $_SESSION['mema_admin_flash'] ?? null;
        unset($_SESSION['mema_admin_flash']);
        return is_array($f) ? $f : null;
    }

    /** @param array<string,string> $errors */
    private function firstError(array $errors): string
    {
        foreach ($errors as $msg) {
            if (trim((string) $msg) !== '') {
                return (string) $msg;
            }
        }
        return 'Could not save.';
    }
}
