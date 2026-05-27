<?php
include __DIR__ . '/../../dbconn.php';

header("Content-Type: application/json; charset=UTF-8");

try {
    $stmt = $conn->prepare("
        SELECT COALESCE(MAX(sales_id), 0) + 1 AS next_id
        FROM sales
        WHERE DATE(transaction_date) = CURDATE()
    ");

    $stmt->execute();

    $row = $stmt->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "sales_id" => (int)$row["next_id"]
    ]);

} catch (Exception $e) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}