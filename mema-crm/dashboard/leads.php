<?php
require_once '../includes/header.php';

// Get leads from database
$conn = connectDB();

// Total leads
$totalSql = "SELECT COUNT(*) as total FROM leads";
$totalResult = $conn->query($totalSql);
$totalLeads = $totalResult->fetch_assoc()['total'] ?? 0;

// Conversion rate
$conversionSql = "SELECT 
                    (SELECT COUNT(*) FROM contracts) / 
                    (SELECT COUNT(*) FROM leads) * 100 as rate";
$conversionResult = $conn->query($conversionSql);
$conversionRate = $conversionResult->fetch_assoc()['rate'] ?? 0;

// Average deal size
$dealSizeSql = "SELECT AVG(amount) as avg_deal FROM contracts";
$dealSizeResult = $conn->query($dealSizeSql);
$avgDealSize = $dealSizeResult->fetch_assoc()['avg_deal'] ?? 0;

// Get leads list
$leadsSql = "SELECT l.*, p.name as product_name 
             FROM leads l 
             LEFT JOIN products p ON l.product_id = p.id 
             ORDER BY l.created_at DESC LIMIT 10";
$leadsResult = $conn->query($leadsSql);
$leads = [];

if ($leadsResult->num_rows > 0) {
    while ($row = $leadsResult->fetch_assoc()) {
        $leads[] = $row;
    }
}

closeDB($conn);

// Handle form submission
$formMessage = '';
$formStatus = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Validate + cap inputs (error handling: reject empty/oversize).
    $name = substr(trim((string)($_POST['name'] ?? '')), 0, 120);
    $phone = substr(trim((string)($_POST['phone'] ?? '')), 0, 30);
    $planType = substr(trim((string)($_POST['planType'] ?? '')), 0, 60);
    $package = substr(trim((string)($_POST['package'] ?? '')), 0, 200);
    $location = substr(trim((string)($_POST['location'] ?? '')), 0, 500);
    if ($name === '' || $phone === '' || $planType === '' || $package === '' || $location === '') {
        $formStatus = 'error';
        $formMessage = 'All fields are required';
    }
    
    // Handle contract file upload
    $contractFile = $_FILES['contract'] ?? null;
    $contractPath = '';
    
    if ($contractFile && $contractFile['error'] === UPLOAD_ERR_OK) {
        // SECURITY: validate size (5MB), extension, MIME and magic bytes.
        // NOTE: ideally store uploads outside the webroot and serve via a
        // download script; CONTRACT_UPLOAD_DIR is web-accessible legacy path.
        $maxBytes = 5 * 1024 * 1024;
        if ($contractFile['size'] > $maxBytes) {
            $formStatus = 'error';
            $formMessage = 'Contract file too large (max 5MB)';
        } else {
        $fileType = strtolower(pathinfo($contractFile['name'], PATHINFO_EXTENSION));
        $finfo = function_exists('finfo_open') ? finfo_open(FILEINFO_MIME_TYPE) : false;
        $detectedMime = $finfo ? finfo_file($finfo, $contractFile['tmp_name']) : '';
        if ($finfo) { finfo_close($finfo); }
        $fh = @fopen($contractFile['tmp_name'], 'rb');
        $magic = $fh ? fread($fh, 4) : '';
        if ($fh) { fclose($fh); }
        $isPdf = ($fileType === 'pdf' && ($detectedMime === '' || $detectedMime === 'application/pdf') && substr($magic, 0, 4) === '%PDF');
        if ($isPdf) {
            $fileName = uniqid() . '.pdf';
            $filePath = CONTRACT_UPLOAD_DIR . $fileName;
            
            if (move_uploaded_file($contractFile['tmp_name'], $filePath)) {
                $contractPath = $fileName;
            } else {
                $formStatus = 'error';
                $formMessage = 'Failed to upload contract file';
            }
        } else {
            $formStatus = 'error';
            $formMessage = 'Invalid file type. Please upload a PDF file';
        }
        } // end size check
    }
    
    if (empty($formStatus)) {
        // Insert lead into database
        $conn = connectDB();
        
        // Get product ID based on plan type
        $productSql = "SELECT id FROM products WHERE type = ? LIMIT 1";
        $stmt = $conn->prepare($productSql);
        $stmt->bind_param("s", $planType);
        $stmt->execute();
        $productResult = $stmt->get_result();
        $productId = $productResult->fetch_assoc()['id'] ?? null;
        
        // Insert lead
        $insertSql = "INSERT INTO leads (name, phone, product_id, package, location, contract_file, status, created_at) 
                      VALUES (?, ?, ?, ?, ?, ?, 'New', NOW())";
        $stmt = $conn->prepare($insertSql);
        $status = 'New';
        $stmt->bind_param("ssssss", $name, $phone, $productId, $package, $location, $contractPath);
        
        if ($stmt->execute()) {
            setFlashMessage('success', 'Lead created successfully');
            redirect('/dashboard/leads.php');
        } else {
            $formStatus = 'error';
            $formMessage = 'Failed to create lead: ' . $conn->error;
        }
        
        closeDB($conn);
    }
}
?>

