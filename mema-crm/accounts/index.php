<?php
require_once __DIR__ . '/../config/init.php';
require_once __DIR__ . '/../includes/header.php';

// Get all accounts with related data
$conn = connectDB();

// Handle search and filters
$search = $_GET['search'] ?? '';
$status = $_GET['status'] ?? '';

// Build query
$sql = "SELECT a.*, c.contract_number, c.plan_type 
        FROM accounts a 
        LEFT JOIN contracts c ON a.contract_id = c.id 
        WHERE 1=1";

$params = [];
$types = "";

if (!empty($search)) {
    $sql .= " AND (a.account_number LIKE ? OR a.customer_name LIKE ? OR c.contract_number LIKE ?)";
    $searchParam = "%$search%";
    $params[] = $searchParam;
    $params[] = $searchParam;
    $params[] = $searchParam;
    $types .= "sss";
}

if (!empty($status)) {
    $sql .= " AND a.status = ?";
    $params[] = $status;
    $types .= "s";
}

$sql .= " ORDER BY a.created_at DESC";

$stmt = $conn->prepare($sql);

if (!empty($params)) {
    $stmt->bind_param($types, ...$params);
}

$stmt->execute();
$result = $stmt->get_result();
$accounts = [];
while ($row = $result->fetch_assoc()) {
    $accounts[] = $row;
}

$stmt->close();
closeDB($conn);
?>

<div class="d-flex justify-between align-center mb-20">
    <h1 class="page-title">Accounts</h1>
    <a href="/accounts/create.php" class="btn btn-primary">
        <i class="fas fa-plus btn-icon"></i> New Account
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
                    <input type="text" id="search" name="search" class="search-input" placeholder="Search by account number, customer name..." value="<?php echo htmlspecialchars($search); ?>">
                </div>
            </div>
            
            <div class="form-group" style="min-width: 200px;">
                <label for="status" class="form-label">Status</label>
                <select id="status" name="status" class="form-control">
                    <option value="">All Statuses</option>
                    <option value="Active" <?php echo $status === 'Active' ? 'selected' : ''; ?>>Active</option>
                    <option value="Inactive" <?php echo $status === 'Inactive' ? 'selected' : ''; ?>>Inactive</option>
                    <option value="Suspended" <?php echo $status === 'Suspended' ? 'selected' : ''; ?>>Suspended</option>
                </select>
            </div>
            
            <div class="form-group d-flex align-center" style="margin-top: 25px;">
                <button type="submit" class="btn btn-primary">
                    <i class="fas fa-filter btn-icon"></i> Filter
                </button>
                <a href="/accounts/index.php" class="btn btn-outline ml-10">
                    <i class="fas fa-times btn-icon"></i> Clear
                </a>
            </div>
        </form>
    </div>
</div>

<!-- Accounts Table -->
<div class="card">
    <div class="card-body">
        <div class="table-container">
            <table class="table">
                <thead>
                    <tr>
                        <th>Account Number</th>
                        <th>Customer Name</th>
                        <th>Contract</th>
                        <th>Plan Type</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php if (empty($accounts)): ?>
                        <tr>
                            <td colspan="7" class="text-center">No accounts found</td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($accounts as $account): ?>
                            <tr>
                                <td><?php echo $account['account_number']; ?></td>
                                <td><?php echo $account['customer_name']; ?></td>
                                <td><?php echo $account['contract_number'] ?? 'N/A'; ?></td>
                                <td><?php echo $account['plan_type'] ?? 'N/A'; ?></td>
                                <td>
                                    <span class="badge badge-<?php 
                                        echo $account['status'] === 'Active' ? 'success' : 
                                            ($account['status'] === 'Inactive' ? 'warning' : 'danger'); 
                                    ?>">
                                        <?php echo $account['status']; ?>
                                    </span>
                                </td>
                                <td><?php echo date('d M Y', strtotime($account['created_at'])); ?></td>
                                <td>
                                    <div class="d-flex gap-10">
                                        <a href="/accounts/view.php?id=<?php echo $account['id']; ?>" class="btn btn-outline" title="View">
                                            <i class="fas fa-eye"></i>
                                        </a>
                                        <a href="/accounts/edit.php?id=<?php echo $account['id']; ?>" class="btn btn-outline" title="Edit">
                                            <i class="fas fa-edit"></i>
                                        </a>
                                        <a href="/cases/create.php?account_id=<?php echo $account['id']; ?>" class="btn btn-outline" title="Create Case">
                                            <i class="fas fa-ticket-alt"></i>
                                        </a>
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