<?php
include '../../dbconn.php';
header('Content-Type: application/json; charset=UTF-8');

require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session(null);

$stmt = $conn->prepare("
    SELECT 
        p.product_id, 
        p.product_name, 
        p.price, 
        p.stock_quantity, 
        p.unit_type,
        p.product_image,
        c.category_name
    FROM product p
    INNER JOIN category c ON p.category_id = c.category_id
");

$stmt->execute();
$result = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode($result);
?>
