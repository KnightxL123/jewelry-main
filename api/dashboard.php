<?php
/**
 * Dashboard Stats API Endpoint
 * GET /api/dashboard.php
 * 
 * Returns aggregated statistics for the dashboard:
 * - Total revenue
 * - Total transactions
 * - Total inventory items
 * - Low stock items
 * - Top selling products
 * - Recent transactions
 */

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

// Low stock threshold
$lowStockThreshold = isset($_GET['low_stock_threshold']) ? (int)$_GET['low_stock_threshold'] : 5;

// =====================================================
// Total Revenue
// =====================================================
$revenueResult = $conn->query("SELECT COALESCE(SUM(total_price), 0) as total FROM transactions WHERE payment_status = 'completed'");
$totalRevenue = (float)$revenueResult->fetch_assoc()['total'];

// =====================================================
// Total Transactions
// =====================================================
$txnCountResult = $conn->query("SELECT COUNT(*) as total FROM transactions");
$totalTransactions = (int)$txnCountResult->fetch_assoc()['total'];

// =====================================================
// Total Inventory Items
// =====================================================
$itemCountResult = $conn->query("SELECT COUNT(*) as total FROM inventory");
$totalItems = (int)$itemCountResult->fetch_assoc()['total'];

// Total stock quantity
$stockResult = $conn->query("SELECT COALESCE(SUM(quantity), 0) as total FROM inventory");
$totalStock = (int)$stockResult->fetch_assoc()['total'];

// =====================================================
// Low Stock Items
// =====================================================
$lowStockStmt = $conn->prepare("SELECT id, name, category, quantity, price FROM inventory WHERE quantity <= ? ORDER BY quantity ASC");
$lowStockStmt->bind_param("i", $lowStockThreshold);
$lowStockStmt->execute();
$lowStockResult = $lowStockStmt->get_result();

$lowStockItems = [];
while ($row = $lowStockResult->fetch_assoc()) {
    $row['id'] = (int)$row['id'];
    $row['quantity'] = (int)$row['quantity'];
    $row['price'] = (float)$row['price'];
    $lowStockItems[] = $row;
}
$lowStockCount = count($lowStockItems);

// =====================================================
// Top Selling Products (by quantity sold)
// =====================================================
$topSellingQuery = "
    SELECT 
        item_id,
        item_name,
        category,
        SUM(quantity) as total_sold,
        SUM(total_price) as total_revenue
    FROM transactions 
    WHERE payment_status = 'completed'
    GROUP BY item_id, item_name, category
    ORDER BY total_sold DESC
    LIMIT 5
";
$topSellingResult = $conn->query($topSellingQuery);

$topSelling = [];
while ($row = $topSellingResult->fetch_assoc()) {
    $row['item_id'] = (int)$row['item_id'];
    $row['total_sold'] = (int)$row['total_sold'];
    $row['total_revenue'] = (float)$row['total_revenue'];
    $topSelling[] = $row;
}

// =====================================================
// Recent Transactions (last 10)
// =====================================================
$recentResult = $conn->query("SELECT * FROM transactions ORDER BY created_at DESC LIMIT 10");

$recentTransactions = [];
while ($row = $recentResult->fetch_assoc()) {
    $row['id'] = (int)$row['id'];
    $row['item_id'] = (int)$row['item_id'];
    $row['quantity'] = (int)$row['quantity'];
    $row['unit_price'] = (float)$row['unit_price'];
    $row['total_price'] = (float)$row['total_price'];
    $recentTransactions[] = $row;
}

// =====================================================
// Sales by Category
// =====================================================
$categoryQuery = "
    SELECT 
        category,
        COUNT(*) as transaction_count,
        SUM(quantity) as items_sold,
        SUM(total_price) as revenue
    FROM transactions
    WHERE payment_status = 'completed'
    GROUP BY category
    ORDER BY revenue DESC
";
$categoryResult = $conn->query($categoryQuery);

$salesByCategory = [];
while ($row = $categoryResult->fetch_assoc()) {
    $row['transaction_count'] = (int)$row['transaction_count'];
    $row['items_sold'] = (int)$row['items_sold'];
    $row['revenue'] = (float)$row['revenue'];
    $salesByCategory[] = $row;
}

// =====================================================
// Today's Stats
// =====================================================
$todayRevenue = $conn->query("SELECT COALESCE(SUM(total_price), 0) as total FROM transactions WHERE DATE(created_at) = CURDATE() AND payment_status = 'completed'");
$todayTxnCount = $conn->query("SELECT COUNT(*) as total FROM transactions WHERE DATE(created_at) = CURDATE()");

$todayStats = [
    'revenue' => (float)$todayRevenue->fetch_assoc()['total'],
    'transactions' => (int)$todayTxnCount->fetch_assoc()['total']
];

// =====================================================
// Return all stats
// =====================================================
echo json_encode([
    'success' => true,
    'data' => [
        'totalRevenue' => $totalRevenue,
        'totalTransactions' => $totalTransactions,
        'totalItems' => $totalItems,
        'totalStock' => $totalStock,
        'lowStockCount' => $lowStockCount,
        'lowStockItems' => $lowStockItems,
        'topSelling' => $topSelling,
        'recentTransactions' => $recentTransactions,
        'salesByCategory' => $salesByCategory,
        'today' => $todayStats
    ]
]);
