<?php
include '../../dbconn.php';

$stmt = $conn->prepare("SELECT * FROM product");
$stmt->execute();

$result = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode($result);
?>