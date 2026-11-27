<?php
require_once __DIR__ . '/../config/init.php';
require_once __DIR__ . '/../includes/header.php';

// Check if user is logged in
if (!isLoggedIn()) {
    redirect('/login.php');
}

$conn = connectDB();

// Get user data
$userId = $_SESSION['user_id'];
$stmt = $conn->prepare("SELECT * FROM users WHERE id = ?");
$stmt->bind_param("i", $userId);
$stmt->execute();
$result = $stmt->get_result();
$user = $result->fetch_assoc();
$stmt->close();

// Handle form submission
$message = '';
$messageType = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    
    if ($action === 'profile') {
        // Update profile information
        $name = $_POST['name'] ?? '';
        $email = $_POST['email'] ?? '';
        
        if (empty($name) || empty($email)) {
            $message = "Name and email are required";
            $messageType = "danger";
        } else {
            // Check if email is already taken by another user
            $checkStmt = $conn->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
            $checkStmt->bind_param("si", $email, $userId);
            $checkStmt->execute();
            $checkResult = $checkStmt->get_result();
            
            if ($checkResult->num_rows > 0) {
                $message = "Email is already taken by another user";
                $messageType = "danger";
            } else {
                // Handle profile image upload
                $profileImage = $user['profile_image'];
                
                if (isset($_FILES['profile_image']) && $_FILES['profile_image']['error'] === 0) {
                    $uploadDir = '../uploads/profiles/';
                    
                    // Create directory if it doesn't exist
                    if (!file_exists($uploadDir)) {
                        mkdir($uploadDir, 0777, true);
                    }
                    
                    $fileName = time() . '_' . basename($_FILES['profile_image']['name']);
                    $targetFile = $uploadDir . $fileName;
                    $imageFileType = strtolower(pathinfo($targetFile, PATHINFO_EXTENSION));
                    
                    // Check if image file is a actual image
                    $check = getimagesize($_FILES['profile_image']['tmp_name']);
                    if ($check !== false) {
                        // Check file size (max 5MB)
                        if ($_FILES['profile_image']['size'] <= 5000000) {
                            // Allow certain file formats
                            if (in_array($imageFileType, ['jpg', 'jpeg', 'png', 'gif'])) {
                                if (move_uploaded_file($_FILES['profile_image']['tmp_name'], $targetFile)) {
                                    $profileImage = '/uploads/profiles/' . $fileName;
                                } else {
                                    $message = "Sorry, there was an error uploading your file.";
                                    $messageType = "danger";
                                }
                            } else {
                                $message = "Sorry, only JPG, JPEG, PNG & GIF files are allowed.";
                                $messageType = "danger";
                            }
                        } else {
                            $message = "Sorry, your file is too large. Max size is 5MB.";
                            $messageType = "danger";
                        }
                    } else {
                        $message = "File is not an image.";
                        $messageType = "danger";
                    }
                }
                
                if (empty($message)) {
                    // Update user profile
                    $updateStmt = $conn->prepare("UPDATE users SET name = ?, email = ?, profile_image = ? WHERE id = ?");
                    $updateStmt->bind_param("sssi", $name, $email, $profileImage, $userId);
                    
                    if ($updateStmt->execute()) {
                        $message = "Profile updated successfully";
                        $messageType = "success";
                        
                        // Update session variables
                        $_SESSION['user_name'] = $name;
                        $_SESSION['user_email'] = $email;
                        
                        // Refresh user data
                        $stmt = $conn->prepare("SELECT * FROM users WHERE id = ?");
                        $stmt->bind_param("i", $userId);
                        $stmt->execute();
                        $result = $stmt->get_result();
                        $user = $result->fetch_assoc();
                        $stmt->close();
                    } else {
                        $message = "Error updating profile: " . $conn->error;
                        $messageType = "danger";
                    }
                    
                    $updateStmt->close();
                }
                
                $checkStmt->close();
            }
        }
    } elseif ($action === 'password') {
        // Change password
        $currentPassword = $_POST['current_password'] ?? '';
        $newPassword = $_POST['new_password'] ?? '';
        $confirmPassword = $_POST['confirm_password'] ?? '';
        
        if (empty($currentPassword) || empty($newPassword) || empty($confirmPassword)) {
            $message = "All password fields are required";
            $messageType = "danger";
        } elseif ($newPassword !== $confirmPassword) {
            $message = "New passwords do not match";
            $messageType = "danger";
        } elseif (strlen($newPassword) < 8) {
            $message = "New password must be at least 8 characters long";
            $messageType = "danger";
        } else {
            // Verify current password
            if (password_verify($currentPassword, $user['password'])) {
                // Hash new password
                $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);
                
                // Update password
                $updateStmt = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
                $updateStmt->bind_param("si", $hashedPassword, $userId);
                
                if ($updateStmt->execute()) {
                    $message = "Password changed successfully";
                    $messageType = "success";
                } else {
                    $message = "Error changing password: " . $conn->error;
                    $messageType = "danger";
                }
                
                $updateStmt->close();
            } else {
                $message = "Current password is incorrect";
                $messageType = "danger";
            }
        }
    } elseif ($action === 'preferences') {
        // Update user preferences
        $theme = $_POST['theme'] ?? 'light';
        
        // In a real application, you would store these preferences in a user_preferences table
        // For now, we'll just show a success message
        $message = "Preferences updated successfully";
        $messageType = "success";
        
        // Set theme in local storage via JavaScript
        echo "<script>localStorage.setItem('theme', '$theme');</script>";
        
        if ($theme === 'dark') {
            echo "<script>document.documentElement.setAttribute('data-theme', 'dark');</script>";
        } else {
            echo "<script>document.documentElement.removeAttribute('data-theme');</script>";
        }
    }
}

