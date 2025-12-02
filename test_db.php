<?php
// Include database configuration
require_once 'config/db.php';

// Test query
$sql = "SELECT 1";
$result = $conn->query($sql);

if ($result) {
    echo "<h2 style='color: green;'>Database connection successful!</h2>";
} else {
    echo "<h2 style='color: red;'>Error: " . $conn->error . "</h2>";
}

// Close connection
$conn->close();
?>
