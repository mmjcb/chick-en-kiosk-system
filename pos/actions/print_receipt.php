<?php
require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session(null);

$receipt_html = $_POST['receipt_html'] ?? '';

if (trim($receipt_html) === '') {
    http_response_code(400);
    echo 'No receipt data provided.';
    exit;
}

// sanitize
$receipt_html = preg_replace('/<script\b[^>]*>.*?<\/script>/is', '', $receipt_html);
$receipt_html = preg_replace('/\son\w+\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $receipt_html);
$receipt_html = preg_replace('/javascript\s*:/i', '', $receipt_html);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Print Receipt</title>

    <style>
        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            padding: 0;
            background: #fff;
            font-family: "Courier New", monospace;
        }

        .print-shell {
            display: flex;
            justify-content: center;
            align-items: flex-start;
            width: 100%;
        }

        .receipt-paper {
            width: 58mm;
            margin: 0 auto;
            padding: 1mm 1mm;
            background: #fff;
        }

        .receipt {
            font-size: 10px;
            line-height: 1.35;
            color: #000;
        }

        .receipt-header {
            text-align: center;
            margin-bottom: 4px;
        }

        .receipt-header h3 {
            margin: 0;
            font-size: 13px;
            font-weight: bold;
        }

        .receipt-header p {
            margin: 1px 0;
        }

        .receipt-divider {
            border-top: 1px dashed #000;
            margin: 5px 0;
        }

        .receipt-label {
            flex: 1;
        }

        .receipt-value {
            text-align: right;
            white-space: nowrap;
        }

        .receipt-table-header,
        .receipt-item {
            display: grid;
            grid-template-columns: 1fr 55px 55px;
            column-gap: 4px;
            margin: 2px 0;
        }

        .receipt-table-header {
            font-weight: bold;
        }

        .receipt-item div:last-child,
        .receipt-table-header div:last-child {
            text-align: right;
        }

        .receipt-item div:nth-child(2),
        .receipt-table-header div:nth-child(2) {
            text-align: center;
        }

        .remarks-block {
            white-space: normal;
            word-break: break-word;
            margin-top: 3px;
        }
        /* Update the .receipt-row to handle the 3-column items */
        .receipt-row {
            display: flex;
            justify-content: space-between;
            margin: 2px 0;
            width: 100%;
            gap: 4px;
        }

        /* This ensures the item rows align neatly */
        .receipt-row span {
            word-break: break-word;
        }

        .print-actions {
            width: 58mm;
            margin: 10px auto;
            display: flex;
            gap: 6px;
        }

        .print-actions button {
            flex: 1;
            border: none;
            padding: 8px;
            font-size: 12px;
            font-weight: bold;
            cursor: pointer;
        }

        .secondary {
            background: #e5e7eb;
        }

        .primary {
            background: #b60320;
            color: #fff;
        }

        @media print {
            @page {
                size: 58mm auto;
                margin: 0;
            }

            body {
                width: 58mm;
                margin: 0;
            }

            .print-shell {
                width: 58mm;
                margin: 0 auto;
                display: block;
            }

            .receipt-paper {
                width: 58mm;
                margin: 0 auto;
                padding: 1mm 1mm;
            }

            .print-actions {
                display: none;
            }
        }
    </style>
</head>

<body>

<main class="print-shell">
    <div>
        <section class="receipt-paper">
            <?php echo $receipt_html; ?>
        </section>

        <div class="print-actions">
            <button class="secondary" onclick="window.close()">Close</button>
            <button class="primary" onclick="window.print()">Print</button>
        </div>
    </div>
</main>

<script>
    window.onload = () => {
        setTimeout(() => window.print(), 300);
    };
</script>

</body>
</html>