<div class="page-header">
    <h1 class="page-title">Leads</h1>
    <div class="page-actions">
        <a href="../dashboard/lead-new.php" class="btn btn-primary">
            <i class="fas fa-plus"></i>
            New Lead
        </a>
    </div>
</div>

<!-- Stats Cards -->
<div class="stats-grid stats-grid-3">
    <div class="stat-card">
        <div class="stat-card-header">
            <h3>Total Leads</h3>
        </div>
        <div class="stat-card-body">
            <div class="stat-value"><?php echo number_format($totalLeads); ?></div>
            <div class="stat-change positive">
                <i class="fas fa-arrow-up"></i>
                <span>12.3% from last month</span>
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
                <span>3.2% from last month</span>
            </div>
        </div>
    </div>
    
    <div class="stat-card">
        <div class="stat-card-header">
            <h3>Avg. Deal Size</h3>
        </div>
        <div class="stat-card-body">
            <div class="stat-value">TZS <?php echo number_format($avgDealSize); ?></div>
            <div class="stat-change positive">
                <i class="fas fa-arrow-up"></i>
                <span>5.1% from last month</span>
            </div>
        </div>
    </div>
</div>

<!-- Main Content Grid -->
<div class="content-grid">
    <!-- Leads List -->
    <div class="grid-col-2">
        <div class="card">
            <div class="card-header">
                <h2>Leads List</h2>
                <p>View and manage all your leads</p>
            </div>
            <div class="card-body">
                <div class="filters">
                    <div class="search-filter">
                        <i class="fas fa-search"></i>
                        <input type="search" id="leadSearch" placeholder="Search leads...">
                    </div>
                    
                    <div class="select-filter">
                        <select id="statusFilter">
                            <option value="all">All Statuses</option>
                            <option value="New">New</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Qualified">Qualified</option>
                            <option value="Closed Won">Closed Won</option>
                            <option value="Closed Lost">Closed Lost</option>
                        </select>
                    </div>
                    
                    <div class="select-filter">
                        <select id="planFilter">
                            <option value="all">All Plans</option>
                            <option value="FWA">FWA</option>
                            <option value="M2M">M2M</option>
                            <option value="Lipa">Lipa</option>
                        </select>
                    </div>
                </div>
                
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Plan Type</th>
                                <th>Package</th>
                                <th>Location</th>
                                <th>Status</th>
                                <th>Contract</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php if (empty($leads)): ?>
                            <tr>
                                <td colspan="7" class="text-center">No leads found</td>
                            </tr>
                            <?php else: ?>
                                <?php foreach ($leads as $lead): ?>
                                <tr>
                                    <td>
                                        <div>
                                            <div class="lead-name"><?php echo htmlspecialchars($lead['name'] ?? '', ENT_QUOTES, 'UTF-8'); ?></div>
                                            <div class="lead-phone"><?php echo htmlspecialchars($lead['phone'] ?? '', ENT_QUOTES, 'UTF-8'); ?></div>
                                        </div>
                                    </td>
                                    <td><?php echo htmlspecialchars($lead['product_name'] ?? '', ENT_QUOTES, 'UTF-8'); ?></td>
                                    <td><?php echo htmlspecialchars($lead['package'] ?? '', ENT_QUOTES, 'UTF-8'); ?></td>
                                    <td><?php echo htmlspecialchars($lead['location'] ?? '', ENT_QUOTES, 'UTF-8'); ?></td>
                                    <td>
                                        <span class="status-badge status-<?php echo htmlspecialchars(strtolower(str_replace(' ', '-', $lead['status'] ?? '')), ENT_QUOTES, 'UTF-8'); ?>">
                                            <?php echo htmlspecialchars($lead['status'] ?? '', ENT_QUOTES, 'UTF-8'); ?>
                                        </span>
                                    </td>
                                    <td>
                                        <?php if (!empty($lead['contract_file'])): ?>
                                            <a href="../uploads/contracts/<?php echo htmlspecialchars(rawurlencode($lead['contract_file']), ENT_QUOTES, 'UTF-8'); ?>" target="_blank" class="btn btn-sm btn-ghost">
                                                <i class="fas fa-file-pdf"></i>
                                                View
                                            </a>
                                        <?php else: ?>
                                            <span class="text-muted">No contract</span>
                                        <?php endif; ?>
                                    </td>
                                    <td>
                                        <div class="action-buttons">
                                            <a href="tel:<?php echo htmlspecialchars($lead['phone'] ?? '', ENT_QUOTES, 'UTF-8'); ?>" class="btn-icon" title="Call">
                                                <i class="fas fa-phone"></i>
                                            </a>
                                            <a href="mailto:<?php echo htmlspecialchars($lead['email'] ?? '', ENT_QUOTES, 'UTF-8'); ?>" class="btn-icon" title="Email">
                                                <i class="fas fa-envelope"></i>
                                            </a>
                                            <div class="dropdown">
                                                <button class="btn-icon dropdown-toggle">
                                                    <i class="fas fa-ellipsis-h"></i>
                                                </button>
                                                <div class="dropdown-menu dropdown-menu-right">
                                                    <a href="../dashboard/lead-view.php?id=<?php echo htmlspecialchars((string)($lead['id'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>">View details</a>
                                                    <a href="../dashboard/lead-edit.php?id=<?php echo htmlspecialchars((string)($lead['id'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>">Edit</a>
                                                    <a href="../dashboard/lead-upload.php?id=<?php echo htmlspecialchars((string)($lead['id'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>">Upload contract</a>
                                                    <div class="dropdown-divider"></div>
                                                    <a href="../dashboard/lead-delete.php?id=<?php echo htmlspecialchars((string)($lead['id'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>" class="text-danger" onclick="return confirm('Are you sure you want to delete this lead?')">Delete</a>
                                                </div>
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
                        Showing <strong>10</strong> of <strong><?php echo $totalLeads; ?></strong> leads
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
    
    <!-- Add New Lead -->
    <div class="grid-col-1">
        <div class="card">
            <div class="card-header">
                <h2>Add New Lead</h2>
                <p>Create a new lead and upload contract</p>
            </div>
            <div class="card-body">
                <?php if (!empty($formMessage)): ?>
                <div class="alert alert-<?php echo htmlspecialchars($formStatus, ENT_QUOTES, 'UTF-8'); ?>">
                    <?php echo htmlspecialchars($formMessage, ENT_QUOTES, 'UTF-8'); ?>
                </div>
                <?php endif; ?>
                
                <form action="" method="POST" enctype="multipart/form-data" class="form">
                    <div class="form-group">
                        <label for="name">Customer Name</label>
                        <input type="text" id="name" name="name" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="phone">Phone Number</label>
                        <input type="text" id="phone" name="phone" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="planType">Plan Type</label>
                        <select id="planType" name="planType" required>
                            <option value="">Select plan type</option>
                            <option value="FWA">FWA</option>
                            <option value="M2M">M2M</option>
                            <option value="Lipa">Lipa</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="package">Package</label>
                        <select id="package" name="package" required>
                            <option value="">Select package</option>
                            <option value="Up to 20Mbps">Up to 20Mbps</option>
                            <option value="Up to 30Mbps">Up to 30Mbps</option>
                            <option value="Up to 50Mbps">Up to 50Mbps</option>
                            <option value="Up to 100Mbps">Up to 100Mbps</option>
                            <option value="Up to 200Mbps">Up to 200Mbps</option>
                            <option value="Up to 350Mbps">Up to 350Mbps</option>
                            <option value="Voice + SMS Bundle">Voice + SMS Bundle</option>
                            <option value="SME Combo">SME Combo</option>
                            <option value="Standard Till">Standard Till</option>
                            <option value="Premium Till">Premium Till</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="location">Location</label>
                        <input type="text" id="location" name="location" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="contract">Upload Contract (PDF)</label>
                        <div class="file-upload">
                            <input type="file" id="contract" name="contract" accept=".pdf" class="file-input">
                            <label for="contract" class="file-label">
                                <i class="fas fa-upload"></i>
                                <span id="file-name">Select contract file</span>
                            </label>
                        </div>
                        <div id="file-info" class="file-info"></div>
                    </div>
                    
                    <button type="submit" class="btn btn-primary btn-block">Create Lead</button>
                </form>
            </div>
        </div>
    </div>
