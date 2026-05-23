<?php
require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session('admin');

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
");

$stmt->execute();

$result = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode($result);
?>
