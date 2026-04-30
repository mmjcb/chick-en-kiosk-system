<?php
include '../../dbconn.php';

$id = $_POST['id'];
$amount = $_POST['amount'];

try {

    $stmt = $conn->prepare("
        UPDATE product 
        SET stock_quantity = stock_quantity + :amount 
        WHERE product_id = :id
    ");

    $stmt->bindParam(':amount', $amount);
    $stmt->bindParam(':id', $id);

    $stmt->execute();

    echo "success";

} catch (PDOException $e) {
    echo "error: " . $e->getMessage();
}
?>