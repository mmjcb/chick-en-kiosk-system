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

    $branch_name = trim((string) ($input['branch_name'] ?? ''));
    $location = trim((string) ($input['location'] ?? ''));

    if ($branch_name === '' || $location === '') {
        throw new Exception('Branch name and location are required');
    }

    $checkStmt = $conn->prepare("SELECT branch_id FROM branch WHERE location = ? LIMIT 1");
    $checkStmt->execute([$location]);
    if ($checkStmt->fetch(PDO::FETCH_ASSOC)) {
        throw new Exception('Branch location already exists');
    }

    $insertStmt = $conn->prepare("INSERT INTO branch (branch_name, location) VALUES (?, ?)");
    $insertStmt->execute([$branch_name, $location]);

    echo json_encode([
        "success" => true,
        "branch_id" => $conn->lastInsertId()
    ]);
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
