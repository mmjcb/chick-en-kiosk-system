<?php
session_start();
include '../../dbconn.php';

header("Content-Type: application/json; charset=UTF-8");

try {
    $data = json_decode(file_get_contents("php://input"), true);

    if (!$data || empty($data['username']) || empty($data['password'])) {
        throw new Exception("Please enter both username and password.");
    }

    $username = trim($data['username']);
    $password = $data['password'];
    $expectedRole = strtolower(trim((string)($data['expected_role'] ?? '')));

    $stmt = $conn->prepare("SELECT user_id, username, password, role FROM user WHERE LOWER(username) = LOWER(?) LIMIT 1");
    $stmt->execute([$username]);
    $userResult = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($userResult && password_verify($password, $userResult['password'])) {
        $actualRole = strtolower(trim((string)($userResult['role'] ?? '')));
        if ($expectedRole !== '' && $actualRole !== $expectedRole) {
            throw new Exception("Unauthorized login for this portal.");
        }

        // New authenticated session
        session_regenerate_id(true);

        $_SESSION['user_id'] = $userResult['user_id'];
        $_SESSION['username'] = $userResult['username'];
        $_SESSION['role'] = $userResult['role'];
        $_SESSION['session_token'] = bin2hex(random_bytes(32));
        $_SESSION['last_activity'] = time();

        $scriptName = isset($_SERVER['SCRIPT_NAME']) ? $_SERVER['SCRIPT_NAME'] : '';
        $projectRoot = rtrim(dirname(dirname(dirname($scriptName))), '/');
        if ($projectRoot === '.' || $projectRoot === '\\') {
            $projectRoot = '';
        }
        $redirectUrl = $projectRoot . "/dashboard/dashboard.html";

        // THE REDIRECT LOGIC IS NOW DEFINED HERE
        echo json_encode([
            "success" => true,
            "username" => $userResult['username'],
            "role" => $userResult['role'],
            "session_token" => $_SESSION['session_token'],
            "redirect" => $redirectUrl // PHP tells JS where to go
        ]);
    } else {
        throw new Exception("Invalid username or password.");
    }

} catch (Exception $e) {
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
?>
