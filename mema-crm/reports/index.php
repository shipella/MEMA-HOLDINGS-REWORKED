<?php
require_once __DIR__ . '/../config/init.php';
require_once __DIR__ . '/../includes/header.php';

// Get report data
$conn = connectDB();

// Sales by product type
$salesByProductSql = "SELECT c.plan_type, COUNT(*) as count, SUM(c.amount) as total 
                     FROM contracts c 
                     GROUP BY c.plan_type";
$salesByProductResult = $conn->query($salesByProductSql);
$salesByProduct = [];
while ($row = $salesByProductResult->fetch_assoc()) {
    $salesByProduct[] = $row;
}

// Sales by month
$salesByMonthSql = "SELECT DATE_FORMAT(c.created_at, '%Y-%m') as month, 
                    COUNT(*) as count, SUM(c.amount) as total 
                    FROM contracts c 
                    WHERE c.created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH) 
                    GROUP BY DATE_FORMAT(c.created_at, '%Y-%m') 
                    ORDER BY month ASC";
$salesByMonthResult = $conn->query($salesByMonthSql);
$salesByMonth = [];
while ($row = $salesByMonthResult->fetch_assoc()) {
    $salesByMonth[] = $row;
}

// Top performing users
$topUsersSql = "SELECT u.name, COUNT(c.id) as contracts_count, SUM(c.amount) as total_amount 
               FROM contracts c 
               JOIN users u ON c.created_by = u.id 
               GROUP BY c.created_by 
               ORDER BY total_amount DESC 
               LIMIT 5";
$topUsersResult = $conn->query($topUsersSql);
$topUsers = [];
while ($row = $topUsersResult->fetch_assoc()) {
    $topUsers[] = $row;
}

// Lead conversion rate
$leadConversionSql = "SELECT 
                      (SELECT COUNT(*) FROM leads) as total_leads,
                      (SELECT COUNT(*) FROM contracts) as total_contracts";
$leadConversionResult = $conn->query($leadConversionSql);
$leadConversion = $leadConversionResult->fetch_assoc();
$conversionRate = $leadConversion['total_leads'] > 0 ? 
                 ($leadConversion['total_contracts'] / $leadConversion['total_leads']) * 100 : 0;

closeDB($conn);

// Prepare chart data
$productLabels = [];
$productData = [];
foreach ($salesByProduct as $product) {
    $productLabels[] = $product['plan_type'];
    $productData[] = $product['total'];
}

$monthLabels = [];
$monthData = [];
foreach ($salesByMonth as $month) {
    $monthLabels[] = date('M Y', strtotime($month['month'] . '-01'));
    $monthData[] = $month['total'];
}
?>

<h1 class="page-title">Reports & Analytics</h1>

<!-- Report Filters -->
<div class="card mb-20">
    <div class="card-body">
        <form action="" method="GET" class="d-flex gap-20 flex-wrap">
            <div class="form-group" style="min-width: 200px;">
                <label for="report_type" class="form-label">Report Type</label>
                <select id="report_type" name="report_type" class="form-control">
                    <option value="sales">Sales Report</option>
                    <option value="leads">Leads Report</option>
                    <option value="performance">Performance Report</option>
                </select>
            </div>
            
            <div class="form-group" style="min-width: 150px;">
                <label for="date_from" class="form-label">Date From</label>
                <input type="date" id="date_from" name="date_from" class="form-control">
            </div>
            
            <div class="form-group" style="min-width: 150px;">
                <label for="date_to" class="form-label">Date To</label>
                <input type="date" id="date_to" name="date_to" class="form-control">
            </div>
            
            <div class="form-group d-flex align-center" style="margin-top: 25px;">
                <button type="submit" class="btn btn-primary">
                    <i class="fas fa-filter btn-icon"></i> Generate Report
                </button>
                <button type="button" class="btn btn-outline ml-10" id="exportBtn">
                    <i class="fas fa-download btn-icon"></i> Export
                </button>
            </div>
        </form>
    </div>
</div>

