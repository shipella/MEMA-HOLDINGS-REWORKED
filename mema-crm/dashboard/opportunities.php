<?php
require_once '../includes/header.php';

// Get opportunities from database
$conn = connectDB();

// Total opportunities
$totalSql = "SELECT COUNT(*) as total FROM opportunities";
$totalResult = $conn->query($totalSql);
$totalOpportunities = $totalResult->fetch_assoc()['total'] ?? 0;

// Conversion rate
$conversionSql = "SELECT 
                    (SELECT COUNT(*) FROM leads) / 
                    (SELECT COUNT(*) FROM opportunities) * 100 as rate";
$conversionResult = $conn->query($conversionSql);
$conversionRate = $conversionResult->fetch_assoc()['rate'] ?? 0;

// Get opportunities list
$opportunitiesSql = "SELECT * FROM opportunities ORDER BY created_at DESC LIMIT 10";
$opportunitiesResult = $conn->query($opportunitiesSql);
$opportunities = [];

if ($opportunitiesResult->num_rows > 0) {
    while ($row = $opportunitiesResult->fetch_assoc()) {
        $opportunities[] = $row;
    }
}

closeDB($conn);

// Handle file upload
$uploadMessage = '';
$uploadStatus = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_FILES['opportunities_file'])) {
    $file = $_FILES['opportunities_file'];
    // SECURITY: size cap 5MB + extension + MIME + magic-byte validation.
    // NOTE: ideally store uploads outside the webroot and serve via a
    // download script; UPLOAD_DIR is web-accessible legacy path.
    $maxBytes = 5 * 1024 * 1024;
    if ($file['error'] !== UPLOAD_ERR_OK) {
        $uploadStatus = 'error';
        $uploadMessage = 'File upload failed';
    } elseif ($file['size'] > $maxBytes) {
        $uploadStatus = 'error';
        $uploadMessage = 'File too large (max 5MB)';
    } else {
    // Check file type
    $fileType = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    $finfo = function_exists('finfo_open') ? finfo_open(FILEINFO_MIME_TYPE) : false;
    $detectedMime = $finfo ? finfo_file($finfo, $file['tmp_name']) : '';
    if ($finfo) { finfo_close($finfo); }
    $allowedExt = ['csv', 'xlsx', 'xls'];
    $allowedMime = [
        'text/csv', 'text/plain', 'application/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];
    $mimeOk = ($detectedMime === '' || in_array($detectedMime, $allowedMime, true));
    $fh = @fopen($file['tmp_name'], 'rb');
    $magic = $fh ? fread($fh, 8) : '';
    if ($fh) { fclose($fh); }
    // CSV (text) has no fixed magic; accept by ext+mime+size. xlsx=PK zip, xls=OLE.
    $magicOk = true;
    if ($fileType === 'xlsx') { $magicOk = (substr($magic, 0, 2) === 'PK'); }
    elseif ($fileType === 'xls') { $magicOk = (substr($magic, 0, 8) === "\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1"); }
    if (in_array($fileType, $allowedExt, true) && $mimeOk && $magicOk) {
        // Process file upload (in a real app, you would parse the file and insert data)
        $uploadDir = UPLOAD_DIR . 'opportunities/';
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }
        
        $fileName = uniqid() . '.' . $fileType;
        $filePath = $uploadDir . $fileName;
        
        if (move_uploaded_file($file['tmp_name'], $filePath)) {
            $uploadStatus = 'success';
            $uploadMessage = 'File uploaded successfully. Processing data...';
            
            // In a real app, you would process the file here
            // For now, we'll just simulate success
            setFlashMessage('success', 'Opportunities imported successfully');
            redirect('/dashboard/opportunities.php');
        } else {
            $uploadStatus = 'error';
            $uploadMessage = 'Failed to upload file';
        }
    } else {
        $uploadStatus = 'error';
        $uploadMessage = 'Invalid file type. Please upload CSV or Excel file';
    }
    } // end upload validation wrapper
}
?>

<div class="page-header">
    <h1 class="page-title">Opportunities</h1>
    <div class="page-actions">
        <button class="btn btn-outline" data-toggle="modal" data-target="importModal">
            <i class="fas fa-upload"></i>
            Import
        </button>
        <a href="../dashboard/opportunity-new.php" class="btn btn-primary">
            <i class="fas fa-plus"></i>
            New Opportunity
        </a>
    </div>
</div>

