<?php
require_once __DIR__ . '/../config/init.php';
require_once __DIR__ . '/../includes/header.php';

// Get dashboard statistics
$conn = connectDB();

// Total leads
$leadsSql = "SELECT COUNT(*) as total FROM leads";
$leadsResult = $conn->query($leadsSql);
$totalLeads = $leadsResult->fetch_assoc()['total'];

// Total opportunities
$opportunitiesSql = "SELECT COUNT(*) as total FROM opportunities";
$opportunitiesResult = $conn->query($opportunitiesSql);
$totalOpportunities = $opportunitiesResult->fetch_assoc()['total'];

// Total contracts
$contractsSql = "SELECT COUNT(*) as total FROM contracts";
$contractsResult = $conn->query($contractsSql);
$totalContracts = $contractsResult->fetch_assoc()['total'];

// Total revenue
$revenueSql = "SELECT SUM(amount) as total FROM contracts";
$revenueResult = $conn->query($revenueSql);
$totalRevenue = $revenueResult->fetch_assoc()['total'] ?? 0;

// Recent leads
$recentLeadsSql = "SELECT l.*, p.name as product_name, u.name as assigned_to_name 
                  FROM leads l 
                  LEFT JOIN products p ON l.product_id = p.id 
                  LEFT JOIN users u ON l.assigned_to = u.id 
                  ORDER BY l.created_at DESC LIMIT 5";
$recentLeadsResult = $conn->query($recentLeadsSql);
$recentLeads = [];
while ($row = $recentLeadsResult->fetch_assoc()) {
    $recentLeads[] = $row;
}

// Recent opportunities
$recentOpportunitiesSql = "SELECT o.*, u.name as assigned_to_name 
                          FROM opportunities o 
                          LEFT JOIN users u ON o.assigned_to = u.id 
                          ORDER BY o.created_at DESC LIMIT 5";
$recentOpportunitiesResult = $conn->query($recentOpportunitiesSql);
$recentOpportunities = [];
while ($row = $recentOpportunitiesResult->fetch_assoc()) {
    $recentOpportunities[] = $row;
}

closeDB($conn);
?>

<h1 class="page-title">Dashboard</h1>

<!-- Stats Cards -->
<div class="dashboard-cards">
    <div class="stat-card">
        <div class="stat-icon">
            <i class="fas fa-user-tag"></i>
        </div>
        <div class="stat-title">Total Leads</div>
        <div class="stat-value"><?php echo $totalLeads; ?></div>
        <div class="stat-change positive">
            <i class="fas fa-arrow-up"></i> 12% from last month
        </div>
    </div>
    
    <div class="stat-card">
        <div class="stat-icon">
            <i class="fas fa-lightbulb"></i>
        </div>
        <div class="stat-title">Opportunities</div>
        <div class="stat-value"><?php echo $totalOpportunities; ?></div>
        <div class="stat-change positive">
            <i class="fas fa-arrow-up"></i> 8% from last month
        </div>
    </div>
    
    <div class="stat-card">
        <div class="stat-icon">
            <i class="fas fa-file-contract"></i>
        </div>
        <div class="stat-title">Contracts</div>
        <div class="stat-value"><?php echo $totalContracts; ?></div>
        <div class="stat-change positive">
            <i class="fas fa-arrow-up"></i> 5% from last month
        </div>
    </div>
    
    <div class="stat-card">
        <div class="stat-icon">
            <i class="fas fa-money-bill-wave"></i>
        </div>
        <div class="stat-title">Total Revenue</div>
        <div class="stat-value">TZS <?php echo number_format($totalRevenue, 2); ?></div>
        <div class="stat-change positive">
            <i class="fas fa-arrow-up"></i> 15% from last month
        </div>
    </div>
</div>

