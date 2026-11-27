<?php
require_once __DIR__ . '/../config/init.php';
require_once __DIR__ . '/../includes/header.php';

// Get all contracts with related data
$conn = connectDB();

// Handle search and filters
$search = $_GET['search'] ?? '';
$status = $_GET['status'] ?? '';
$planType = $_GET['plan_type'] ?? '';

// Build query
$sql = "SELECT c.*, l.name as lead_name, u.name as created_by_name 
        FROM contracts c 
        LEFT JOIN leads l ON c.lead_id = l.id 
        LEFT JOIN users u ON c.created_by = u.id 
        WHERE 1=1";

$params = [];
$types = "";

if (!empty($search)) {
    $sql .= " AND (c.contract_number LIKE ? OR c.customer_name LIKE ? OR l.name LIKE ?)";
    $searchParam = "%$search%";
    $params[] = $searchParam;
    $params[] = $searchParam;
    $params[] = $searchParam;
    $types .= "sss";
}

if (!empty($status)) {
    $sql .= " AND c.status = ?";
    $params[] = $status;
    $types .= "s";
}

if (!empty($planType)) {
    $sql .= " AND c.plan_type = ?";
    $params[] = $planType;
    $types .= "s";
}

$sql .= " ORDER BY c.created_at DESC";

$stmt = $conn->prepare($sql);

if (!empty($params)) {
    $stmt->bind_param($types, ...$params);
}

$stmt->execute();
$result = $stmt->get_result();
$contracts = [];
while ($row = $result->fetch_assoc()) {
    $contracts[] = $row;
}

$stmt->close();
closeDB($conn);
?>

<div class="d-flex justify-between align-center mb-20">
    <h1 class="page-title">Contracts</h1>
    <a href="/contracts/create.php" class="btn btn-primary">
        <i class="fas fa-plus btn-icon"></i> New Contract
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
                    <input type="text" id="search" name="search" class="search-input" placeholder="Search by contract number, customer name..." value="<?php echo htmlspecialchars($search); ?>">
                </div>
            </div>
            
            <div class="form-group" style="min-width: 200px;">
                <label for="status" class="form-label">Status</label>
                <select id="status" name="status" class="form-control">
                    <option value="">All Statuses</option>
                    <option value="Pending" <?php echo $status === 'Pending' ? 'selected' : ''; ?>>Pending</option>
                    <option value="Active" <?php echo $status === 'Active' ? 'selected' : ''; ?>>Active</option>
                    <option value="Expired" <?php echo $status === 'Expired' ? 'selected' : ''; ?>>Expired</option>
                    <option value="Cancelled" <?php echo $status === 'Cancelled' ? 'selected' : ''; ?>>Cancelled</option>
                </select>
            </div>
            
            <div class="form-group" style="min-width: 200px;">
                <label for="plan_type" class="form-label">Plan Type</label>
                <select id="plan_type" name="plan_type" class="form-control">
                    <option value="">All Types</option>
                    <option value="FWA" <?php echo $planType === 'FWA' ? 'selected' : ''; ?>>FWA</option>
                    <option value="M2M" <?php echo $planType === 'M2M' ? 'selected' : ''; ?>>M2M</option>
                    <option value="Lipa" <?php echo $planType === 'Lipa' ? 'selected' : ''; ?>>Lipa</option>
                </select>
            </div>
            
            <div class="form-group d-flex align-center" style="margin-top: 25px;">
                <button type="submit" class="btn btn-primary">
                    <i class="fas fa-filter btn-icon"></i> Filter
                </button>
                <a href="/contracts/index.php" class="btn btn-outline ml-10">
                    <i class="fas fa-times btn-icon"></i> Clear
                </a>
            </div>
        </form>
    </div>
</div>

<!-- Contracts Table -->
<div class="card">
    <div class="card-body">
        <div class="table-container">
            <table class="table">
                <thead>
                    <tr>
                        <th>Contract #</th>
                        <th>Customer</th>
                        <th>Plan Type</th>
                        <th>Package</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Start Date</th>
                        <th>End Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php if (empty($contracts)): ?>
                        <tr>
                            <td colspan="9" class="text-center">No contracts found</td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($contracts as $contract): ?>
                            <tr>
                                <td><?php echo $contract['contract_number']; ?></td>
                                <td><?php echo $contract['customer_name']; ?></td>
                                <td><?php echo $contract['plan_type']; ?></td>
                                <td><?php echo $contract['package']; ?></td>
                                <td>TZS <?php echo number_format($contract['amount'], 2); ?></td>
                                <td>
                                    <span class="badge badge-<?php 
                                        echo $contract['status'] === 'Active' ? 'success' : 
                                            ($contract['status'] === 'Pending' ? 'warning' : 
                                            ($contract['status'] === 'Expired' ? 'danger' : 'danger')); 
                                    ?>">
                                        <?php echo $contract['status']; ?>
                                    </span>
                                </td>
                                <td><?php echo date('d M Y', strtotime($contract['start_date'])); ?></td>
                                <td><?php echo date('d M Y', strtotime($contract['end_date'])); ?></td>
                                <td>
                                    <div class="d-flex gap-10">
                                        <a href="/contracts/view.php?id=<?php echo $contract['id']; ?>" class="btn btn-outline" title="View">
                                            <i class="fas fa-eye"></i>
                                        </a>
                                        <a href="/contracts/edit.php?id=<?php echo $contract['id']; ?>" class="btn btn-outline" title="Edit">
                                            <i class="fas fa-edit"></i>
                                        </a>
                                        <a href="/invoices/create.php?contract_id=<?php echo $contract['id']; ?>" class="btn btn-outline" title="Generate Invoice">
                                            <i class="fas fa-file-invoice-dollar"></i>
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