<!-- Stats Cards -->
<div class="stats-grid stats-grid-3">
    <div class="stat-card">
        <div class="stat-card-header">
            <h3>Total Opportunities</h3>
        </div>
        <div class="stat-card-body">
            <div class="stat-value"><?php echo number_format($totalOpportunities); ?></div>
            <div class="stat-change positive">
                <i class="fas fa-arrow-up"></i>
                <span>5.2% from last month</span>
            </div>
        </div>
    </div>
    
    <div class="stat-card">
        <div class="stat-card-header">
            <h3>Conversion Rate</h3>
        </div>
        <div class="stat-card-body">
            <div class="stat-value"><?php echo number_format($conversionRate, 1); ?>%</div>
            <div class="stat-change positive">
                <i class="fas fa-arrow-up"></i>
                <span>2.1% from last month</span>
            </div>
        </div>
    </div>
    
    <div class="stat-card">
        <div class="stat-card-header">
            <h3>Avg. Response Time</h3>
        </div>
        <div class="stat-card-body">
            <div class="stat-value">4.2 hours</div>
            <div class="stat-change positive">
                <i class="fas fa-arrow-down"></i>
                <span>0.5 hours from last month</span>
            </div>
        </div>
    </div>
</div>

<!-- Main Content Grid -->
<div class="content-grid">
    <!-- Opportunities List -->
    <div class="grid-col-2">
        <div class="card">
            <div class="card-header">
                <h2>Opportunities List</h2>
                <p>View and manage all potential leads</p>
            </div>
            <div class="card-body">
                <div class="filters">
                    <div class="search-filter">
                        <i class="fas fa-search"></i>
                        <input type="search" id="opportunitySearch" placeholder="Search opportunities...">
                    </div>
                    
                    <div class="select-filter">
                        <select id="statusFilter">
                            <option value="all">All Statuses</option>
                            <option value="New">New</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Follow Up">Follow Up</option>
                        </select>
                    </div>
                    
                    <div class="select-filter">
                        <select id="regionFilter">
                            <option value="all">All Regions</option>
                            <option value="Dar es Salaam">Dar es Salaam</option>
                            <option value="Arusha">Arusha</option>
                            <option value="Mwanza">Mwanza</option>
                            <option value="Dodoma">Dodoma</option>
                        </select>
                    </div>
                </div>
                
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Phone</th>
                                <th>Business Type</th>
                                <th>Location</th>
                                <th>Status</th>
                                <th>Assigned To</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php if (empty($opportunities)): ?>
                            <tr>
                                <td colspan="7" class="text-center">No opportunities found</td>
                            </tr>
                            <?php else: ?>
                                <?php foreach ($opportunities as $opportunity): ?>
                                <tr>
                                    <td class="font-medium"><?php echo htmlspecialchars($opportunity['name'] ?? '', ENT_QUOTES, 'UTF-8'); ?></td>
                                    <td><?php echo htmlspecialchars($opportunity['phone'] ?? '', ENT_QUOTES, 'UTF-8'); ?></td>
                                    <td><?php echo htmlspecialchars($opportunity['business_type'] ?? '', ENT_QUOTES, 'UTF-8'); ?></td>
                                    <td><?php echo htmlspecialchars($opportunity['district'] ?? '', ENT_QUOTES, 'UTF-8') . ', ' . htmlspecialchars($opportunity['region'] ?? '', ENT_QUOTES, 'UTF-8'); ?></td>
                                    <td>
                                        <span class="status-badge status-<?php echo htmlspecialchars(strtolower((string)($opportunity['status'] ?? '')), ENT_QUOTES, 'UTF-8'); ?>">
                                            <?php echo htmlspecialchars($opportunity['status'] ?? '', ENT_QUOTES, 'UTF-8'); ?>
                                        </span>
                                    </td>
                                    <td>
                                        <?php if (!empty($opportunity['assigned_to'])): ?>
                                            <?php echo htmlspecialchars($opportunity['assigned_to'] ?? '', ENT_QUOTES, 'UTF-8'); ?>
                                        <?php else: ?>
                                            <button class="btn btn-sm btn-ghost">
                                                <i class="fas fa-user-plus"></i>
                                                Assign
                                            </button>
                                        <?php endif; ?>
                                    </td>
                                    <td>
                                        <div class="dropdown">
                                            <button class="btn-icon dropdown-toggle">
                                                <i class="fas fa-ellipsis-h"></i>
                                            </button>
                                            <div class="dropdown-menu dropdown-menu-right">
                                                <a href="../dashboard/opportunity-view.php?id=<?php echo htmlspecialchars((string)($opportunity['id'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>">View details</a>
                                                <a href="../dashboard/opportunity-edit.php?id=<?php echo htmlspecialchars((string)($opportunity['id'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>">Edit</a>
                                                <a href="../dashboard/opportunity-assign.php?id=<?php echo htmlspecialchars((string)($opportunity['id'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>">Assign to agent</a>
                                                <div class="dropdown-divider"></div>
                                                <a href="../dashboard/opportunity-convert.php?id=<?php echo htmlspecialchars((string)($opportunity['id'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>">Convert to lead</a>
                                                <a href="../dashboard/opportunity-delete.php?id=<?php echo htmlspecialchars((string)($opportunity['id'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>" class="text-danger" onclick="return confirm('Are you sure you want to delete this opportunity?')">Delete</a>
                                            </div>
                                        </div>
                                    </td>
                                </tr>
                                <?php endforeach; ?>
                            <?php endif; ?>
                        </tbody>
                    </table>
                </div>
                
                <div class="pagination-container">
                    <div class="pagination-info">
                        Showing <strong>10</strong> of <strong><?php echo $totalOpportunities; ?></strong> opportunities
                    </div>
                    <div class="pagination">
                        <button class="btn btn-sm btn-icon">
                            <i class="fas fa-chevron-left"></i>
                        </button>
                        <button class="btn btn-sm btn-icon">
                            <i class="fas fa-chevron-right"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
    
    <!-- Upload Opportunities -->
    <div class="grid-col-1">
        <div class="card">
            <div class="card-header">
                <h2>Upload Opportunities</h2>
                <p>Import opportunities from Excel or CSV</p>
            </div>
            <div class="card-body">
                <form action="" method="POST" enctype="multipart/form-data" class="upload-form">
                    <div class="upload-area">
                        <div class="upload-icon">
                            <i class="fas fa-file-excel"></i>
                        </div>
                        <div class="upload-text">
                            <p class="upload-title">Upload opportunities file</p>
                            <p class="upload-description">CSV or Excel file with columns for name, phone, business type, district, and region</p>
                        </div>
                        <input type="file" id="opportunities_file" name="opportunities_file" class="file-input" accept=".csv,.xls,.xlsx">
                        <label for="opportunities_file" class="btn btn-outline">Select file</label>
                    </div>
                    
                    <?php if (!empty($uploadMessage)): ?>
                    <div class="upload-status upload-status-<?php echo htmlspecialchars($uploadStatus, ENT_QUOTES, 'UTF-8'); ?>">
                        <div class="upload-status-icon">
                            <?php if ($uploadStatus === 'success'): ?>
                                <i class="fas fa-check-circle"></i>
                            <?php else: ?>
                                <i class="fas fa-exclamation-circle"></i>
                            <?php endif; ?>
                        </div>
                        <div class="upload-status-text">
                            <p><?php echo htmlspecialchars($uploadMessage, ENT_QUOTES, 'UTF-8'); ?></p>
                        </div>
                    </div>
                    <?php endif; ?>
                    
                    <div id="file-info" class="file-info" style="display: none;">
                        <div class="file-preview">
                            <i class="fas fa-file-excel"></i>
                            <div class="file-details">
                                <p class="file-name"></p>
                                <p class="file-size"></p>
                            </div>
                        </div>
                        <button type="submit" class="btn btn-sm">
                            <i class="fas fa-upload"></i>
                            Upload
                        </button>
                    </div>
                    
                    <div class="template-section">
                        <h3>Template</h3>
                        <p>Download our template file to ensure your data is formatted correctly</p>
                        <a href="../assets/templates/opportunities-template.xlsx" class="btn btn-outline btn-block">
                            <i class="fas fa-file-excel"></i>
                            Download Template
                        </a>
                    </div>
                </form>
            </div>
        </div>
    </div>
