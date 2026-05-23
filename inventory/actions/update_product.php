<?php
require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session('admin');

include '../../dbconn.php';

try {

    $id = $_POST['id'];
    $name = $_POST['name'];
    $category = $_POST['category'];
    $price = $_POST['price'];
    $stock = $_POST['stock'];
    $unit = $_POST['unit_type'];

    // CHECK NEW IMAGE
    if (isset($_FILES['image']) && $_FILES['image']['error'] == 0) {

        $fileName = time() . "_" . basename($_FILES['image']['name']);

        $targetDir = "../../uploads/";

        if (!file_exists($targetDir)) {
            mkdir($targetDir, 0777, true);
        }

        $targetFile = $targetDir . $fileName;

        move_uploaded_file(
            $_FILES['image']['tmp_name'],
            $targetFile
        );

        $imagePath = "uploads/" . $fileName;

        // UPDATE WITH IMAGE
        $stmt = $conn->prepare("
            UPDATE product 
            SET category_id = ?, 
                product_name = ?, 
                price = ?, 
                stock_quantity = ?, 
                unit_type = ?,
                product_image = ?
            WHERE product_id = ?
        ");

        $stmt->execute([
            $category,
            $name,
            $price,
            $stock,
            $unit,
            $imagePath,
            $id
        ]);

    } else {

        // UPDATE WITHOUT CHANGING IMAGE
        $stmt = $conn->prepare("
            UPDATE product 
            SET category_id = ?, 
                product_name = ?, 
                price = ?, 
                stock_quantity = ?, 
                unit_type = ?
            WHERE product_id = ?
        ");

        $stmt->execute([
            $category,
            $name,
            $price,
            $stock,
            $unit,
            $id
        ]);
    }

    echo "success";

} catch (PDOException $e) {

    echo "ERROR: " . $e->getMessage();
}
?>
