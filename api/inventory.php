<?php
/**
 * Inventory API Endpoint
 * 
 * GET  /api/inventory.php         - List all items
 * GET  /api/inventory.php?id=123  - Get single item
 * POST /api/inventory.php         - Create/Update/Delete items
 * 
 * POST actions:
 *   { "action": "create", "name": "...", "category": "...", "price": 0, "quantity": 0 }
 *   { "action": "update", "id": 123, "name": "...", ... }
 *   { "action": "delete", "id": 123 }
 */

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/auth.php';

$method = $_SERVER['REQUEST_METHOD'];

// =====================================================
// GET - Retrieve inventory items
// =====================================================
if ($method === 'GET') {
    // Single item by ID
    if (isset($_GET['id'])) {
        $id = (int)$_GET['id'];
        $stmt = $conn->prepare("SELECT * FROM inventory WHERE id = ?");
        $stmt->bind_param("i", $id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Item not found']);
            exit;
        }
        
        $item = $result->fetch_assoc();
        $item['id'] = (int)$item['id'];
        $item['price'] = (float)$item['price'];
        $item['quantity'] = (int)$item['quantity'];
        
        echo json_encode(['success' => true, 'data' => $item]);
        exit;
    }
    
    // List all items
    $sql = "SELECT * FROM inventory ORDER BY created_at DESC";
    $result = $conn->query($sql);
    
    $items = [];
    while ($row = $result->fetch_assoc()) {
        $row['id'] = (int)$row['id'];
        $row['price'] = (float)$row['price'];
        $row['quantity'] = (int)$row['quantity'];
        $items[] = $row;
    }
    
    echo json_encode(['success' => true, 'data' => $items]);
    exit;
}