</div>

<script>
document.addEventListener('DOMContentLoaded', function() {
    // File upload preview
    const fileInput = document.getElementById('opportunities_file');
    const fileInfo = document.getElementById('file-info');
    const fileName = document.querySelector('.file-name');
    const fileSize = document.querySelector('.file-size');
    
    fileInput.addEventListener('change', function() {
        if (this.files && this.files[0]) {
            const file = this.files[0];
            fileName.textContent = file.name;
            fileSize.textContent = (file.size / 1024).toFixed(2) + ' KB';
            fileInfo.style.display = 'flex';
        } else {
            fileInfo.style.display = 'none';
        }
    });
    
    // Dropdown toggle
    const dropdownToggles = document.querySelectorAll('.dropdown-toggle');
    dropdownToggles.forEach(toggle => {
        toggle.addEventListener('click', function() {
            const dropdown = this.nextElementSibling;
            dropdown.classList.toggle('show');
        });
    });
    
    // Close dropdowns when clicking outside
    document.addEventListener('click', function(event) {
        if (!event.target.matches('.dropdown-toggle')) {
            const dropdowns = document.querySelectorAll('.dropdown-menu');
            dropdowns.forEach(dropdown => {
                if (dropdown.classList.contains('show')) {
                    dropdown.classList.remove('show');
                }
            });
        }
    });
});
</script>

<?php require_once '../includes/footer.php'; ?>