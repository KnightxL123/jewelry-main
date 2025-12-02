<?php
/**
 * Check Authentication Status
 * GET /api/check-auth.php
 * 
 * Used by frontend to verify if user session is still valid
 * Response: { "success": true, "authenticated": true, "user": {...} }
 */

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

if (isLoggedIn()) {
    echo json_encode([
        'success' => true,
        'authenticated' => true,
        'user' => getCurrentUser()
    ]);
} else {
    echo json_encode([
        'success' => true,
        'authenticated' => false,
        'user' => null
    ]);
}
