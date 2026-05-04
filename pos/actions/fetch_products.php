<?php
include '../../dbconn.php';

header('Content-Type: application/json');

$stmt = $conn->prepare("
    SELECT 
        p.product_id, 
        p.product_name, 
        p.price, 
        p.stock_quantity, 
        p.unit_type,
        c.category_name
    FROM product p
    INNER JOIN category c ON p.category_id = c.category_id
");

$stmt->execute();
$result = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode($result);
?>
