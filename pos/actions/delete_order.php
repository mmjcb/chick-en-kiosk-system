<?php
include '../../dbconn.php';
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session(null);

try {
    $data = json_decode(file_get_contents("php://input"), true);

    if (!$data) {
        $data = $_POST;
    }

    $sales_id = $data['sales_id'] ?? ($data['order_id'] ?? ($data['receipt_id'] ?? ''));

    if (is_string($sales_id) && preg_match('/^CEK-\d{8}-(\d+)$/i', $sales_id, $matches)) {
        $sales_id = (int) $matches[1];
    } elseif (is_string($sales_id) && preg_match('/^OR\d+$/i', $sales_id)) {
        $sales_id = (int) substr($sales_id, 2);
    }

    $sales_id = (int) $sales_id;

    if ($sales_id <= 0) {
        throw new Exception("Invalid sales ID");
    }

    $conn->beginTransaction();

    $salesStmt = $conn->prepare("SELECT sales_id, transaction_date FROM sales WHERE sales_id = ?");
    $salesStmt->execute([$sales_id]);
    $sale = $salesStmt->fetch(PDO::FETCH_ASSOC);

    if (!$sale) {
        throw new Exception("Sale not found");
    }

    $formatted_sales_id = "CEK-" . date("Ymd", strtotime($sale['transaction_date'])) . "-" . str_pad((string) $sales_id, 4, "0", STR_PAD_LEFT);

    $itemStmt = $conn->prepare("
        SELECT product_id, quantity
        FROM sales_item
        WHERE sales_id = ?
    ");
    $itemStmt->execute([$sales_id]);
    $items = $itemStmt->fetchAll(PDO::FETCH_ASSOC);

    $restoreStockStmt = $conn->prepare("
        UPDATE product
        SET stock_quantity = stock_quantity + ?
        WHERE product_id = ?
    ");

    foreach ($items as $item) {
        $restoreStockStmt->execute([
            $item['quantity'],
            $item['product_id']
        ]);
    }

    $deleteItemsStmt = $conn->prepare("DELETE FROM sales_item WHERE sales_id = ?");
    $deleteItemsStmt->execute([$sales_id]);

    $deleteSalesStmt = $conn->prepare("DELETE FROM sales WHERE sales_id = ?");
    $deleteSalesStmt->execute([$sales_id]);

    $conn->commit();

    echo json_encode([
        "success" => true,
        "sales_id" => $sales_id,
        "formatted_sales_id" => $formatted_sales_id,
        "order_id" => $sales_id,
        "receipt_id" => $formatted_sales_id,
        "message" => "Sale voided successfully"
    ]);

} catch (Exception $e) {
    if (isset($conn) && $conn->inTransaction()) {
        $conn->rollBack();
    }

    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
