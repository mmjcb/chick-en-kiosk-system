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

    $branch_id = (int) ($input['branch_id'] ?? 0);
    if ($branch_id <= 0) {
        throw new Exception('Branch id is required');
    }

    $salesStmt = $conn->prepare("SELECT COUNT(*) FROM sales WHERE branch_id = ?");
    $salesStmt->execute([$branch_id]);
    if ((int) $salesStmt->fetchColumn() > 0) {
        throw new Exception('This branch already has sales records and cannot be deleted');
    }

    $deleteStmt = $conn->prepare("DELETE FROM branch WHERE branch_id = ?");
    $deleteStmt->execute([$branch_id]);

    if ($deleteStmt->rowCount() === 0) {
        throw new Exception('Branch not found');
    }

    echo json_encode(["success" => true]);
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
