<?php
include __DIR__ . '/../../dbconn.php';

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session(null);

try {
    $input = json_decode(file_get_contents("php://input"), true);
    if (!is_array($input)) {
        $input = $_POST;
    }

    $customer_name = trim((string) ($input['customer_name'] ?? ''));
    $branch_value = trim((string) ($input['branch'] ?? ''));
    $amount = floatval($input['amount'] ?? 0);
    $source_type = strtolower(trim((string) ($input['source_type'] ?? '')));

    if ($branch_value === '' || $amount <= 0) {
        throw new Exception("Missing or invalid fields");
    }

    if ($customer_name === '') {
        $customer_name = '';
    }

    if ($source_type === '') {
        $source_type = '';
    }

    // Resolve branch_id from either numeric id or location string
    if (ctype_digit($branch_value)) {
        $branch_id = (int) $branch_value;
    } else {
        $branchStmt = $conn->prepare("SELECT branch_id, location FROM branch WHERE location = ? LIMIT 1");
        $branchStmt->execute([$branch_value]);
        $branchRow = $branchStmt->fetch(PDO::FETCH_ASSOC);
        if (!$branchRow) {
            throw new Exception("Branch not found: " . $branch_value);
        }
        $branch_id = (int) $branchRow['branch_id'];
    }

    $stmt = $conn->prepare("
        INSERT INTO sales (
            user_id, branch_id, customer_name, transaction_date,
            total_amount, discount, payment_amount, change_amount,
            source_type
        ) VALUES (1, ?, ?, NOW(), ?, 0, ?, 0, ?)
    ");

    $stmt->execute([$branch_id, $customer_name, $amount, $amount, $source_type]);

    $sales_id = (int) $conn->lastInsertId();

    $saleStmt = $conn->prepare("
        SELECT
            s.sales_id,
            s.transaction_date,
            s.customer_name,
            b.location AS branch_location,
            CONCAT('CEK-', DATE_FORMAT(s.transaction_date, '%Y%m%d'), '-', LPAD(s.sales_id, 4, '0')) AS formatted_sales_id,
            s.total_amount,
            s.source_type
        FROM sales s
        INNER JOIN branch b ON s.branch_id = b.branch_id
        WHERE s.sales_id = ?
        LIMIT 1
    ");

    $saleStmt->execute([$sales_id]);
    $sale = $saleStmt->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "sale" => $sale
    ]);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
