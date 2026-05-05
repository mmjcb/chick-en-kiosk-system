<?php
 $host = "localhost:3307";
 $username = "root";
 $password = "";
 $dbname = "chick-en_db";

// $host = "localhost:3307";
// $username = "root";
// $password = "";
// $dbname = "chick-en_db";

try {
    $conn = new PDO("mysql:host=$host;dbname=$dbname", $username, $password);
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    return $conn;
} catch (PDOException $e) {
    die("Connection failed: " . $e->getMessage());
}
?>
