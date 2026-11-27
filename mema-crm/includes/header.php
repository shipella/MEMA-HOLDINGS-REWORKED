<?php
// Check if user is logged in
if (!isLoggedIn() && basename($_SERVER['PHP_SELF']) !== 'login.php' && basename($_SERVER['PHP_SELF']) !== 'forgot-password.php' && basename($_SERVER['PHP_SELF']) !== 'reset-password.php') {
    redirect('/login.php');
}

// Get current user data if logged in
$currentUser = null;
if (isLoggedIn()) {
    $conn = connectDB();
    $stmt = $conn->prepare("SELECT * FROM users WHERE id = ?");
    $stmt->bind_param("i", $_SESSION['user_id']);
    $stmt->execute();
    $result = $stmt->get_result();
    if ($result->num_rows === 1) {
        $currentUser = $result->fetch_assoc();
    }
    $stmt->close();
    closeDB($conn);
}

// Get unread notifications count
$unreadNotificationsCount = 0;
if (isLoggedIn()) {
    // In a real application, you would fetch this from a notifications table
    // For now, we'll use a placeholder value
    $unreadNotificationsCount = 5;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MEMA CRM - Vodacom Partner Sales Management</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
    <!-- Animated Background -->
    <div class="bg-animation">
        <div class="bg-gradient"></div>
        <div class="bg-gradient"></div>
        <div class="bg-gradient"></div>
    </div>

    <div class="app-container">
        <!-- Sidebar -->
        <div class="sidebar">
            <div class="logo p-20">
                <img src="/assets/images/logo.png" alt="MEMA Logo">
                <span class="nav-text">MEMA CRM</span>
            </div>
            
            <ul class="nav-menu">
                <li class="nav-item">
                    <a href="/dashboard/index.php" class="nav-link <?php echo basename($_SERVER['PHP_SELF']) === 'index.php' && dirname($_SERVER['PHP_SELF']) === '/dashboard' ? 'active' : ''; ?>">
                        <i class="fas fa-tachometer-alt nav-icon"></i>
                        <span class="nav-text">Dashboard</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a href="/leads/index.php" class="nav-link <?php echo dirname($_SERVER['PHP_SELF']) === '/leads' ? 'active' : ''; ?>">
                        <i class="fas fa-user-tag nav-icon"></i>
                        <span class="nav-text">Leads</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a href="/opportunities/index.php" class="nav-link <?php echo dirname($_SERVER['PHP_SELF']) === '/opportunities' ? 'active' : ''; ?>">
                        <i class="fas fa-lightbulb nav-icon"></i>
                        <span class="nav-text">Opportunities</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a href="/contracts/index.php" class="nav-link <?php echo dirname($_SERVER['PHP_SELF']) === '/contracts' ? 'active' : ''; ?>">
                        <i class="fas fa-file-contract nav-icon"></i>
                        <span class="nav-text">Contracts</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a href="/invoices/index.php" class="nav-link <?php echo dirname($_SERVER['PHP_SELF']) === '/invoices' ? 'active' : ''; ?>">
                        <i class="fas fa-file-invoice-dollar nav-icon"></i>
                        <span class="nav-text">Invoices</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a href="/accounts/index.php" class="nav-link <?php echo dirname($_SERVER['PHP_SELF']) === '/accounts' ? 'active' : ''; ?>">
                        <i class="fas fa-users nav-icon"></i>
                        <span class="nav-text">Accounts</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a href="/cases/index.php" class="nav-link <?php echo dirname($_SERVER['PHP_SELF']) === '/cases' ? 'active' : ''; ?>">
                        <i class="fas fa-ticket-alt nav-icon"></i>
                        <span class="nav-text">Cases</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a href="/knowledge/index.php" class="nav-link <?php echo dirname($_SERVER['PHP_SELF']) === '/knowledge' ? 'active' : ''; ?>">
                        <i class="fas fa-book nav-icon"></i>
                        <span class="nav-text">Knowledge Base</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a href="/reports/index.php" class="nav-link <?php echo dirname($_SERVER['PHP_SELF']) === '/reports' ? 'active' : ''; ?>">
                        <i class="fas fa-chart-bar nav-icon"></i>
                        <span class="nav-text">Reports</span>
                    </a>
                </li>
                <?php if (isset($currentUser) && $currentUser['role'] === 'admin'): ?>
                <li class="nav-item">
                    <a href="/users/index.php" class="nav-link <?php echo dirname($_SERVER['PHP_SELF']) === '/users' ? 'active' : ''; ?>">
                        <i class="fas fa-user-cog nav-icon"></i>
                        <span class="nav-text">User Management</span>
                    </a>
                </li>
                <?php endif; ?>
            </ul>
        </div>
        
        <!-- Main Content -->
        <div class="main-content">
            <!-- Header -->
            <div class="header">
                <div class="d-flex align-center">
                    <button class="btn btn-outline sidebar-toggle mr-10">
                        <i class="fas fa-bars"></i>
                    </button>
                    <div class="search-container">
                        <i class="fas fa-search search-icon"></i>
                        <input type="text" class="search-input" placeholder="Search...">
                    </div>
                </div>
                
                <div class="header-actions">
                    <!-- Theme Toggle -->
                    <div class="theme-toggle" title="Toggle Dark Mode"></div>
                    
                    <!-- Notifications -->
                    <div class="notification-badge">
                        <button class="btn btn-outline notification-toggle">
                            <i class="fas fa-bell"></i>
                        </button>
                        <?php if ($unreadNotificationsCount > 0): ?>
                        <span class="badge"><?php echo $unreadNotificationsCount; ?></span>
                        <?php endif; ?>
                        
                        <!-- Notification Dropdown -->
                        <div class="notification-dropdown">
                            <div class="notification-header">
                                <h3>Notifications</h3>
                                <button class="btn btn-outline mark-all-read">Mark all as read</button>
                            </div>
                            <div class="notification-list">
                                <!-- Notifications will be dynamically added here -->
                                <div class="notification-item unread">
                                    <div class="notification-icon">
                                        <i class="fas fa-user-plus"></i>
                                    </div>
                                    <div class="notification-content">
                                        <div class="notification-title">New Lead Assigned</div>
                                        <div class="notification-message">You have been assigned a new lead: John Doe</div>
                                        <div class="notification-time">2 hours ago</div>
                                    </div>
                                </div>
                                <div class="notification-item unread">
                                    <div class="notification-icon">
                                        <i class="fas fa-file-contract"></i>
                                    </div>
                                    <div class="notification-content">
                                        <div class="notification-title">Contract Status Updated</div>
                                        <div class="notification-message">Contract #12345 has been activated</div>
                                        <div class="notification-time">3 hours ago</div>
                                    </div>
                                </div>
                                <div class="notification-item">
                                    <div class="notification-icon">
                                        <i class="fas fa-comment"></i>
                                    </div>
                                    <div class="notification-content">
                                        <div class="notification-title">New Comment</div>
                                        <div class="notification-message">Sarah added a comment to opportunity #5678</div>
                                        <div class="notification-time">Yesterday</div>
                                    </div>
                                </div>
                            </div>
                            <div class="notification-footer">
                                <a href="/notifications.php">View all notifications</a>
                            </div>
                        </div>
                    </div>
                    
                    <!-- User Profile -->
                    <div class="user-profile">
                        <button class="btn btn-outline profile-toggle">
                            <?php if (isset($currentUser) && !empty($currentUser['profile_image'])): ?>
                                <img src="<?php echo $currentUser['profile_image']; ?>" alt="Profile" class="rounded-circle" width="30" height="30">
                            <?php else: ?>
                                <i class="fas fa-user-circle"></i>
                            <?php endif; ?>
                        </button>
                        
                        <!-- Profile Dropdown -->
                        <div class="profile-dropdown">
                            <div class="profile-header">
                                <?php if (isset($currentUser) && !empty($currentUser['profile_image'])): ?>
                                    <img src="<?php echo $currentUser['profile_image']; ?>" alt="Profile" class="profile-avatar">
                                <?php else: ?>
                                    <div class="profile-avatar d-flex align-center justify-center">
                                        <i class="fas fa-user-circle fa-3x"></i>
                                    </div>
                                <?php endif; ?>
                                <div class="profile-name"><?php echo isset($currentUser) ? $currentUser['name'] : 'User'; ?></div>
                                <div class="profile-email"><?php echo isset($currentUser) ? $currentUser['email'] : 'user@example.com'; ?></div>
                            </div>
                            <div class="profile-menu">
                                <a href="/profile/settings.php" class="profile-menu-item">
                                    <i class="fas fa-cog"></i>
                                    <span>Settings</span>
                                </a>
                                <a href="/profile/index.php" class="profile-menu-item">
                                    <i class="fas fa-user"></i>
                                    <span>My Profile</span>
                                </a>
                                <a href="/logout.php" class="profile-menu-item">
                                    <i class="fas fa-sign-out-alt"></i>
                                    <span>Logout</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Page Content -->
            <div class="page-content">