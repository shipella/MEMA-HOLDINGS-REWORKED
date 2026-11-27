<?php
require_once __DIR__ . '/config/init.php';

// Redirect if already logged in
if (isLoggedIn()) {
    redirect('/dashboard/index.php');
}

$message = '';
$messageType = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Validate input: trim, cap length, valid email format.
    $email = substr(trim((string)($_POST['email'] ?? '')), 0, 254);

    // Generic response for all cases (prevents account enumeration).
    // Single messageType — same output whether the address exists or not.
    $message = "If your email address exists in our database, you will receive a password recovery link at your email address.";
    $messageType = "info";

    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        // Keep the same generic message even for invalid input (no enumeration).
    } else {
        $conn = connectDB();

        // Check if email exists
        $stmt = $conn->prepare("SELECT id, name, email FROM users WHERE email = ?");
        $stmt->bind_param("s", $email);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows === 1) {
            $user = $result->fetch_assoc();

            // Generate token
            $token = bin2hex(random_bytes(32));
            $expires = date('Y-m-d H:i:s', strtotime('+1 hour'));

            // Delete any existing tokens for this user
            $deleteStmt = $conn->prepare("DELETE FROM password_reset_tokens WHERE user_id = ?");
            $deleteStmt->bind_param("i", $user['id']);
            $deleteStmt->execute();
            $deleteStmt->close();

            // Store token in database
            $insertStmt = $conn->prepare("INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)");
            $insertStmt->bind_param("iss", $user['id'], $token, $expires);
            $insertStmt->execute();
            $insertStmt->close();

            // SECURITY: fixed HTTPS base — never use Host header (Host-header poisoning).
            $baseUrl = getenv('APP_BASE_URL');
            if (!is_string($baseUrl) || $baseUrl === '') {
                $baseUrl = 'https://mema.co.tz';
            }
            $baseUrl = rtrim($baseUrl, '/');
            // SECURITY: mail-only delivery — token is never displayed in HTML.
            $resetLink = $baseUrl . "/reset-password.php?token=" . urlencode($token);
            $subject = "MEMA CRM - Password Reset";
            $emailBody = "Hello " . $user['name'] . ",\n\n";
            $emailBody .= "You have requested to reset your password. Please click the link below to reset your password:\n\n";
            $emailBody .= $resetLink . "\n\n";
            $emailBody .= "This link will expire in 1 hour.\n\n";
            $emailBody .= "If you did not request this password reset, please ignore this email.\n\n";
            $emailBody .= "Regards,\nMEMA CRM Team";

            $headers = "From: noreply@mema.co.tz";

            // Deliver reset link by email only.
            @mail($user['email'], $subject, $emailBody, $headers);
        }

        $stmt->close();
        closeDB($conn);
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Forgot Password - MEMA CRM</title>
    <link rel="stylesheet" href="assets/css/styles.css">
</head>
<body>
    <div class="login-container">
        <div class="login-form-container">
            <div class="login-logo">
                <img src="assets/images/logo.png" alt="MEMA Logo">
                <h2>Reset Your Password</h2>
            </div>
            
            <?php if (!empty($message)): ?>
                <div class="alert alert-<?php echo htmlspecialchars($messageType, ENT_QUOTES, 'UTF-8'); ?>">
                    <?php echo htmlspecialchars($message, ENT_QUOTES, 'UTF-8'); ?>
                </div>
            <?php endif; ?>
            
            <form method="POST" action="forgot-password.php" class="login-form">
                <div class="form-group">
                    <label for="email">Email address</label>
                    <input type="email" id="email" name="email" required>
                    <p class="form-text">Enter the email address associated with your account and we'll send you a link to reset your password.</p>
                </div>
                
                <button type="submit" class="btn btn-primary btn-block">Send Reset Link</button>
                
                <div class="form-footer">
                    <a href="login.php" class="back-to-login">Back to Login</a>
                </div>
            </form>
        </div>
        
        <div class="login-banner">
            <div class="banner-content">
                <h1>MEMA CRM</h1>
                <p>Vodacom Partner Sales Management System</p>
                
                <div class="product-cards">
                    <div class="product-card">
                        <h3>FWA</h3>
                        <p>Fixed Wireless Access solutions including 5G/4G routers, fiber, and microwave</p>
                    </div>
                    <div class="product-card">
                        <h3>M2M</h3>
                        <p>Month to Month packages including voice, bulk SMS, and SME combo packages</p>
                    </div>
                    <div class="product-card">
                        <h3>Lipa Number</h3>
                        <p>Till number for easy e-payment solutions for small businesses</p>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script src="assets/js/main.js"></script>
</body>
</html>