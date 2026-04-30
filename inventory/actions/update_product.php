<?php
include '../../dbconn.php';

try {

    $id = $_POST['id'];
    $name = $_POST['name'];
    $category = $_POST['category'];
    $price = $_POST['price'];
    $stock = $_POST['stock'];
    $unit = $_POST['unit_type'];

    $stmt = $conn->prepare("
        UPDATE product 
        SET category_id = ?, 
            product_name = ?, 
            price = ?, 
            stock_quantity = ?, 
            unit_type = ?
        WHERE product_id = ?
    ");

    $stmt->execute([
        $category,
        $name,
        $price,
        $stock,
        $unit,
        $id
    ]);

    echo "success";

} catch (PDOException $e) {
    echo "ERROR: " . $e->getMessage();
}
?>
