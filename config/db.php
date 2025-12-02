<?php
/**
 * Database Configuration
 * Returns a MySQLi connection object
 * 
 * Usage: require_once __DIR__ . '/../config/db.php';
 *        Then use the global $conn variable
 */

// Prevent direct access
if (basename($_SERVER['PHP_SELF']) === 'db.php') {
    http_response_code(403);
    exit('Direct access not allowed');
}

// Database credentials
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');  // Default XAMPP has no password
define('DB_NAME', 'jewelry_db');

// Create connection
$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

// Check connection
if ($conn->connect_error) {
    // In production, log this instead of displaying
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database connection failed'
    ]);
    exit;
}

// Set charset to utf8mb4 for proper Unicode support
$conn->set_charset('utf8mb4');

// Optional: Set timezone
date_default_timezone_set('Asia/Manila');
