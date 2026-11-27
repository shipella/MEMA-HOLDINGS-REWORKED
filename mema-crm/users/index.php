<?php
require_once __DIR__ . '/../config/init.php';
require_once __DIR__ . '/../includes/header.php';

// Check if user is admin
if (!isset($currentUser) || $currentUser['role'] !== 'admin') {
    redirect('/dashboard/index.php');
}

// Get all users
$conn = connectDB();

// Handle search and filters
$search = $_GET['search'] ?? '';
$role = $_GET['role'] ?? '';

// Build query
$sql = "SELECT * FROM users WHERE 1=1";

$params = [];
$types = "";

if (!empty($search)) {
    $sql .= " AND (name LIKE ? OR email LIKE ?)";
    $searchParam = "%$search%";
    $params[] = $searchParam;
    $params[] = $searchParam;
    $types .= "ss";
}

if (!empty($role)) {
    $sql .= " AND role = ?";
    $params[] = $role;
    $types .= "s";
}

$sql .= " ORDER BY name ASC";

$stmt = $conn->prepare($sql);

if (!empty($params)) {
    $stmt->bind_param($types, ...$params);
}

$stmt->execute();
$result = $stmt->get_result();
$users = [];
while ($row = $result->fetch_assoc()) {
    $users[] = $row;
}

$stmt->close();
closeDB($conn);
?>

<div class="d-flex justify-between align-center mb-20">
    <h1 class="page-title">User Management</h1>
    <a href="/users/create.php" class="btn btn-primary">
        <i class="fas fa-plus btn-icon"></i> New User
    </a>
</div>

<!-- Filters -->
<div class="card mb-20">
    <div class="card-body">
        <form action="" method="GET" class="d-flex gap-20 flex-wrap">
            <div class="form-group" style="flex: 1;">
                <label for="search" class="form-label">Search</label>
                <div class="search-container">
                    <i class="fas fa-search search-icon"></i>
                    <input type="text" id="search" name="search" class="search-input" placeholder="Search by name or email..." value="<?php echo htmlspecialchars($search); ?>">
                </div>
            </div>
            
            <div class="form-group" style="min-width: 200px;">
                <label for="role" class="form-label">Role</label>
                <select id="role" name="role" class="form-control">
                    <option value="">All Roles</option>
                    <option value="admin" <?php echo $role === 'admin' ? 'selected' : ''; ?>>Admin</option>
                    <option value="manager" <?php echo $role === 'manager' ? 'selected' : ''; ?>>Manager</option>
                    <option value="sales" <?php echo $role === 'sales' ? 'selected' : ''; ?>>Sales</option>
                    <option value="support" <?php echo $role === 'support' ? 'selected' : ''; ?>>Support</option>
                </select>
            </div>
            
            <div class="form-group d-flex align-center" style="margin-top: 25px;">
                <button type="submit" class="btn btn-primary">
                    <i class="fas fa-filter btn-icon"></i> Filter
                </button>
                <a href="/users/index.php" class="btn btn-outline ml-10">
                    <i class="fas fa-times btn-icon"></i> Clear
                </a>
            </div>
        </form>
    </div>
</div>

<!-- Users Table -->
<div class="card">
    <div class="card-body">
        <div class="table-container">
            <table class="table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Created</th>
                        <th>Last Updated</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php if (empty($users)): ?>
                        <tr>
                            <td colspan="6" class="text-center">No users found</td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($users as $user): ?>
                            <tr>
                                <td>
                                    <div class="d-flex align-center">
                                        <?php if (!empty($user['profile_image'])): ?>
                                            <img src="<?php echo $user['profile_image']; ?>" alt="Profile" class="rounded-circle mr-10" width="30" height="30">
                                        <?php else: ?>
                                            <div class="rounded-circle d-flex align-center justify-center mr-10" style="width: 30px; height: 30px; background-color: #f0f0f0;">
                                                <i class="fas fa-user"></i>
                                            </div>
                                        <?php endif; ?>
                                        <?php echo $user['name']; ?>
                                    </div>
                                </td>
                                <td><?php echo $user['email']; ?></td>
                                <td>
                                    <span class="badge badge-<?php 
                                        echo $user['role'] === 'admin' ? 'danger' : 
                                            ($user['role'] === 'manager' ? 'warning' : 
                                            ($user['role'] === 'sales' ? 'primary' : 'info')); 
                                    ?>">
                                        <?php echo ucfirst($user['role']); ?>
                                    </span>
                                </td>
                                <td><?php echo date('d M Y', strtotime($user['created_at'])); ?></td>
                                <td><?php echo date('d M Y', strtotime($user['updated_at'])); ?></td>
                                <td>
                                    <div class="d-flex gap-10">
                                        <a href="/users/edit.php?id=<?php echo $user['id']; ?>" class="btn btn-outline" title="Edit">
                                            <i class="fas fa-edit"></i>
                                        </a>
                                        <a href="/users/permissions.php?id=<?php echo $user['id']; ?>" class="btn btn-outline" title="Permissions">
                                            <i class="fas fa-key"></i>
                                        </a>
                                        <?php if ($user['id'] !== $_SESSION['user_id']): ?>
                                            <a href="/users/delete.php?id=<?php echo $user['id']; ?>" class="btn btn-outline btn-danger" title="Delete" onclick="return confirm('Are you sure you want to delete this user?');">
                                                <i class="fas fa-trash"></i>
                                            </a>
                                        <?php endif; ?>
                                    </div>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>