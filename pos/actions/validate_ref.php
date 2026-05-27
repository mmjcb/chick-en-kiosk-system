<?php
ob_start(); // ✅ capture ALL unwanted output

include '../../dbconn.php';

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session(null);
ini_set('display_errors', 0);
error_reporting(0);

try {
    $data = json_decode(file_get_contents("php://input"), true);

    if (!$data) {
        throw new Exception("Invalid JSON payload");
    }

    $payment_mode = strtolower(trim($data['payment_mode'] ?? ''));
    $reference_number = trim($data['reference_number'] ?? '');

    if (!in_array($payment_mode, ['gcash', 'grab'])) {
        throw new Exception("Invalid payment mode");
    }

    if ($reference_number === '') {
        ob_end_clean();
        echo json_encode([
            "success" => true,
            "message" => "Reference number is optional"
        ]);
        exit;
    }

    if ($payment_mode === 'grab') {
        if (!preg_match('/^[A-Za-z0-9]+$/', $reference_number)) {
            throw new Exception("Reference must contain letters and digits only");
        }
        if (strlen($reference_number) > 30) {
            throw new Exception("Reference cannot exceed 30 characters");
        }
    } else {
        if (!preg_match('/^\d+$/', $reference_number)) {
            throw new Exception("Reference must contain digits only");
        }
        if (strlen($reference_number) > 13) {
            throw new Exception("Reference cannot exceed 13 digits");
        }
    }

    $column = $payment_mode === 'grab' ? 'grab_ref' : 'gcash_ref';

    $stmt = $conn->prepare("SELECT sales_id FROM sales WHERE {$column} = ? LIMIT 1");
    $stmt->execute([$reference_number]);

    if ($stmt->fetch(PDO::FETCH_ASSOC)) {
        throw new Exception(ucfirst($payment_mode) . " reference already used");
    }

    // ✅ CLEAN OUTPUT
    ob_end_clean();

    echo json_encode([
        "success" => true,
        "message" => "Reference number is valid"
    ]);
    exit;

} catch (Exception $e) {

    ob_end_clean();

    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
    exit;
}