closeDB($conn);
?>

<h1 class="page-title">Profile Settings</h1>

<?php if (!empty($message)): ?>
    <div class="alert alert-<?php echo $messageType; ?> mb-20">
        <?php echo $message; ?>
    </div>
<?php endif; ?>

<div class="tabs-container">
    <div class="tabs">
        <div class="tab active" data-tab="profile">Profile Information</div>
        <div class="tab" data-tab="password">Change Password</div>
        <div class="tab" data-tab="preferences">Preferences</div>
    </div>
    
    <div class="tab-content active" id="profile">
        <div class="card">
            <div class="card-body">
                <form action="" method="POST" enctype="multipart/form-data">
                    <input type="hidden" name="action" value="profile">
                    
                    <div class="text-center mb-20">
                        <div class="profile-image-container">
                            <?php if (!empty($user['profile_image'])): ?>
                                <img src="<?php echo $user['profile_image']; ?>" alt="Profile" class="profile-image">
                            <?php else: ?>
                                <div class="profile-image-placeholder">
                                    <i class="fas fa-user fa-3x"></i>
                                </div>
                            <?php endif; ?>
                            
                            <div class="profile-image-upload">
                                <label for="profile_image" class="btn btn-outline">
                                    <i class="fas fa-camera"></i> Change Photo
                                </label>
                                <input type="file" id="profile_image" name="profile_image" accept="image/*" style="display: none;">
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="name" class="form-label">Name</label>
                        <input type="text" id="name" name="name" class="form-control" value="<?php echo htmlspecialchars($user['name']); ?>" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="email" class="form-label">Email</label>
                        <input type="email" id="email" name="email" class="form-control" value="<?php echo htmlspecialchars($user['email']  id="email" name="email" class="form-control" value="<?php echo htmlspecialchars($user['email']); ?>" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="role" class="form-label">Role</label>
                        <input type="text" id="role" class="form-control" value="<?php echo ucfirst(htmlspecialchars($user['role'])); ?>" readonly>
                    </div>
                    
                    <div class="form-footer">
                        <button type="submit" class="btn btn-primary">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
    </div>
    
    <div class="tab-content" id="password">
        <div class="card">
            <div class="card-body">
                <form action="" method="POST">
                    <input type="hidden" name="action" value="password">
                    
                    <div class="form-group">
                        <label for="current_password" class="form-label">Current Password</label>
                        <input type="password" id="current_password" name="current_password" class="form-control" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="new_password" class="form-label">New Password</label>
                        <input type="password" id="new_password" name="new_password" class="form-control" required minlength="8">
                        <small class="form-text">Password must be at least 8 characters long</small>
                    </div>
                    
                    <div class="form-group">
                        <label for="confirm_password" class="form-label">Confirm New Password</label>
                        <input type="password" id="confirm_password" name="confirm_password" class="form-control" required minlength="8">
                    </div>
                    
                    <div class="form-footer">
                        <button type="submit" class="btn btn-primary">Change Password</button>
                    </div>
                </form>
            </div>
        </div>
    </div>
    
    <div class="tab-content" id="preferences">
        <div class="card">
            <div class="card-body">
                <form action="" method="POST">
                    <input type="hidden" name="action" value="preferences">
                    
                    <div class="form-group">
                        <label class="form-label">Theme</label>
                        <div class="d-flex gap-20 mt-10">
                            <div class="theme-option">
                                <input type="radio" id="theme_light" name="theme" value="light" checked>
                                <label for="theme_light" class="theme-preview light">
                                    <div class="theme-preview-header"></div>
                                    <div class="theme-preview-sidebar"></div>
                                    <div class="theme-preview-content"></div>
                                </label>
                                <div class="theme-name">Light</div>
                            </div>
                            
                            <div class="theme-option">
                                <input type="radio" id="theme_dark" name="theme" value="dark">
                                <label for="theme_dark" class="theme-preview dark">
                                    <div class="theme-preview-header"></div>
                                    <div class="theme-preview-sidebar"></div>
                                    <div class="theme-preview-content"></div>
                                </label>
                                <div class="theme-name">Dark</div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Notification Preferences</label>
                        <div class="checkbox-group">
                            <div class="checkbox">
                                <input type="checkbox" id="notify_leads" name="notify_leads" checked>
                                <label for="notify_leads">New Lead Assignments</label>
                            </div>
                            
                            <div class="checkbox">
                                <input type="checkbox" id="notify_opportunities" name="notify_opportunities" checked>
                                <label for="notify_opportunities">Opportunity Updates</label>
                            </div>
                            
                            <div class="checkbox">
                                <input type="checkbox" id="notify_contracts" name="notify_contracts" checked>
                                <label for="notify_contracts">Contract Status Changes</label>
                            </div>
                            
                            <div class="checkbox">
                                <input type="checkbox" id="notify_invoices" name="notify_invoices" checked>
                                <label for="notify_invoices">Invoice Updates</label>
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-footer">
                        <button type="submit" class="btn btn-primary">Save Preferences</button>
                    </div>
                </form>
            </div>
        </div>
    </div>
