<?php
include '../../dbconn.php';
header("Content-Type: application/json; charset=UTF-8");

try {
    $data = json_decode(file_get_contents("php://input"), true);

    if (!$data) throw new Exception("Invalid data received");

    $username = trim($data['username']);
    $role = $data['role'];
    $password = password_hash("chick-en-kiosk", PASSWORD_DEFAULT); // Default password hashed

    // Check if user exists
    $check = $conn->prepare("SELECT user_id FROM user WHERE username = ?");
    $check->execute([$username]);
    if ($check->fetch()) {
        throw new Exception("Username already exists");
    }

    // Insert into DB
    $stmt = $conn->prepare("INSERT INTO user (username, password, role) VALUES (?, ?, ?)");
    $result = $stmt->execute([$username, $password, $role]);

    if ($result) {
        echo json_encode(["success" => true, "message" => "User created successfully"]);
    } else {
        throw new Exception("Failed to save user");
    }

} catch (Exception $e) {
    echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
