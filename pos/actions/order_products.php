<?php
include '../../dbconn.php';
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session(null);

try {
    $data = json_decode(file_get_contents("php://input"), true);
    if (!$data) throw new Exception("Invalid JSON payload");

    $conn->beginTransaction();

    $user_id = (int) ($data['user_id'] ?? 1);
    $branch_id = (int) ($data['branch_id'] ?? 1);
    $customer_name = trim((string) ($data['customer_name'] ?? 'Guest'));
    $remarks = trim((string) ($data['remarks'] ?? ''));

    // Payment Logic
    $source_type = strtolower(trim((string) ($data['payment_mode'] ?? 'cash')));
    $gcash_ref = ''; $grab_ref = '';

    if (in_array($source_type, ['gcash', 'grab'])) {
        $ref_num = trim((string)($data['gcash_ref'] ?? ''));
        if ($ref_num !== '') {
            // Validate ref format only when supplied
            if ($source_type === 'grab') {
                if (!preg_match('/^[A-Za-z0-9]+$/', $ref_num)) {
                    throw new Exception("Grab reference must contain letters and digits only");
                }
                if (strlen($ref_num) > 30) {
                    throw new Exception("Grab reference cannot exceed 30 characters");
                }
            } else {
                if (!preg_match('/^\d+$/', $ref_num)) {
                    throw new Exception("GCash reference must contain digits only");
                }
                if (strlen($ref_num) > 13) {
                    throw new Exception("GCash reference cannot exceed 13 digits");
                }
            }

            $col = ($source_type === 'grab') ? 'grab_ref' : 'gcash_ref';
            $refStmt = $conn->prepare("SELECT sales_id FROM sales WHERE $col = ? LIMIT 1");
            $refStmt->execute([$ref_num]);
            if ($refStmt->fetch()) throw new Exception("Reference already used");

            if ($source_type === 'grab') $grab_ref = $ref_num; else $gcash_ref = $ref_num;
        }
    }

    // Calculation Logic
    $subtotal = 0;
    foreach ($data['cart'] as $item) {
        $price = floatval($item['price']);
        $qty = (($item['type'] ?? '') === 'wholesale')
            ? (floatval($item['weight'] ?? 0) / 1000)
            : floatval($item['qty'] ?? 0);
        $subtotal += ($price * $qty);
    }

    $discount = floatval($data['discount'] ?? 0);
    $total_with_disc = $subtotal - $discount;
    $net_due = $subtotal - $discount;
    $amount_received = floatval($data['amount_received'] ?? 0);

    if ($amount_received < ($net_due - 0.01)) {
        throw new Exception("Insufficient payment. Due: ₱" . number_format($net_due, 2));
    }

    // Save Order
    $stmt = $conn->prepare("
        INSERT INTO sales (
            user_id, branch_id, customer_name, transaction_date, 
            total_amount, discount, total_with_disc, payment_amount, change_amount, 
            source_type, gcash_ref, grab_ref, remarks
        ) VALUES (?, ?, ?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");

    $stmt->execute([
        $user_id, $branch_id, $customer_name,
        $subtotal, $discount, $total_with_disc, $amount_received, ($amount_received - $net_due),
        $source_type, $gcash_ref, $grab_ref, $remarks
    ]);

    $sales_id = $conn->lastInsertId();
    $receipt_id = "CEK-" . date("Ymd") . "-" . str_pad($sales_id, 4, "0", STR_PAD_LEFT);

    // Items Logic
    $itemStmt = $conn->prepare("INSERT INTO sales_item (sales_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)");
    $lockStmt = $conn->prepare("SELECT stock_quantity FROM product WHERE product_id = ? FOR UPDATE");
    $stockStmt = $conn->prepare("UPDATE product SET stock_quantity = stock_quantity - ? WHERE product_id = ?");
    foreach ($data['cart'] as $item) {
        $qty = (($item['type'] ?? '') === 'wholesale')
            ? (floatval($item['weight'] ?? 0) / 1000)
            : floatval($item['qty'] ?? 0);

        if ($qty <= 0) {
            throw new Exception("Invalid quantity for product ID: " . ($item['id'] ?? ''));
        }

        // Decrement stock_quantity in product table (lock row to avoid race conditions)
        $lockStmt->execute([$item['id']]);
        $row = $lockStmt->fetch(PDO::FETCH_ASSOC);
        if (!$row) throw new Exception("Product not found: " . ($item['id'] ?? ''));

        $currentStock = floatval($row['stock_quantity']);
        if ($currentStock + 1e-9 < $qty) {
            throw new Exception("Insufficient stock for product ID: " . ($item['id'] ?? '') . ". Available: " . $currentStock);
        }

        $stockStmt->execute([$qty, $item['id']]);

        $u_price = floatval($item['price']);
        $itemStmt->execute([$sales_id, $item['id'], $qty, $u_price, ($u_price * $qty)]);
    }

    $conn->commit();

    echo json_encode([
        "success" => true,
        "receipt_id" => $receipt_id,
        "customer_name" => $customer_name,
        "subtotal" => $subtotal,
        "discount" => $discount,
        "total" => $net_due,
        "amount_received" => $amount_received,
        "change" => ($amount_received - $net_due),
        "gcash_ref" => $gcash_ref ?: $grab_ref,
        "items" => $data['cart']
    ]);

} catch (Exception $e) {
    if (isset($conn) && $conn->inTransaction()) $conn->rollBack();
    echo json_encode(["success" => false, "error" => $e->getMessage()]);
} 
