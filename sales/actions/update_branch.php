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
    $branch_name = trim((string) ($input['branch_name'] ?? ''));
    $location = trim((string) ($input['location'] ?? ''));

    if ($branch_id <= 0 || $branch_name === '' || $location === '') {
        throw new Exception('Branch id, name, and location are required');
    }

    $existsStmt = $conn->prepare("SELECT branch_id FROM branch WHERE branch_id = ? LIMIT 1");
    $existsStmt->execute([$branch_id]);
    if (!$existsStmt->fetch(PDO::FETCH_ASSOC)) {
        throw new Exception('Branch not found');
    }

    $checkStmt = $conn->prepare("SELECT branch_id FROM branch WHERE location = ? AND branch_id <> ? LIMIT 1");
    $checkStmt->execute([$location, $branch_id]);
    if ($checkStmt->fetch(PDO::FETCH_ASSOC)) {
        throw new Exception('Branch location already exists');
    }

    $updateStmt = $conn->prepare("UPDATE branch SET branch_name = ?, location = ? WHERE branch_id = ?");
    $updateStmt->execute([$branch_name, $location, $branch_id]);

    echo json_encode(["success" => true]);
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
