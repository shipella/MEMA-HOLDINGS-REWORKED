<?php
require_once __DIR__ . '/config/init.php';
// MEDIUM: brute-force guard — 5/min/IP, same budget as AuthController.
require_once __DIR__ . '/../src/Middleware/RateLimit.php';

// Redirect if already logged in
if (isLoggedIn()) {
    redirect('/dashboard/index.php');
}

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // MEDIUM: 5/min/IP → 429 (mirrors AuthController::login).
    if (!\Mema\Middleware\RateLimit::login()) {
        http_response_code(429);
        $error = "Too many attempts. Try again in a minute.";
    } else {
    // T13: CSRF guard on legacy login (token issued in config/init.php).
    $csrfOk = isset($_POST['_csrf'], $_SESSION['csrf_token'])
        && is_string($_POST['_csrf'])
        && hash_equals((string) $_SESSION['csrf_token'], (string) $_POST['_csrf']);
    if (!$csrfOk) {
        http_response_code(419);
        $error = "Session expired. Please reload and try again.";
    } else {
    $email = $_POST['email'] ?? '';
    $password = $_POST['password'] ?? '';

    if (empty($email) || empty($password)) {
        $error = "Email and password are required";
    } else {
        $conn = connectDB();
        
        // Prepare statement to prevent SQL injection
        $stmt = $conn->prepare("SELECT id, name, email, password, role FROM users WHERE email = ?");
        $stmt->bind_param("s", $email);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 1) {
            $user = $result->fetch_assoc();

            // SECURITY: only password_verify — no hardcoded bypass.
            // NOTE: rotate credential for Admin@mema.co.tz immediately
            // (previous hardcoded password must be considered compromised).
            $passwordCorrect = password_verify($password, $user['password']);

            if ($passwordCorrect) {
                // SECURITY: prevent session fixation.
                session_regenerate_id(true);
                // Set session variables
                $_SESSION['user_id'] = $user['id'];
                $_SESSION['user_name'] = $user['name'];
                $_SESSION['user_email'] = $user['email'];
                $_SESSION['user_role'] = $user['role'];
                
                // Redirect to dashboard
                redirect('/dashboard/index.php');
            } else {
                $error = "Invalid email or password";
            }
        } else {
            $error = "Invalid email or password";
        }
        
        $stmt->close();
        closeDB($conn);
    }
    } // end CSRF-guarded branch
    } // end rate-limit guard
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login - MEMA CRM</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background-color: #F5F5F5;
            background-image:
                radial-gradient(600px 320px at 15% 10%, rgba(228,0,0,0.12), transparent 70%),
                radial-gradient(700px 380px at 85% 90%, rgba(228,0,0,0.10), transparent 70%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 40px 16px;
        }
        .page-accent { position: fixed; top: 0; left: 0; right: 0; height: 4px; background: #E40000; }
        .card {
            width: 100%;
            max-width: 400px;
            background: #fff;
            border: 1px solid #EDEDED;
            border-radius: 18px;
            overflow: hidden;
            box-shadow: 0 18px 48px rgba(0,0,0,0.12);
        }
        .card-header { background: #E40000; padding: 24px 24px 20px; text-align: center; }
        .logo-badge { display: inline-flex; align-items: center; background: #fff; padding: 8px 16px; border-radius: 999px; }
        .logo-badge img { height: 36px; width: auto; display: block; }
        .pill {
            display: inline-flex; align-items: center;
            margin-top: 12px; padding: 4px 12px;
            font-size: 11px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase;
            color: #fff; border: 1px solid rgba(255,255,255,.6); border-radius: 999px;
        }
        .card-header h1 { margin: 12px 0 0; color: #fff; font-size: 20px; font-weight: 600; }
        .card-header p { margin: 4px 0 0; color: rgba(255,255,255,.85); font-size: 13px; }
        .card-body { padding: 24px; }
        .alert {
            background: #FDECEC; color: #B42318; border: 1px solid #F5C6C2;
            padding: 11px 14px; border-radius: 10px; font-size: 14px; margin-bottom: 16px;
        }
        label { display: block; font-size: 14px; font-weight: 500; color: #222; }
        .label-row { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; }
        .label-row a { font-size: 12px; font-weight: 600; color: #E40000; text-decoration: none; }
        input[type="email"], input[type="password"] {
            width: 100%; height: 44px; padding: 0 12px; margin-top: 6px;
            border: 1px solid #E2E2E2; border-radius: 10px; font-size: 14px;
        }
        input:focus { outline: none; border-color: #E40000; box-shadow: 0 0 0 3px rgba(228,0,0,.15); }
        .cta {
            margin-top: 18px; width: 100%; height: 48px; border-radius: 999px;
            background: #E40000; color: #fff; border: 0; font-size: 14px; font-weight: 600; cursor: pointer;
        }
        .cta:hover { filter: brightness(.95); }
        .meta { margin-top: 14px; text-align: center; font-size: 14px; color: #666; }
        .meta a.brand { color: #E40000; font-weight: 600; text-decoration: none; }
        .back { margin-top: 10px; text-align: center; font-size: 14px; color: #888; }
        .back a { color: #888; }
        .disclaimer { margin-top: 14px; text-align: center; font-size: 11px; line-height: 1.5; color: #aaa; }
    </style>
</head>
<body>
    <div class="page-accent"></div>
    <div class="card">
        <div class="card-header">
            <span class="logo-badge">
                <img src="/assets/img/mema-logo.png" alt="MEMA logo">
            </span>
            <div><span class="pill">Vodacom Partner</span></div>
            <h1>MEMA CRM</h1>
            <p>Sign in to continue</p>
        </div>
        <div class="card-body">
            <?php if (!empty($error)): ?>
                <div class="alert" role="alert">
                    <?php echo htmlspecialchars($error, ENT_QUOTES, 'UTF-8'); ?>
                </div>
            <?php endif; ?>
            <form method="POST" action="login.php" autocomplete="off">
                <input type="hidden" name="_csrf" value="<?php echo htmlspecialchars($_SESSION['csrf_token'] ?? '', ENT_QUOTES, 'UTF-8'); ?>">
                <div>
                    <label for="email">Email</label>
                    <input type="email" id="email" name="email" placeholder="admin@mema.co.tz" autocomplete="username" required>
                </div>
                <div class="label-row">
                    <label for="password">Password</label>
                    <a href="forgot-password.php">Forgot password?</a>
                </div>
                <input type="password" id="password" name="password" placeholder="Enter your password" autocomplete="current-password" required>
                <button type="submit" class="cta">Sign in</button>
            </form>
            <p class="meta">Don&apos;t have an account? <a class="brand" href="register.php">Register</a></p>
            <p class="back"><a href="/">Back to website</a></p>
            <p class="disclaimer">MEMA is an independent Vodacom Partner. Not Vodacom Group.</p>
        </div>
    </div>
</body>
</html>
