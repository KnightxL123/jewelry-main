<?php
/**
 * CORS and Headers Configuration
 * Include this at the top of all API endpoints
 */

// Prevent direct access
if (basename($_SERVER['PHP_SELF']) === 'cors.php') {
    http_response_code(403);
    exit('Direct access not allowed');
}

// Set JSON content type
header('Content-Type: application/json; charset=utf-8');

// CORS headers - adjust for production
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}
