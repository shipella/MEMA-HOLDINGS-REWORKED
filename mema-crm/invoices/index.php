<?php
require_once __DIR__ . '/../config/init.php';
require_once __DIR__ . '/../includes/header.php';

// Get all invoices with related data
$conn = connectDB();

// Handle search and filters
$search = $_GET['search'] ?? '';
$status = $_GET['status'] ?? '';
$dateFrom = $_GET['date_from'] ?? '';
$dateTo = $_GET['date_to'] ?? '';

// Build query
$sql = "SELECT i.*, c.contract_number, u.name as created_by_name 
        FROM invoices i 
        LEFT JOIN contracts c ON i.contract_id = c.id 
        LEFT JOIN users u ON i.created_by = u.id 
        WHERE 1=1";

$params = [];
$types = "";

if (!empty($search)) {
    $sql .= " AND (i.invoice_number LIKE ? OR i.customer_name LIKE ? OR c.contract_number LIKE ?)";
    $searchParam = "%$search%";
    $params[] = $searchParam;
    $params[] = $searchParam;
    $params[] = $searchParam;
    $types .= "sss";
}

if (!empty($status)) {
    $sql .= " AND i.status = ?";
    $params[] = $status;
    $types .= "s";
}

if (!empty($dateFrom)) {
    $sql .= " AND i.issue_date >= ?";
    $params[] = $dateFrom;
    $types .= "s";
}

if (!empty($dateTo)) {
    $sql .= " AND i.issue_date <= ?";
    $params[] = $dateTo;
    $types .= "s";
}

$sql .= " ORDER BY i.created_at DESC";

$stmt = $conn->prepare($sql);

if (!empty($params)) {
    $stmt->bind_param($types, ...$params);
}

$stmt->execute();
$result = $stmt->get_result();
$invoices = [];
while ($row = $result->fetch_assoc()) {
    $invoices[] = $row;
}

$stmt->close();
closeDB($conn);
?>

<div class="d-flex justify-between align-center mb-20">
    <h1 class="page-title">Invoices</h1>
    <a href="/invoices/create.php" class="btn btn-primary">
        <i class="fas fa-plus btn-icon"></i> New Invoice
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
                    <input type="text" id="search" name="search" class="search-input" placeholder="Search by invoice number, customer name..." value="<?php echo htmlspecialchars($search); ?>">
                </div>
            </div>
            
            <div class="form-group" style="min-width: 200px;">
                <label for="status" class="form-label">Status</label>
                <select id="status" name="status" class="form-control">
                    <option value="">All Statuses</option>
                    <option value="Draft" <?php echo $status === 'Draft' ? 'selected' : ''; ?>>Draft</option>
                    <option value="Pending" <?php echo $status === 'Pending' ? 'selected' : ''; ?>>Pending</option>
                    <option value="Paid" <?php echo $status === 'Paid' ? 'selected' : ''; ?>>Paid</option>
                    <option value="Cancelled" <?php echo $status === 'Cancelled' ? 'selected' : ''; ?>>Cancelled</option>
                </select>
            </div>
            
            <div class="form-group" style="min-width: 150px;">
                <label for="date_from" class="form-label">Date From</label>
                <input type="date" id="date_from" name="date_from" class="form-control" value="<?php echo $dateFrom; ?>">
            </div>
            
            <div class="form-group" style="min-width: 150px;">
                <label for="date_to" class="form-label">Date To</label>
                <input type="date" id="date_to" name="date_to" class="form-control" value="<?php echo $dateTo; ?>">
            </div>
            
            <div class="form-group d-flex align-center" style="margin-top: 25px;">
                <button type="submit" class="btn btn-primary">
                    <i class="fas fa-filter btn-icon"></i> Filter
                </button>
                <a href="/invoices/index.php" class="btn btn-outline ml-10">
                    <i class="fas fa-times btn-icon"></i> Clear
                </a>
            </div>
        </form>
    </div>
</div>

<!-- Invoices Table -->
<div class="card">
    <div class="card-body">
        <div class="table-container">
            <table class="table">
                <thead>
                    <tr>
                        <th>Invoice #</th>
                        <th>Customer</th>
                        <th>Contract #</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Issue Date</th>
                        <th>Due Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php if (empty($invoices)): ?>
                        <tr>
                            <td colspan="8" class="text-center">No invoices found</td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($invoices as $invoice): ?>
                            <tr>
                                <td><?php echo $invoice['invoice_number']; ?></td>
                                <td><?php echo $invoice['customer_name']; ?></td>
                                <td><?php echo $invoice['contract_number'] ?? 'N/A'; ?></td>
                                <td>TZS <?php echo number_format($invoice['amount'], 2); ?></td>
                                <td>
                                    <span class="badge badge-<?php 
                                        echo $invoice['status'] === 'Paid' ? 'success' : 
                                            ($invoice['status'] === 'Pending' ? 'warning' : 
                                            ($invoice['status'] === 'Draft' ? 'info' : 'danger')); 
                                    ?>">
                                        <?php echo $invoice['status']; ?>
                                    </span>
                                </td>
                                <td><?php echo date('d M Y', strtotime($invoice['issue_date'])); ?></td>
                                <td><?php echo date('d M Y', strtotime($invoice['due_date'])); ?></td>
                                <td>
                                    <div class="d-flex gap-10">
                                        <a href="/invoices/view.php?id=<?php echo $invoice['id']; ?>" class="btn btn-outline" title="View">
                                            <i class="fas fa-eye"></i>
                                        </a>
                                        <a href="/invoices/edit.php?id=<?php echo $invoice['id']; ?>" class="btn btn-outline" title="Edit">
                                            <i class="fas fa-edit"></i>
                                        </a>
                                        <a href="/invoices/print.php?id=<?php echo $invoice['id']; ?>" class="btn btn-outline" title="Print">
                                            <i class="fas fa-print"></i>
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