<?php
// Verifies admin credentials for sensitive actions (e.g., deleting a user).
// This does NOT change the current session; it only validates the provided credentials.

include '../../dbconn.php';

header("Content-Type: application/json; charset=UTF-8");

try {
    $data = json_decode(file_get_contents("php://input"), true);
    if (!$data) {
        throw new Exception("Invalid JSON payload");
    }

    $username = trim((string)($data['username'] ?? ''));
    $password = (string)($data['password'] ?? '');

    if ($username === '' || $password === '') {
        throw new Exception("Username and password are required");
    }

    $stmt = $conn->prepare("SELECT user_id, username, password, role FROM user WHERE LOWER(username) = LOWER(?) LIMIT 1");
    $stmt->execute([$username]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user || !password_verify($password, $user['password'])) {
        throw new Exception("Invalid admin credentials");
    }

    $role = strtolower(trim((string)($user['role'] ?? '')));
    if ($role !== 'admin') {
        throw new Exception("Admin access required");
    }

    echo json_encode([
        "success" => true,
        "user_id" => (int)$user['user_id'],
        "username" => (string)$user['username']
    ]);
} catch (Exception $e) {
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
