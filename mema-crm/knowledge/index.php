<?php
require_once __DIR__ . '/../config/init.php';
require_once __DIR__ . '/../includes/header.php';

// Get knowledge base articles
$conn = connectDB();

// Handle search and filters
$search = $_GET['search'] ?? '';
$category = $_GET['category'] ?? '';

// Build query
$sql = "SELECT k.*, u.name as created_by_name 
        FROM knowledge_base k 
        LEFT JOIN users u ON k.created_by = u.id 
        WHERE 1=1";

$params = [];
$types = "";

if (!empty($search)) {
    $sql .= " AND (k.title LIKE ? OR k.content LIKE ?)";
    $searchParam = "%$search%";
    $params[] = $searchParam;
    $params[] = $searchParam;
    $types .= "ss";
}

if (!empty($category)) {
    $sql .= " AND k.category = ?";
    $params[] = $category;
    $types .= "s";
}

$sql .= " ORDER BY k.created_at DESC";

$stmt = $conn->prepare($sql);

if (!empty($params)) {
    $stmt->bind_param($types, ...$params);
}

$stmt->execute();
$result = $stmt->get_result();
$articles = [];
while ($row = $result->fetch_assoc()) {
    $articles[] = $row;
}

// Get categories
$categoriesSql = "SELECT DISTINCT category FROM knowledge_base WHERE category IS NOT NULL";
$categoriesResult = $conn->query($categoriesSql);
$categories = [];
while ($row = $categoriesResult->fetch_assoc()) {
    $categories[] = $row['category'];
}

$stmt->close();
closeDB($conn);
?>

<div class="d-flex justify-between align-center mb-20">
    <h1 class="page-title">Knowledge Base</h1>
    <?php if (isset($currentUser) && ($currentUser['role'] === 'admin' || $currentUser['role'] === 'manager')): ?>
    <a href="/knowledge/create.php" class="btn btn-primary">
        <i class="fas fa-plus btn-icon"></i> New Article
    </a>
    <?php endif; ?>
</div>

<!-- Search and Filters -->
<div class="card mb-20">
    <div class="card-body">
        <form action="" method="GET" class="d-flex gap-20 flex-wrap">
            <div class="form-group" style="flex: 1;">
                <label for="search" class="form-label">Search</label>
                <div class="search-container">
                    <i class="fas fa-search search-icon"></i>
                    <input type="text" id="search" name="search" class="search-input" placeholder="Search knowledge base..." value="<?php echo htmlspecialchars($search); ?>">
                </div>
            </div>
            
            <div class="form-group" style="min-width: 200px;">
                <label for="category" class="form-label">Category</label>
                <select id="category" name="category" class="form-control">
                    <option value="">All Categories</option>
                    <?php foreach ($categories as $cat): ?>
                        <option value="<?php echo $cat; ?>" <?php echo $category === $cat ? 'selected' : ''; ?>><?php echo $cat; ?></option>
                    <?php endforeach; ?>
                </select>
            </div>
            
            <div class="form-group d-flex align-center" style="margin-top: 25px;">
                <button type="submit" class="btn btn-primary">
                    <i class="fas fa-filter btn-icon"></i> Search
                </button>
                <a href="/knowledge/index.php" class="btn btn-outline ml-10">
                    <i class="fas fa-times btn-icon"></i> Clear
                </a>
            </div>
        </form>
    </div>
</div>

<!-- Knowledge Base Articles -->
<div class="row">
    <?php if (empty($articles)): ?>
        <div class="col-12">
            <div class="card">
                <div class="card-body text-center">
                    <p>No articles found. Try a different search or category.</p>
                </div>
            </div>
        </div>
    <?php else: ?>
        <?php foreach ($articles as $article): ?>
            <div class="col-md-6 col-lg-4 mb-20">
                <div class="card h-100">
                    <div class="card-header">
                        <h3 class="card-title"><?php echo $article['title']; ?></h3>
                    </div>
                    <div class="card-body">
                        <div class="mb-10">
                            <span class="badge badge-primary"><?php echo $article['category']; ?></span>
                        </div>
                        <p><?php echo substr(strip_tags($article['content']), 0, 150) . '...'; ?></p>
                    </div>
                    <div class="card-footer d-flex justify-between align-center">
                        <small>By <?php echo $article['created_by_name']; ?> on <?php echo date('d M Y', strtotime($article['created_at'])); ?></small>
                        <a href="/knowledge/view.php?id=<?php echo $article['id']; ?>" class="btn btn-outline">Read More</a>
                    </div>
                </div>
            </div>
        <?php endforeach; ?>
    <?php endif; ?>
</div>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>