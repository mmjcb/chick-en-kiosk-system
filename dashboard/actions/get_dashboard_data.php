<?php
require_once("../../dbconn.php");

header("Content-Type: application/json");

try {

    /*********************************
     * SUMMARY
     *********************************/

    // Revenue Today
    $stmt = $conn->query("
        SELECT
            COALESCE(
                SUM(
                    CASE
                        WHEN total_with_disc IS NOT NULL
                            AND total_with_disc > 0
                        THEN total_with_disc
                        ELSE total_amount
                    END
                ),
                0
            ) AS total_revenue
        FROM sales
        WHERE DATE(transaction_date) = CURDATE()
    ");
    $dailyRevenue = $stmt->fetch(PDO::FETCH_ASSOC)["total_revenue"];

    // Orders Today
    $stmt = $conn->query("
        SELECT COUNT(*) AS total_orders
        FROM sales
        WHERE DATE(transaction_date) = CURDATE()
    ");
    $totalOrders = $stmt->fetch(PDO::FETCH_ASSOC)["total_orders"];

    // Inventory Count
    $stmt = $conn->query("
        SELECT COUNT(*) AS total_inventory
        FROM product
    ");
    $totalInventory = $stmt->fetch(PDO::FETCH_ASSOC)["total_inventory"];



    /*********************************
     * LOW STOCK (NOTIFICATIONS)
     *********************************/

    $stmt = $conn->query("
        SELECT
            product_name,
            stock_quantity,
            unit_type
        FROM product
        WHERE
            (
                unit_type = 'kg'
                AND stock_quantity <= 5000
            )
            OR
            (
                unit_type = 'piece'
                AND stock_quantity <= 10
            )
        ORDER BY stock_quantity ASC;
    ");

    $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);



    /*********************************
     * BEST SELLERS
     *********************************/

    $stmt = $conn->query("
        SELECT
            p.product_name,
            c.category_name,
            SUM(si.quantity) AS qty_sold,
            SUM(si.subtotal) AS total_sales
        FROM sales_item si
        INNER JOIN product p ON si.product_id = p.product_id
        LEFT JOIN category c ON p.category_id = c.category_id
        GROUP BY p.product_id
        ORDER BY total_sales DESC
        LIMIT 3
    ");

    $bestSellers = $stmt->fetchAll(PDO::FETCH_ASSOC);



    /*********************************
     * RECENT ORDERS
     *********************************/

    $stmt = $conn->query("
        SELECT
            sales_id,
            transaction_date,
            total_amount,
            total_with_disc
        FROM sales
        ORDER BY transaction_date DESC
        LIMIT 5
    ");

    $recentOrders = $stmt->fetchAll(PDO::FETCH_ASSOC);


    /*********************************
     * RESPONSE
     *********************************/

    echo json_encode([
        "success" => true,

        "summary" => [
            "daily_revenue" => (float)$dailyRevenue,
            "total_orders" => (int)$totalOrders,
            "total_inventory" => (int)$totalInventory,
            "low_stock_threshold" => 10
        ],

        "notifications" => $notifications,
        "best_sellers" => $bestSellers,
        "recent_orders" => $recentOrders
    ]);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}
?>