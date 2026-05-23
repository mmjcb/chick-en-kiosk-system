<?php
require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session('admin');

include '../../dbconn.php';

$id = $_POST['id'];

$stmt = $conn->prepare("DELETE FROM product WHERE product_id = ?");

if ($stmt->execute([$id])) {
    echo "deleted";
} else {
    echo "error";
}
?>
