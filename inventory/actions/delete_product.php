<?php
require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session('admin');

include '../../dbconn.php';

header('Content-Type: application/json');

$id = $_POST['id'] ?? null;

if (!$id) {
    echo json_encode(["status" => "error", "message" => "Missing ID"]);
    exit;
}

try {

    $stmt = $conn->prepare("DELETE FROM product WHERE product_id = ?");
    $stmt->execute([$id]);

    if ($stmt->rowCount() > 0) {
        echo json_encode(["status" => "success"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Not found"]);
    }

} catch (Exception $e) {

    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
?>