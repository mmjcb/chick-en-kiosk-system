<?php
require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session('admin');

include '../../dbconn.php';

try {

    $name = $_POST['name'];
    $category = $_POST['category'];
    $price = $_POST['price'];
    $stock = $_POST['stock'];
    $unit = $_POST['unit_type'];

    // DEFAULT IMAGE
    $imagePath = "assets/logo.png";

    // CHECK IF USER UPLOADED IMAGE
    if (isset($_FILES['image']) && $_FILES['image']['error'] == 0) {

        $fileName = time() . "_" . basename($_FILES['image']['name']);

        $targetDir = "../../uploads/";

        // CREATE uploads folder if missing
        if (!file_exists($targetDir)) {
            mkdir($targetDir, 0777, true);
        }

        $targetFile = $targetDir . $fileName;

        // MOVE IMAGE
        if (move_uploaded_file($_FILES['image']['tmp_name'], $targetFile)) {

            $imagePath = "uploads/" . $fileName;
        }
    }

    // STOCK STATUS
    $reorder_level = $stock <= 5
        ? "low stock"
        : "on stock";

    $stmt = $conn->prepare("
        INSERT INTO product 
        (
            category_id,
            product_name,
            price,
            stock_quantity,
            reorder_level,
            unit_type,
            product_image
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ");

    $stmt->execute([
        $category,
        $name,
        $price,
        $stock,
        $reorder_level,
        $unit,
        $imagePath
    ]);

    echo "success";

} catch (PDOException $e) {

    echo "ERROR: " . $e->getMessage();
}
?>
