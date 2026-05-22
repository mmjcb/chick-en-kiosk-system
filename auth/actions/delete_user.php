<?php
session_start();
// Include the database connection - path adjusted for actions/ folder
include '../../dbconn.php';

header("Content-Type: application/json; charset=UTF-8");

try {
    // 1. Get the payload from the JavaScript fetch request
    $data = json_decode(file_get_contents("php://input"), true);

    // 2. Authorization: allow either an Admin session OR verified Admin credentials
    $isAdminSession = (isset($_SESSION['role']) && strtolower((string)$_SESSION['role']) === 'admin');

    if (!$isAdminSession) {
        $adminUsername = trim((string)($data['admin_username'] ?? ''));
        $adminPassword = (string)($data['admin_password'] ?? '');

        if ($adminUsername === '' || $adminPassword === '') {
            throw new Exception("Unauthorized: Admin access required.");
        }

        $stmtAuth = $conn->prepare("SELECT user_id, password, role FROM user WHERE LOWER(username) = LOWER(?) LIMIT 1");
        $stmtAuth->execute([$adminUsername]);
        $adminRow = $stmtAuth->fetch(PDO::FETCH_ASSOC);

        if (
            !$adminRow ||
            !password_verify($adminPassword, (string)$adminRow['password']) ||
            strtolower(trim((string)($adminRow['role'] ?? ''))) !== 'admin'
        ) {
            throw new Exception("Unauthorized: Invalid admin credentials.");
        }

        // Bind the acting admin id into the session for safety checks in this request.
        // This does not grant a persistent login; it only avoids "delete yourself" bypass issues.
        $_SESSION['user_id'] = (int)$adminRow['user_id'];
        $_SESSION['role'] = 'Admin';
    }

    if (!isset($data['user_id'])) {
        throw new Exception("User ID is required for deletion.");
    }

    $target_user_id = $data['user_id'];

    // 3. Safety Check: Prevent the logged-in admin from deleting their own account
    if ($target_user_id == $_SESSION['user_id']) {
        throw new Exception("Safety Error: You cannot delete your own account while logged in.");
    }

    // 4. Delete the user from the 'user' table
    $stmt = $conn->prepare("DELETE FROM user WHERE user_id = ?");
    $result = $stmt->execute([$target_user_id]);

    if ($result) {
        echo json_encode([
            "success" => true,
            "message" => "User deleted successfully."
        ]);
    } else {
        throw new Exception("Failed to delete user from database.");
    }

} catch (Exception $e) {
    // Return the error message to your JavaScript toast
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
?>