// =====================================================
// POST - Create, Update, Delete inventory items
// =====================================================
if ($method === 'POST') {
    // Require authentication for modifications
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Invalid JSON input']);
        exit;
    }
    
    $action = $input['action'] ?? '';
    
    // -------------------------------------------------
    // CREATE new item
    // -------------------------------------------------
    if ($action === 'create') {
        // Validate required fields
        $name = trim($input['name'] ?? '');
        $category = $input['category'] ?? 'other';
        $price = (float)($input['price'] ?? 0);
        $quantity = (int)($input['quantity'] ?? 0);
        $description = trim($input['description'] ?? '');
        $sku = trim($input['sku'] ?? '');
        $imageUrl = trim($input['image_url'] ?? '');
        
        if (empty($name)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Item name is required']);
            exit;
        }
        
        if ($price < 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Price cannot be negative']);
            exit;
        }
        
        if ($quantity < 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Quantity cannot be negative']);
            exit;
        }
        
        // Validate category
        $validCategories = ['ring', 'necklace', 'bracelet', 'earring', 'watch', 'other'];
        if (!in_array($category, $validCategories)) {
            $category = 'other';
        }
        
        // Generate SKU if not provided
        if (empty($sku)) {
            $prefix = strtoupper(substr($category, 0, 4));
            $sku = $prefix . '-' . str_pad(mt_rand(1, 9999), 4, '0', STR_PAD_LEFT);
        }
        
        $stmt = $conn->prepare(
            "INSERT INTO inventory (name, category, description, price, quantity, sku, image_url) 
             VALUES (?, ?, ?, ?, ?, ?, ?)"
        );
        $stmt->bind_param("sssdisd", $name, $category, $description, $price, $quantity, $sku, $imageUrl);
        
        if ($stmt->execute()) {
            $newId = $conn->insert_id;
            
            // Fetch the created item
            $stmt2 = $conn->prepare("SELECT * FROM inventory WHERE id = ?");
            $stmt2->bind_param("i", $newId);
            $stmt2->execute();
            $item = $stmt2->get_result()->fetch_assoc();
            $item['id'] = (int)$item['id'];
            $item['price'] = (float)$item['price'];
            $item['quantity'] = (int)$item['quantity'];
            
            echo json_encode([
                'success' => true,
                'message' => 'Item created successfully',
                'data' => $item
            ]);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to create item: ' . $conn->error]);
        }
        exit;
    }
    
    // -------------------------------------------------
    // UPDATE existing item
    // -------------------------------------------------
    if ($action === 'update') {
        $id = (int)($input['id'] ?? 0);
        
        if ($id <= 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Valid item ID is required']);
            exit;
        }
        
        // Check item exists
        $checkStmt = $conn->prepare("SELECT id FROM inventory WHERE id = ?");
        $checkStmt->bind_param("i", $id);
        $checkStmt->execute();
        if ($checkStmt->get_result()->num_rows === 0) {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Item not found']);
            exit;
        }
        
        // Build dynamic update query
        $updates = [];
        $types = "";
        $values = [];
        
        if (isset($input['name'])) {
            $updates[] = "name = ?";
            $types .= "s";
            $values[] = trim($input['name']);
        }
        if (isset($input['category'])) {
            $updates[] = "category = ?";
            $types .= "s";
            $values[] = $input['category'];
        }
        if (isset($input['description'])) {
            $updates[] = "description = ?";
            $types .= "s";
            $values[] = trim($input['description']);
        }
        if (isset($input['price'])) {
            $updates[] = "price = ?";
            $types .= "d";
            $values[] = (float)$input['price'];
        }
        if (isset($input['quantity'])) {
            $updates[] = "quantity = ?";
            $types .= "i";
            $values[] = (int)$input['quantity'];
        }
        if (isset($input['sku'])) {
            $updates[] = "sku = ?";
            $types .= "s";
            $values[] = trim($input['sku']);
        }
        if (isset($input['image_url'])) {
            $updates[] = "image_url = ?";
            $types .= "s";
            $values[] = trim($input['image_url']);
        }
        
        if (empty($updates)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'No fields to update']);
            exit;
        }
        
        $sql = "UPDATE inventory SET " . implode(", ", $updates) . " WHERE id = ?";
        $types .= "i";
        $values[] = $id;
        
        $stmt = $conn->prepare($sql);
        $stmt->bind_param($types, ...$values);
        
        if ($stmt->execute()) {
            // Fetch updated item
            $stmt2 = $conn->prepare("SELECT * FROM inventory WHERE id = ?");
            $stmt2->bind_param("i", $id);
            $stmt2->execute();
            $item = $stmt2->get_result()->fetch_assoc();
            $item['id'] = (int)$item['id'];
            $item['price'] = (float)$item['price'];
            $item['quantity'] = (int)$item['quantity'];
            
            echo json_encode([
                'success' => true,
                'message' => 'Item updated successfully',
                'data' => $item
            ]);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to update item']);
        }
        exit;
    }
    
    // -------------------------------------------------
    // DELETE item
    // -------------------------------------------------
    if ($action === 'delete') {
        $id = (int)($input['id'] ?? 0);
        
        if ($id <= 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Valid item ID is required']);
            exit;
        }
        
        // Check if item has transactions (optional: prevent deletion)
        $checkTxn = $conn->prepare("SELECT COUNT(*) as cnt FROM transactions WHERE item_id = ?");
        $checkTxn->bind_param("i", $id);
        $checkTxn->execute();
        $txnCount = $checkTxn->get_result()->fetch_assoc()['cnt'];
        
        if ($txnCount > 0) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'error' => "Cannot delete item with $txnCount transaction(s). Consider setting quantity to 0 instead."
            ]);
            exit;
        }
        
        $stmt = $conn->prepare("DELETE FROM inventory WHERE id = ?");
        $stmt->bind_param("i", $id);
        
        if ($stmt->execute() && $stmt->affected_rows > 0) {
            echo json_encode([
                'success' => true,
                'message' => 'Item deleted successfully'
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Item not found or already deleted']);
        }
        exit;
    }
    
    // Unknown action
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid action. Use: create, update, or delete']);
    exit;
}

// Method not allowed
http_response_code(405);
echo json_encode(['success' => false, 'error' => 'Method not allowed']);
