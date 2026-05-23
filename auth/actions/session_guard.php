<?php
declare(strict_types=1);

function require_session(?string $requiredRole = null): array
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_start();
    }

    $timeoutSeconds = 60 * 60; // 60 minutes
    $now = time();

    // Inactivity timeout
    if (isset($_SESSION['last_activity']) && is_numeric($_SESSION['last_activity'])) {
        $idle = $now - (int)$_SESSION['last_activity'];
        if ($idle > $timeoutSeconds) {
            // Terminate expired session
            $_SESSION = [];
            if (ini_get("session.use_cookies")) {
                $params = session_get_cookie_params();
                setcookie(session_name(), '', time() - 42000, $params["path"], $params["domain"], $params["secure"], $params["httponly"]);
            }
            session_destroy();

            http_response_code(401);
            echo json_encode([
                "success" => false,
                "expired" => true,
                "error" => "Session expired due to inactivity."
            ]);
            exit;
        }
    }

    // Auth required
    $userId = $_SESSION['user_id'] ?? null;
    $role = $_SESSION['role'] ?? null;
    $token = $_SESSION['session_token'] ?? null;

    if (!$userId || !$token) {
        http_response_code(401);
        echo json_encode([
            "success" => false,
            "expired" => false,
            "error" => "Unauthorized."
        ]);
        exit;
    }

    // Role enforcement (optional)
    if ($requiredRole !== null) {
        $r = strtolower(trim((string)$role));
        if ($r !== strtolower(trim($requiredRole))) {
            http_response_code(403);
            echo json_encode([
                "success" => false,
                "error" => "Forbidden."
            ]);
            exit;
        }
    }

    // Update activity timestamp
    $_SESSION['last_activity'] = $now;

    return [
        "user_id" => (int)$userId,
        "username" => (string)($_SESSION['username'] ?? ''),
        "role" => (string)$role,
        "session_token" => (string)$token,
        "last_activity" => (int)$_SESSION['last_activity'],
    ];
}
