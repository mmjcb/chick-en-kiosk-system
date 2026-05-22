<?php
session_start();
include '../../dbconn.php'; // Check if this path is correct relative to actions/
header("Content-Type: application/json; charset=UTF-8");

try {
    // Singular 'user' table as per your earlier files
    $stmt = $conn->query("SELECT user_id, username, role FROM user ORDER BY username ASC");
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($users);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["error" => $e->getMessage()]);
}
?>