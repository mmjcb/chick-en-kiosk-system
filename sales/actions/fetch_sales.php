<?php
include __DIR__ . '/../../dbconn.php';

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session(null);

try {
    $stmt = $conn->prepare("
        SELECT
            s.transaction_date,
            s.customer_name,
            b.location AS branch_location,
            s.sales_id,
            CONCAT('CEK-', DATE_FORMAT(s.transaction_date, '%Y%m%d'), '-', LPAD(s.sales_id, 4, '0')) AS formatted_sales_id,
            s.total_amount,
            s.source_type
        FROM sales s
        INNER JOIN branch b ON s.branch_id = b.branch_id
        ORDER BY s.transaction_date DESC, s.sales_id DESC
    ");

    $stmt->execute();

    echo json_encode([
        "success" => true,
        "sales" => $stmt->fetchAll(PDO::FETCH_ASSOC)
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