<!-- Recent Activity -->
<div class="row">
    <div class="col-md-6">
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">Recent Leads</h2>
                <a href="/leads/index.php" class="btn btn-outline">View All</a>
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Product</th>
                                <th>Status</th>
                                <th>Assigned To</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php if (empty($recentLeads)): ?>
                                <tr>
                                    <td colspan="4" class="text-center">No leads found</td>
                                </tr>
                            <?php else: ?>
                                <?php foreach ($recentLeads as $lead): ?>
                                    <tr>
                                        <td><?php echo $lead['name']; ?></td>
                                        <td><?php echo $lead['product_name'] ?? 'N/A'; ?></td>
                                        <td>
                                            <span class="badge badge-<?php 
                                                echo $lead['status'] === 'New' ? 'primary' : 
                                                    ($lead['status'] === 'In Progress' ? 'info' : 
                                                    ($lead['status'] === 'Qualified' ? 'success' : 
                                                    ($lead['status'] === 'Closed Won' ? 'success' : 'danger'))); 
                                            ?>">
                                                <?php echo $lead['status']; ?>
                                            </span>
                                        </td>
                                        <td><?php echo $lead['assigned_to_name'] ?? 'Unassigned'; ?></td>
                                    </tr>
                                <?php endforeach; ?>
                            <?php endif; ?>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
    
    <div class="col-md-6">
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">Recent Opportunities</h2>
                <a href="/opportunities/index.php" class="btn btn-outline">View All</a>
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Business Type</th>
                                <th>Status</th>
                                <th>Assigned To</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php if (empty($recentOpportunities)): ?>
                                <tr>
                                    <td colspan="4" class="text-center">No opportunities found</td>
                                </tr>
                            <?php else: ?>
                                <?php foreach ($recentOpportunities as $opportunity): ?>
                                    <tr>
                                        <td><?php echo $opportunity['name']; ?></td>
                                        <td><?php echo $opportunity['business_type'] ?? 'N/A'; ?></td>
                                        <td>
                                            <span class="badge badge-<?php 
                                                echo $opportunity['status'] === 'New' ? 'primary' : 
                                                    ($opportunity['status'] === 'Contacted' ? 'info' : 
                                                    ($opportunity['status'] === 'Follow Up' ? 'warning' : 
                                                    ($opportunity['status'] === 'Converted' ? 'success' : 'danger'))); 
                                            ?>">
                                                <?php echo $opportunity['status']; ?>
                                            </span>
                                        </td>
                                        <td><?php echo $opportunity['assigned_to_name'] ?? 'Unassigned'; ?></td>
                                    </tr>
                                <?php endforeach; ?>
                            <?php endif; ?>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Performance Chart -->
<div class="card mt-20">
    <div class="card-header">
        <h2 class="card-title">Performance Overview</h2>
        <div class="btn-group">
            <button class="btn btn-outline active" data-period="week">Week</button>
            <button class="btn btn-outline" data-period="month">Month</button>
            <button class="btn btn-outline" data-period="quarter">Quarter</button>
        </div>
    </div>
    <div class="card-body">
        <canvas id="performanceChart" height="300"></canvas>
    </div>
</div>

<!-- Add Chart.js -->
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<script>
document.addEventListener('DOMContentLoaded', function() {
    // Sample data for the chart
    const ctx = document.getElementById('performanceChart').getContext('2d');
    const chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
                label: 'Leads',
                data: [5, 8, 12, 7, 10, 4, 6],
                borderColor: '#e60000',
                backgroundColor: 'rgba(230, 0, 0, 0.1)',
                tension: 0.4,
                fill: true
            }, {
                label: 'Opportunities',
                data: [3, 5, 7, 4, 6, 2, 3],
                borderColor: '#28a745',
                backgroundColor: 'rgba(40, 167, 69, 0.1)',
                tension: 0.4,
                fill: true
            }, {
                label: 'Contracts',
                data: [1, 2, 3, 2, 4, 1, 2],
                borderColor: '#17a2b8',
                backgroundColor: 'rgba(23, 162, 184, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'top',
                },
                title: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
    
    // Period buttons
    const periodButtons = document.querySelectorAll('[data-period]');
    periodButtons.forEach(button => {
        button.addEventListener('click', function() {
            periodButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            const period = this.getAttribute('data-period');
            let labels, data1, data2, data3;
            
            if (period === 'week') {
                labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                data1 = [5, 8, 12, 7, 10, 4, 6];
                data2 = [3, 5, 7, 4, 6, 2, 3];
                data3 = [1, 2, 3, 2, 4, 1, 2];
            } else if (period === 'month') {
                labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
                data1 = [25, 30, 35, 28];
                data2 = [15, 18, 20, 17];
                data3 = [8, 10, 12, 9];
            } else if (period === 'quarter') {
                labels = ['Jan', 'Feb', 'Mar'];
                data1 = [80, 95, 110];
                data2 = [45, 55, 60];
                data3 = [25, 30, 35];
            }
            
            chart.data.labels = labels;
            chart.data.datasets[0].data = data1;
            chart.data.datasets[1].data = data2;
            chart.data.datasets[2].data = data3;
            chart.update();
        });
    });
    
    // Add some sample notifications
    setTimeout(() => {
        addNotification('New Lead Assigned', 'You have been assigned a new lead: Maria Johnson', 'user-plus');
    }, 3000);
    
    setTimeout(() => {
        addNotification('Contract Status Updated', 'Contract #12345 has been activated', 'file-contract');
    }, 6000);
});
</script>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>