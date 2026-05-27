<?php
include __DIR__ . '/../../dbconn.php';

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session(null);

try {
    $query = trim((string) ($_GET['q'] ?? ''));
    $search = '%' . $query . '%';

    $stmt = $conn->prepare("
        SELECT
            customer_name,
            COUNT(*) AS sales_count,
            MAX(transaction_date) AS last_transaction
        FROM sales
        WHERE customer_name IS NOT NULL
            AND customer_name <> ''
            AND customer_name LIKE ?
        GROUP BY customer_name
        ORDER BY last_transaction DESC, customer_name ASC
        LIMIT 20
    ");

    $stmt->execute([$search]);

    echo json_encode([
        "success" => true,
        "customers" => $stmt->fetchAll(PDO::FETCH_ASSOC)
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
