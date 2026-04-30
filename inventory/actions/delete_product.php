<?php
include '../../dbconn.php';

$id = $_POST['id'];

$stmt = $conn->prepare("DELETE FROM product WHERE product_id = ?");

if ($stmt->execute([$id])) {
    echo "deleted";
} else {
    echo "error";
}
?>