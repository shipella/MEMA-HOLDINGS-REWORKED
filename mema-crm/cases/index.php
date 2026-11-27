<?php
require_once __DIR__ . '/../config/init.php';
require_once __DIR__ . '/../includes/header.php';

// Get all cases with related data
$conn = connectDB();

// Handle search and filters
$search = $_GET['search'] ?? '';
$status = $_GET['status'] ?? '';
$priority = $_GET['priority'] ?? '';

// Build query
$sql = "SELECT c.*, a.account_number, a.customer_name as account_name, u.name as assigned_to_name 
        FROM cases c 
        LEFT JOIN accounts a ON c.account_id = a.id 
        LEFT JOIN users u ON c.assigned_to = u.id 
        WHERE 1=1";

$params = [];
$types = "";

if (!empty($search)) {
    $sql .= " AND (c.title LIKE ? OR c.description LIKE ? OR a.account_number LIKE ? OR a.customer_name LIKE ?)";
    $searchParam = "%$search%";
    $params[] = $searchParam;
    $params[] = $searchParam;
    $params[] = $searchParam;
    $params[] = $searchParam;
    $types .= "ssss";
}

if (!empty($status)) {
    $sql .= " AND c.status = ?";
    $params[] = $status;
    $types .= "s";
}

if (!empty($priority)) {
    $sql .= " AND c.priority = ?";
    $params[] = $priority;
    $types .= "s";
}

$sql .= " ORDER BY 
          CASE 
            WHEN c.priority = 'Critical' THEN 1
            WHEN c.priority = 'High' THEN 2
            WHEN c.priority = 'Medium' THEN 3
            WHEN c.priority = 'Low' THEN 4
          END,
          c.created_at DESC";

$stmt = $conn->prepare($sql);

if (!empty($params)) {
    $stmt->bind_param($types, ...$params);
}

$stmt->execute();
$result = $stmt->get_result();
$cases = [];
while ($row = $result->fetch_assoc()) {
    $cases[] = $row;
}

$stmt->close();
closeDB($conn);
?>

<div class="d-flex justify-between align-center mb-20">
    <h1 class="page-title">Cases</h1>
    <a href="/cases/create.php" class="btn btn-primary">
        <i class="fas fa-plus btn-icon"></i> New Case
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
                    <input type="text" id="search" name="search" class="search-input" placeholder="Search cases..." value="<?php echo htmlspecialchars($search); ?>">
                </div>
            </div>
            
            <div class="form-group" style="min-width: 200px;">
                <label for="status" class="form-label">Status</label>
                <select id="status" name="status" class="form-control">
                    <option value="">All Statuses</option>
                    <option value="Open" <?php echo $status === 'Open' ? 'selected' : ''; ?>>Open</option>
                    <option value="In Progress" <?php echo $status === 'In Progress' ? 'selected' : ''; ?>>In Progress</option>
                    <option value="Resolved" <?php echo $status === 'Resolved' ? 'selected' : ''; ?>>Resolved</option>
                    <option value="Closed" <?php echo $status === 'Closed' ? 'selected' : ''; ?>>Closed</option>
                    <option value="Rejected" <?php echo $status === 'Rejected' ? 'selected' : ''; ?>>Rejected</option>
                </select>
            </div>
            
            <div class="form-group" style="min-width: 200px;">
                <label for="priority" class="form-label">Priority</label>
                <select id="priority" name="priority" class="form-control">
                    <option value="">All Priorities</option>
                    <option value="Low" <?php echo $priority === 'Low' ? 'selected' : ''; ?>>Low</option>
                    <option value="Medium" <?php echo $priority === 'Medium' ? 'selected' : ''; ?>>Medium</option>
                    <option value="High" <?php echo $priority === 'High' ? 'selected' : ''; ?>>High</option>
                    <option value="Critical" <?php echo $priority === 'Critical' ? 'selected' : ''; ?>>Critical</option>
                </select>
            </div>
            
            <div class="form-group d-flex align-center" style="margin-top: 25px;">
                <button type="submit" class="btn btn-primary">
                    <i class="fas fa-filter btn-icon"></i> Filter
                </button>
                <a href="/cases/index.php" class="btn btn-outline ml-10">
                    <i class="fas fa-times btn-icon"></i> Clear
                </a>
            </div>
        </form>
    </div>
</div>

<!-- Cases Table -->
<div class="card">
    <div class="card-body">
        <div class="table-container">
            <table class="table">
                <thead>
                    <tr>
                        <th>Title</th>
                        <th>Account</th>
                        <th>Status</th>
                        <th>Priority</th>
                        <th>Assigned To</th>
                        <th>Created</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php if (empty($cases)): ?>
                        <tr>
                            <td colspan="7" class="text-center">No cases found</td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($cases as $case): ?>
                            <tr>
                                <td><?php echo $case['title']; ?></td>
                                <td>
                                    <?php if ($case['account_id']): ?>
                                        <?php echo $case['account_name']; ?> (<?php echo $case['account_number']; ?>)
                                    <?php else: ?>
                                        N/A
                                    <?php endif; ?>
                                </td>
                                <td>
                                    <span class="badge badge-<?php 
                                        echo $case['status'] === 'Open' ? 'primary' : 
                                            ($case['status'] === 'In Progress' ? 'warning' : 
                                            ($case['status'] === 'Resolved' ? 'success' : 
                                            ($case['status'] === 'Closed' ? 'info' : 'danger'))); 
                                    ?>">
                                        <?php echo $case['status']; ?>
                                    </span>
                                </td>
                                <td>
                                    <span class="badge badge-<?php 
                                        echo $case['priority'] === 'Low' ? 'info' : 
                                            ($case['priority'] === 'Medium' ? 'primary' : 
                                            ($case['priority'] === 'High' ? 'warning' : 'danger')); 
                                    ?>">
                                        <?php echo $case['priority']; ?>
                                    </span>
                                </td>
                                <td><?php echo $case['assigned_to_name'] ?? 'Unassigned'; ?></td>
                                <td><?php echo date('d M Y', strtotime($case['created_at'])); ?></td>
                                <td>
                                    <div class="d-flex gap-10">
                                        <a href="/cases/view.php?id=<?php echo $case['id']; ?>" class="btn btn-outline" title="View">
                                            <i class="fas fa-eye"></i>
                                        </a>
                                        <a href="/cases/edit.php?id=<?php echo $case['id']; ?>" class="btn btn-outline" title="Edit">
                                            <i class="fas fa-edit"></i>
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