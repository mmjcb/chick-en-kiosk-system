<?php
// Include the database connection - path adjusted for actions/ folder
include '../../dbconn.php';

header("Content-Type: application/json; charset=UTF-8");

try {
    // 1. Get the payload from the JavaScript fetch request
    $data = json_decode(file_get_contents("php://input"), true);

    if (!isset($data['user_id'])) {
        throw new Exception("User ID is required for deletion.");
    }

    $target_user_id = $data['user_id'];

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
