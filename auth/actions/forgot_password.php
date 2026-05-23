<?php

error_reporting(E_ALL);
ini_set('display_errors', 1);

header("Content-Type: application/json; charset=UTF-8");

include '../../dbconn.php';

$conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

try {

    $data = json_decode(file_get_contents("php://input"), true);

    if (!$data) {
        throw new Exception("Invalid request.");
    }

    $username = trim($data['username'] ?? '');
    $new_password = trim($data['new_password'] ?? '');
    $expected_role = strtolower(trim($data['expected_role'] ?? ''));

    if (
        empty($username) ||
        empty($new_password) ||
        empty($expected_role)
    ) {
        throw new Exception("Missing required fields.");
    }

    // FIND USER
    $stmt = $conn->prepare("
        SELECT user_id, username, role
        FROM user
        WHERE LOWER(username) = LOWER(?)
        LIMIT 1
    ");

    $stmt->execute([$username]);

    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        throw new Exception("User account not found.");
    }

    $actual_role = strtolower(trim($user['role']));

    // ROLE VALIDATION
    if ($actual_role !== $expected_role) {

        if ($expected_role === "staff") {
            throw new Exception("You can only reset staff accounts.");
        }

        if ($expected_role === "admin") {
            throw new Exception("You can only reset admin accounts.");
        }

        throw new Exception("Unauthorized reset request.");
    }

    // HASH PASSWORD
    $hashedPassword = password_hash(
        $new_password,
        PASSWORD_DEFAULT
    );

    // UPDATE PASSWORD
    $update = $conn->prepare("
        UPDATE user
        SET password = ?
        WHERE user_id = ?
    ");

    $update->execute([
        $hashedPassword,
        $user['user_id']
    ]);

    echo json_encode([
        "success" => true,
        "message" => "Password updated successfully."
    ]);

} catch (Exception $e) {

    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
?>