</div>

<script>
document.addEventListener('DOMContentLoaded', function() {
    // File upload preview
    const fileInput = document.getElementById('contract');
    const fileName = document.getElementById('file-name');
    const fileInfo = document.getElementById('file-info');
    
    fileInput.addEventListener('change', function() {
        if (this.files && this.files[0]) {
            const file = this.files[0];
            fileName.textContent = file.name;
            fileInfo.textContent = (file.size / 1024).toFixed(2) + ' KB';
        } else {
            fileName.textContent = 'Select contract file';
            fileInfo.textContent = '';
        }
    });
    
    // Dynamic package options based on plan type
    const planTypeSelect = document.getElementById('planType');
    const packageSelect = document.getElementById('package');
    
    planTypeSelect.addEventListener('change', function() {
        const planType = this.value;
        packageSelect.innerHTML = '';
        
        // Add default option
        const defaultOption = document.createElement('option');
        defaultOption.value = '';
        defaultOption.textContent = 'Select package';
        packageSelect.appendChild(defaultOption);
        
        if (planType === 'FWA') {
            const fwaOptions = [
                'Up to 20Mbps',
                'Up to 30Mbps',
                'Up to 50Mbps',
                'Up to 100Mbps',
                'Up to 200Mbps',
                'Up to 350Mbps'
            ];
            
            fwaOptions.forEach(option => {
                const optionElement = document.createElement('option');
                optionElement.value = option;
                optionElement.textContent = option;
                packageSelect.appendChild(optionElement);
            });
        } else if (planType === 'M2M') {
            const m2mOptions = [
                'Voice + SMS Bundle',
                'SME Combo'
            ];
            
            m2mOptions.forEach(option => {
                const optionElement = document.createElement('option');
                optionElement.value = option;
                optionElement.textContent = option;
                packageSelect.appendChild(optionElement);
            });
        } else if (planType === 'Lipa') {
            const lipaOptions = [
                'Standard Till',
                'Premium Till'
            ];
            
            lipaOptions.forEach(option => {
                const optionElement = document.createElement('option');
                optionElement.value = option;
                optionElement.textContent = option;
                packageSelect.appendChild(optionElement);
            });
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