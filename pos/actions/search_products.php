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
            p.product_id,
            p.product_name,
            p.price,
            p.stock_quantity,
            p.unit_type,
            p.product_image,
            c.category_name
        FROM product p
        INNER JOIN category c ON p.category_id = c.category_id
        WHERE
            p.product_name LIKE ?
            OR c.category_name LIKE ?
            OR p.product_id LIKE ?
        ORDER BY p.product_name ASC
    ");

    $stmt->execute([$search, $search, $search]);

    echo json_encode([
        "success" => true,
        "products" => $stmt->fetchAll(PDO::FETCH_ASSOC)
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
