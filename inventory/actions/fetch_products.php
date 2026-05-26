<?php
require_once __DIR__ . '/../../auth/actions/session_guard.php';
// require_session('admin');

session_start();
if (!isset($_SESSION['role']) || !in_array($_SESSION['role'], ['admin', 'staff'])) {
    // Note: Use the exact key for your role in the session (e.g., 'role' or 'user_role')
    header("HTTP/1.1 403 Forbidden");
    exit;
}

include '../../dbconn.php';

$stmt = $conn->prepare("
    SELECT 
        p.product_id,
        p.product_name,
        p.price,
        p.stock_quantity,
        p.reorder_level,
        p.unit_type,
        p.category_id,
        p.product_image,
        c.category_name
    FROM product p
    LEFT JOIN category c ON p.category_id = c.category_id
    ORDER BY p.product_id ASC
");

$stmt->execute();

$result = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode($result);
?>
