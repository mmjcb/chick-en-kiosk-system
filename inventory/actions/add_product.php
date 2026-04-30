<?php
include '../../dbconn.php';

try {

    $name = $_POST['name'];
    $category = $_POST['category'];
    $price = $_POST['price'];
    $stock = $_POST['stock'];
    $unit = $_POST['unit_type'];

    // ✅ AUTO reorder logic (better than fixed 10)
    $reorder_level = $stock <= 5 ? "low stock" : "on stock";

    $stmt = $conn->prepare("
        INSERT INTO product 
        (category_id, product_name, price, stock_quantity, reorder_level, unit_type)
        VALUES (?, ?, ?, ?, ?, ?)
    ");

    $stmt->execute([
        $category,
        $name,
        $price,
        $stock,
        $reorder_level,
        $unit
    ]);

    echo "success";

} catch (PDOException $e) {
    echo "ERROR: " . $e->getMessage();
}
?>