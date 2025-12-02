<?php
/**
 * Transaction API Endpoint
 * 
 * GET  /api/transaction.php           - List all transactions
 * GET  /api/transaction.php?id=123    - Get single transaction
 * GET  /api/transaction.php?limit=10  - Get recent transactions
 * POST /api/transaction.php           - Create new transaction
 */

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/auth.php';

$method = $_SERVER['REQUEST_METHOD'];

// =====================================================
// GET - Retrieve transactions
// =====================================================
if ($method === 'GET') {
    // Single transaction by ID
    if (isset($_GET['id'])) {
        $id = (int)$_GET['id'];
        $stmt = $conn->prepare("SELECT * FROM transactions WHERE id = ?");
        $stmt->bind_param("i", $id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Transaction not found']);
            exit;
        }
        
        $txn = $result->fetch_assoc();
        $txn['id'] = (int)$txn['id'];
        $txn['item_id'] = (int)$txn['item_id'];
        $txn['quantity'] = (int)$txn['quantity'];
        $txn['unit_price'] = (float)$txn['unit_price'];
        $txn['total_price'] = (float)$txn['total_price'];
        
        echo json_encode(['success' => true, 'data' => $txn]);
        exit;
    }
    
    // List transactions with optional limit
    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 100;
    $limit = min($limit, 500); // Cap at 500
    
    $stmt = $conn->prepare("SELECT * FROM transactions ORDER BY created_at DESC LIMIT ?");
    $stmt->bind_param("i", $limit);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $transactions = [];
    while ($row = $result->fetch_assoc()) {
        $row['id'] = (int)$row['id'];
        $row['item_id'] = (int)$row['item_id'];
        $row['quantity'] = (int)$row['quantity'];
        $row['unit_price'] = (float)$row['unit_price'];
        $row['total_price'] = (float)$row['total_price'];
        $transactions[] = $row;
    }
    
    echo json_encode(['success' => true, 'data' => $transactions]);
    exit;
}

// =====================================================
// POST - Create new transaction
// =====================================================
if ($method === 'POST') {
    // Authentication disabled for development; re-enable requireAuth() in production
    // requireAuth();
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Invalid JSON input']);
        exit;
    }
    
    // Validate required fields
    $itemId = (int)($input['itemId'] ?? 0);
    $quantity = (int)($input['quantity'] ?? 0);
    $customerName = trim($input['customerName'] ?? '');
    $customerEmail = trim($input['customerEmail'] ?? '');
    $customerPhone = trim($input['customerPhone'] ?? '');
    $paymentMethod = $input['paymentMethod'] ?? 'cash';
    $notes = trim($input['notes'] ?? '');
    
    if ($itemId <= 0) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Valid item ID is required']);
        exit;
    }
    
    if ($quantity <= 0) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Quantity must be greater than 0']);
        exit;
    }
    
    if (empty($customerName)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Customer name is required']);
        exit;
    }
    
    // Validate payment method
    $validPaymentMethods = ['cash', 'credit_card', 'debit_card', 'gcash', 'maya', 'bank_transfer', 'other'];
    if (!in_array($paymentMethod, $validPaymentMethods)) {
        $paymentMethod = 'cash';
    }
    
    // Start transaction for data integrity
    $conn->begin_transaction();
    
    try {
        // Get item and check stock
        $stmt = $conn->prepare("SELECT id, name, category, price, quantity FROM inventory WHERE id = ? FOR UPDATE");
        $stmt->bind_param("i", $itemId);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            throw new Exception('Item not found');
        }
        
        $item = $result->fetch_assoc();
        
        if ((int)$item['quantity'] < $quantity) {
            throw new Exception('Insufficient stock. Available: ' . $item['quantity']);
        }
        
        // Calculate prices
        $unitPrice = (float)$item['price'];
        $totalPrice = $unitPrice * $quantity;
        
        // Generate transaction code
        $dateCode = date('Ymd');
        $countStmt = $conn->prepare("SELECT COUNT(*) as cnt FROM transactions WHERE DATE(created_at) = CURDATE()");
        $countStmt->execute();
        $dayCount = $countStmt->get_result()->fetch_assoc()['cnt'] + 1;
        $transactionCode = "TXN-{$dateCode}-" . str_pad($dayCount, 3, '0', STR_PAD_LEFT);
        
        // Insert transaction
        $userId = getCurrentUserId();
        $stmt = $conn->prepare(
            "INSERT INTO transactions 
             (transaction_code, item_id, item_name, category, quantity, unit_price, total_price, 
              customer_name, customer_email, customer_phone, payment_method, notes, created_by) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        );
        $stmt->bind_param(
            "sissiddsssssi",
            $transactionCode, $itemId, $item['name'], $item['category'], $quantity,
            $unitPrice, $totalPrice, $customerName, $customerEmail, $customerPhone,
            $paymentMethod, $notes, $userId
        );
        
        if (!$stmt->execute()) {
            throw new Exception('Failed to create transaction');
        }
        
        $transactionId = $conn->insert_id;
        
        // Update inventory quantity
        $newQuantity = (int)$item['quantity'] - $quantity;
        $updateStmt = $conn->prepare("UPDATE inventory SET quantity = ? WHERE id = ?");
        $updateStmt->bind_param("ii", $newQuantity, $itemId);
        
        if (!$updateStmt->execute()) {
            throw new Exception('Failed to update inventory');
        }
        
        // Commit transaction
        $conn->commit();
        
        // Fetch created transaction
        $fetchStmt = $conn->prepare("SELECT * FROM transactions WHERE id = ?");
        $fetchStmt->bind_param("i", $transactionId);
        $fetchStmt->execute();
        $transaction = $fetchStmt->get_result()->fetch_assoc();
        $transaction['id'] = (int)$transaction['id'];
        $transaction['item_id'] = (int)$transaction['item_id'];
        $transaction['quantity'] = (int)$transaction['quantity'];
        $transaction['unit_price'] = (float)$transaction['unit_price'];
        $transaction['total_price'] = (float)$transaction['total_price'];
        
        // Get updated item
        $itemStmt = $conn->prepare("SELECT * FROM inventory WHERE id = ?");
        $itemStmt->bind_param("i", $itemId);
        $itemStmt->execute();
        $updatedItem = $itemStmt->get_result()->fetch_assoc();
        $updatedItem['id'] = (int)$updatedItem['id'];
        $updatedItem['price'] = (float)$updatedItem['price'];
        $updatedItem['quantity'] = (int)$updatedItem['quantity'];
        
        echo json_encode([
            'success' => true,
            'message' => 'Transaction completed successfully',
            'data' => [
                'transaction' => $transaction,
                'updatedItem' => $updatedItem
            ]
        ]);
        
    } catch (Exception $e) {
        $conn->rollback();
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
    exit;
}

// Method not allowed
http_response_code(405);
echo json_encode(['success' => false, 'error' => 'Method not allowed']);
