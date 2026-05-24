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
        * { box-sizing: border-box; }

        body {
            margin: 0;
            padding: 0;
            background: #fff;
            font-family: Arial, sans-serif;
        }

        .print-shell {
            display: flex;
            justify-content: center;
        }

        /* 58mm thermal paper */
        .receipt-paper {
            width: 58mm;
            padding: 3mm;
            background: #fff;
        }

        /* receipt text */
        .receipt {
            font-family: "Courier New", monospace;
            font-size: 11px;
            line-height: 1.4;
            color: #000;
        }

        .receipt-header {
            text-align: center;
            margin-bottom: 8px;
        }

        .receipt-header h3 {
            margin: 0;
            font-size: 14px;
            font-weight: 700;
            letter-spacing: 1px;
        }

        .receipt-header p {
            margin: 2px 0;
            font-size: 11px;
        }

        .receipt-divider {
            border-top: 1px dashed #000;
            margin: 8px 0;
        }

        .receipt-row {
            display: flex;
            justify-content: space-between;
            margin: 2px 0;
            gap: 5px;
        }

        .receipt-row span:first-child {
            flex: 1;
            word-break: break-word;
        }

        .receipt-row span:last-child {
            text-align: right;
            white-space: nowrap;
        }

        /* buttons */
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

        .secondary { background: #e5e7eb; }
        .primary { background: #b60320; color: #fff; }

        /* PRINT MODE */
        @media print {
            @page {
                size: 58mm auto;
                margin: 0;
            }

            body {
                width: 58mm;
                margin: 0 auto;
            }

            .print-actions { display: none; }

            .receipt-paper {
                margin: 0 auto;
                padding: 2mm;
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