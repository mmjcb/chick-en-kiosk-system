<?php
session_start();
// Include the database connection - Ensure this path is correct!
include '../../dbconn.php';

header("Content-Type: application/json; charset=UTF-8");

try {
    // 1. Get JSON data from JavaScript
    $data = json_decode(file_get_contents("php://input"), true);

    if (!$data || empty($data['username']) || empty($data['password'])) {
        throw new Exception("Please enter both username and password.");
    }

    $username = trim($data['username']);
    $password = $data['password'];

    // 2. Query the 'user' table (SINGULAR as requested)
    $stmt = $conn->prepare("SELECT user_id, username, password, role FROM user WHERE LOWER(username) = LOWER(?) LIMIT 1");
    $stmt->execute([$username]);
    $userResult = $stmt->fetch(PDO::FETCH_ASSOC);

    // 3. Verify user exists and password is correct
    if ($userResult && password_verify($password, $userResult['password'])) {

        // 4. Set Session variables
        $_SESSION['user_id'] = $userResult['user_id'];
        $_SESSION['username'] = $userResult['username'];
        $_SESSION['role'] = $userResult['role'];

        echo json_encode([
            "success" => true,
            "username" => $userResult['username'],
            "role" => $userResult['role']
        ]);
    } else {
        throw new Exception("Invalid username or password.");
    }

} catch (Exception $e) {
    // This catches database errors or logic errors
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
?>