</div>

<style>
.profile-image-container {
    position: relative;
    width: 150px;
    height: 150px;
    margin: 0 auto;
}

.profile-image {
    width: 150px;
    height: 150px;
    border-radius: 50%;
    object-fit: cover;
    border: 3px solid var(--primary-color);
}

.profile-image-placeholder {
    width: 150px;
    height: 150px;
    border-radius: 50%;
    background-color: #f0f0f0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #999;
    border: 3px solid var(--primary-color);
}

.profile-image-upload {
    position: absolute;
    bottom: 0;
    right: 0;
}

.theme-option {
    text-align: center;
}

.theme-option input[type="radio"] {
    display: none;
}

.theme-preview {
    width: 200px;
    height: 120px;
    border-radius: 5px;
    overflow: hidden;
    border: 2px solid var(--border-color);
    cursor: pointer;
    transition: all var(--transition-speed) ease;
    margin-bottom: 10px;
}

.theme-preview.light {
    background-color: #f5f5f7;
}

.theme-preview.dark {
    background-color: #121212;
}

.theme-preview-header {
    height: 20px;
    background-color: #fff;
    border-bottom: 1px solid #e1e1e1;
}

.theme-preview.dark .theme-preview-header {
    background-color: #1e1e1e;
    border-color: #333;
}

.theme-preview-sidebar {
    width: 40px;
    height: 100px;
    background-color: #fff;
    float: left;
    border-right: 1px solid #e1e1e1;
}

.theme-preview.dark .theme-preview-sidebar {
    background-color: #1e1e1e;
    border-color: #333;
}

.theme-preview-content {
    margin-left: 40px;
    height: 100px;
    background-color: #f5f5f7;
    padding: 10px;
}

.theme-preview.dark .theme-preview-content {
    background-color: #121212;
}

.theme-option input[type="radio"]:checked + .theme-preview {
    border-color: var(--primary-color);
    box-shadow: 0 0 0 2px var(--primary-color);
}

.checkbox-group {
    margin-top: 10px;
}

.checkbox {
    margin-bottom: 10px;
}

.checkbox input[type="checkbox"] {
    margin-right: 10px;
}
</style>

<script>
document.addEventListener('DOMContentLoaded', function() {
    // Initialize tabs
    const tabs = document.querySelectorAll('.tab');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            
            // Remove active class from all tabs and contents
            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            // Add active class to clicked tab and corresponding content
            this.classList.add('active');
            document.getElementById(tabId).classList.add('active');
        });
    });
    
    // Profile image preview
    const profileImageInput = document.getElementById('profile_image');
    if (profileImageInput) {
        profileImageInput.addEventListener('change', function() {
            if (this.files && this.files[0]) {
                const reader = new FileReader();
                
                reader.onload = function(e) {
                    const container = document.querySelector('.profile-image-container');
                    
                    // Remove existing image or placeholder
                    const existingImage = container.querySelector('.profile-image');
                    const existingPlaceholder = container.querySelector('.profile-image-placeholder');
                    
                    if (existingImage) {
                        existingImage.remove();
                    }
                    
                    if (existingPlaceholder) {
                        existingPlaceholder.remove();
                    }
                    
                    // Create new image
                    const img = document.createElement('img');
                    img.src = e.target.result;
                    img.className = 'profile-image';
                    img.alt = 'Profile';
                    
                    // Insert before the upload button
                    const uploadButton = container.querySelector('.profile-image-upload');
                    container.insertBefore(img, uploadButton);
                };
                
                reader.readAsDataURL(this.files[0]);
            }
        });
    }
    
    // Set theme based on localStorage
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.getElementById('theme_dark').checked = true;
    } else {
        document.getElementById('theme_light').checked = true;
    }
});
</script>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>