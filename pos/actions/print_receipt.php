<?php
require_once __DIR__ . '/../../auth/actions/session_guard.php';
require_session(null);

$receipt_html = $_POST['receipt_html'] ?? '';

if (trim($receipt_html) === '') {
    http_response_code(400);
    echo 'No receipt data provided.';
    exit;
}

$receipt_html = preg_replace('/<script\b[^>]*>.*?<\/script>/is', '', $receipt_html);
$receipt_html = preg_replace('/\son\w+\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $receipt_html);
$receipt_html = preg_replace('/javascript\s*:/i', '', $receipt_html);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Print Receipt</title>
    <style>
        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            background: #f3f4f6;
            font-family: Arial, sans-serif;
            color: #111827;
        }

        .print-shell {
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: flex-start;
            padding: 24px;
        }

        .receipt-paper {
            width: 80mm;
            background: #ffffff;
            padding: 4mm;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
        }

        .receipt {
            font-family: "Courier New", Courier, monospace;
            font-size: 12px;
            line-height: 1.4;
        }

        .receipt-header {
            text-align: center;
            margin-bottom: 16px;
        }

        .receipt-header h3 {
            margin: 0 0 6px;
            font-size: 16px;
        }

        .receipt-header p,
        .receipt p {
            margin: 4px 0;
        }

        .receipt-divider {
            border-top: 1px dashed #6b7280;
            margin: 10px 0;
        }

        .receipt-row {
            display: flex;
            justify-content: space-between;
            gap: 12px;
            margin-bottom: 5px;
        }

        .receipt-row span:first-child {
            flex: 1;
        }

        .receipt-row span:last-child {
            text-align: right;
            white-space: nowrap;
        }

        .print-actions {
            width: 80mm;
            margin: 16px auto 0;
            display: flex;
            gap: 8px;
        }

        .print-actions button {
            flex: 1;
            border: 0;
            border-radius: 8px;
            padding: 10px 12px;
            font-weight: 700;
            cursor: pointer;
        }

        .print-actions .primary {
            background: #b60320;
            color: #ffffff;
        }

        .print-actions .secondary {
            background: #e5e7eb;
            color: #111827;
        }

        @media print {
            @page {
                size: 80mm auto;
                margin: 4mm;
            }

            body {
                background: #ffffff;
            }

            .print-shell {
                min-height: auto;
                display: block;
                padding: 0;
            }

            .receipt-paper {
                width: 72mm;
                padding: 0;
                box-shadow: none;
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
                <button class="secondary" type="button" onclick="window.close()">Close</button>
                <button class="primary" type="button" onclick="window.print()">Print</button>
            </div>
        </div>
    </main>

    <script>
        window.addEventListener("load", () => window.print());
    </script>
</body>
</html>
