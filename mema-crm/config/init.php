<?php
// Initialize the application
// SECURITY: harden session cookie before start; never expose errors in prod.
ini_set('display_errors', 0);
error_reporting(E_ALL);
ini_set('session.cookie_httponly', 1);
ini_set('session.cookie_samesite', 'Lax');
// Set secure flag when served over HTTPS (or when forwarded proto is https).
if ((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https')) {
    ini_set('session.cookie_secure', 1);
}
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// T13: session fixation/hijack guards (mirrors includes/bootstrap.php).
// Must be set before session_start() above on first load; ini_set here
// still hardens subsequent requests + documents the contract.
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
ini_set('session.use_trans_sid', '0');

// T13: CSRF token for legacy POST forms (login.php verified first).
if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

// Include database configuration
require_once 'database.php';

// Define base URL
define('BASE_URL', 'http://localhost/mema-crm');

// Define upload directories
define('UPLOAD_DIR', $_SERVER['DOCUMENT_ROOT'] . '/mema-crm/uploads/');
define('CONTRACT_UPLOAD_DIR', UPLOAD_DIR . 'contracts/');
define('KNOWLEDGE_UPLOAD_DIR', UPLOAD_DIR . 'knowledge/');

// Create upload directories if they don't exist (0755, never 0777).
// NOTE: ideally store uploads outside the webroot and serve via a download script.
if (!file_exists(UPLOAD_DIR)) {
    mkdir(UPLOAD_DIR, 0755, true);
}
if (!file_exists(CONTRACT_UPLOAD_DIR)) {
    mkdir(CONTRACT_UPLOAD_DIR, 0755, true);
}
if (!file_exists(KNOWLEDGE_UPLOAD_DIR)) {
    mkdir(KNOWLEDGE_UPLOAD_DIR, 0755, true);
}

// Helper functions
function redirect($url) {
    header("Location: " . BASE_URL . $url);
    exit();
}

function isLoggedIn() {
    return isset($_SESSION['user_id']);
}

function requireLogin() {
    if (!isLoggedIn()) {
        $_SESSION['error'] = "You must be logged in to access this page";
        redirect('/login.php');
    }
}

function getUserRole() {
    return isset($_SESSION['user_role']) ? $_SESSION['user_role'] : null;
}

function hasPermission($requiredRole) {
    $userRole = getUserRole();
    
    // Admin has access to everything
    if ($userRole === 'admin') {
        return true;
    }
    
    // Check if user role matches required role
    if ($userRole === $requiredRole) {
        return true;
    }
    
    // Check if user is a manager and required role is supervisor
    if (strpos($userRole, 'manager') !== false && strpos($requiredRole, 'supervisor') !== false) {
        return true;
    }
    
    return false;
}

// Flash messages
function setFlashMessage($type, $message) {
    $_SESSION['flash'] = [
        'type' => $type,
        'message' => $message
    ];
}

function getFlashMessage() {
    if (isset($_SESSION['flash'])) {
        $flash = $_SESSION['flash'];
        unset($_SESSION['flash']);
        return $flash;
    }
    return null;
}

// Sanitize input
function sanitize($input) {
    return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
}