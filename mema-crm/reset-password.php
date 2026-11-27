<?php
require_once __DIR__ . '/config/init.php';

// Redirect if already logged in
if (isLoggedIn()) {
    redirect('/dashboard/index.php');
}

$message = '';
$messageType = '';
$validToken = false;
$token = $_GET['token'] ?? '';

// Validate token
if (!empty($token)) {
    $conn = connectDB();
    
    // Check if token exists and is not expired
    $stmt = $conn->prepare("
        SELECT prt.*, u.email, u.name 
        FROM password_reset_tokens prt
        JOIN users u ON prt.user_id = u.id
        WHERE prt.token = ? AND prt.expires_at > NOW()
    ");
    $stmt->bind_param("s", $token);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 1) {
        $tokenData = $result->fetch_assoc();
        $validToken = true;
    } else {
        $message = "Invalid or expired token. Please request a new password reset link.";
        $messageType = "danger";
    }
    
    $stmt->close();
    closeDB($conn);
}

// Process form submission
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $validToken) {
    $password = $_POST['password'] ?? '';
    $confirmPassword = $_POST['confirm_password'] ?? '';
    
    if (empty($password) || empty($confirmPassword)) {
        $message = "Both password fields are required";
        $messageType = "danger";
    } elseif ($password !== $confirmPassword) {
        $message = "Passwords do not match";
        $messageType = "danger";
    } elseif (strlen($password) < 8) {
        $message = "Password must be at least 8 characters long";
        $messageType = "danger";
    } else {
        $conn = connectDB();
        
        // Hash the new password
        $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
        
        // Update user's password
        $updateStmt = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
        $updateStmt->bind_param("si", $hashedPassword, $tokenData['user_id']);
        $updateStmt->execute();
        $updateStmt->close();
        
        // Delete the token
        $deleteStmt = $conn->prepare("DELETE FROM password_reset_tokens WHERE token = ?");
        $deleteStmt->bind_param("s", $token);
        $deleteStmt->execute();
        $deleteStmt->close();
        
        closeDB($conn);
        
        $message = "Your password has been reset successfully. You can now login with your new password.";
        $messageType = "success";
        $validToken = false; // Hide the form
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Password - MEMA CRM</title>
    <link rel="stylesheet" href="assets/css/styles.css">
</head>
<body>
    <div class="login-container">
        <div class="login-form-container">
            <div class="login-logo">
                <img src="assets/images/logo.png" alt="MEMA Logo">
                <h2>Set New Password</h2>
            </div>
            
            <?php if (!empty($message)): ?>
                <div class="alert alert-<?php echo $messageType; ?>">
                    <?php echo $message; ?>
                </div>
            <?php endif; ?>
            
            <?php if ($validToken): ?>
                <form method="POST" action="reset-password.php?token=<?php echo htmlspecialchars($token); ?>" class="login-form">
                    <div class="form-group">
                        <label for="password">New Password</label>
                        <input type="password" id="password" name="password" required minlength="8">
                        <p class="form-text">Password must be at least 8 characters long.</p>
                    </div>
                    
                    <div class="form-group">
                        <label for="confirm_password">Confirm New Password</label>
                        <input type="password" id="confirm_password" name="confirm_password" required minlength="8">
                    </div>
                    
                    <button type="submit" class="btn btn-primary btn-block">Reset Password</button>
                </form>
            <?php else: ?>
                <div class="form-footer" style="text-align: center; margin-top: 20px;">
                    <a href="login.php" class="btn btn-secondary">Back to Login</a>
                </div>
            <?php endif; ?>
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