<!-- Dashboard Cards -->
<div class="dashboard-cards">
    <div class="stat-card">
        <div class="stat-icon">
            <i class="fas fa-chart-line"></i>
        </div>
        <div class="stat-title">Total Revenue</div>
        <div class="stat-value">TZS <?php echo number_format(array_sum($productData), 2); ?></div>
        <div class="stat-change positive">
            <i class="fas fa-arrow-up"></i> 15% from last month
        </div>
    </div>
    
    <div class="stat-card">
        <div class="stat-icon">
            <i class="fas fa-file-contract"></i>
        </div>
        <div class="stat-title">Total Contracts</div>
        <div class="stat-value"><?php echo $leadConversion['total_contracts']; ?></div>
        <div class="stat-change positive">
            <i class="fas fa-arrow-up"></i> 8% from last month
        </div>
    </div>
    
    <div class="stat-card">
        <div class="stat-icon">
            <i class="fas fa-percentage"></i>
        </div>
        <div class="stat-title">Conversion Rate</div>
        <div class="stat-value"><?php echo number_format($conversionRate, 1); ?>%</div>
        <div class="stat-change positive">
            <i class="fas fa-arrow-up"></i> 3% from last month
        </div>
    </div>
    
    <div class="stat-card">
        <div class="stat-icon">
            <i class="fas fa-user-tag"></i>
        </div>
        <div class="stat-title">Total Leads</div>
        <div class="stat-value"><?php echo $leadConversion['total_leads']; ?></div>
        <div class="stat-change positive">
            <i class="fas fa-arrow-up"></i> 12% from last month
        </div>
    </div>
</div>

<!-- Charts -->
<div class="row">
    <div class="col-md-6">
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">Sales by Product Type</h2>
            </div>
            <div class="card-body">
                <canvas id="productChart" height="300"></canvas>
            </div>
        </div>
    </div>
    
    <div class="col-md-6">
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">Monthly Sales Trend</h2>
            </div>
            <div class="card-body">
                <canvas id="monthlyChart" height="300"></canvas>
            </div>
        </div>
    </div>
</div>

<!-- Top Performers -->
<div class="card mt-20">
    <div class="card-header">
        <h2 class="card-title">Top Performing Sales Agents</h2>
    </div>
    <div class="card-body">
        <div class="table-container">
            <table class="table">
                <thead>
                    <tr>
                        <th>Agent Name</th>
                        <th>Contracts</th>
                        <th>Total Revenue</th>
                        <th>Performance</th>
                    </tr>
                </thead>
                <tbody>
                    <?php if (empty($topUsers)): ?>
                        <tr>
                            <td colspan="4" class="text-center">No data available</td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($topUsers as $user): ?>
                            <tr>
                                <td><?php echo $user['name']; ?></td>
                                <td><?php echo $user['contracts_count']; ?></td>
                                <td>TZS <?php echo number_format($user['total_amount'], 2); ?></td>
                                <td>
                                    <div class="progress" style="height: 8px; background-color: #e9ecef; border-radius: 4px; overflow: hidden;">
                                        <?php 
                                        $maxAmount = $topUsers[0]['total_amount'];
                                        $percentage = ($user['total_amount'] / $maxAmount) * 100;
                                        ?>
                                        <div class="progress-bar" style="width: <?php echo $percentage; ?>%; height: 100%; background-color: var(--primary-color);"></div>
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

<!-- Add Chart.js -->
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<script>
document.addEventListener('DOMContentLoaded', function() {
    // Product Chart
    const productCtx = document.getElementById('productChart').getContext('2d');
    const productChart = new Chart(productCtx, {
        type: 'doughnut',
        data: {
            labels: <?php echo json_encode($productLabels); ?>,
            datasets: [{
                data: <?php echo json_encode($productData); ?>,
                backgroundColor: [
                    '#e60000',
                    '#28a745',
                    '#17a2b8'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                }
            }
        }
    });
    
    // Monthly Chart
    const monthlyCtx = document.getElementById('monthlyChart').getContext('2d');
    const monthlyChart = new Chart(monthlyCtx, {
        type: 'line',
        data: {
            labels: <?php echo json_encode($monthLabels); ?>,
            datasets: [{
                label: 'Monthly Sales',
                data: <?php echo json_encode($monthData); ?>,
                borderColor: '#e60000',
                backgroundColor: 'rgba(230, 0, 0, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'top',
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
    
    // Export button
    document.getElementById('exportBtn').addEventListener('click', function() {
        alert('Report will be exported as PDF/Excel. This feature will be implemented in the next phase.');
    });
});
</script>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>