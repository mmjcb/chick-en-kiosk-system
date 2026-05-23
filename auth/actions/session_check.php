<?php
declare(strict_types=1);

require_once __DIR__ . '/session_guard.php';

// This endpoint is used by frontend pages to verify/refresh the session.
try {
    $session = require_session(null);
    echo json_encode([
        "success" => true,
        "user_id" => $session["user_id"],
        "username" => $session["username"],
        "role" => $session["role"],
        "session_token" => $session["session_token"],
        "last_activity" => $session["last_activity"],
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    header("Content-Type: application/json; charset=UTF-8");
    echo json_encode([
        "success" => false,
        "error" => "Session check failed."
    ]);
}

