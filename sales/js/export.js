/*********************************
 * EXPORT PDF
 *********************************/
function setupExport() {
    const btn = document.getElementById("download-report-btn");

    btn.onclick = () => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        doc.text("Sales Report", 15, 20);

        let y = 30;

        salesData.forEach(s => {
            doc.text(`${s.formatted_sales_id} | ${s.customer_name} | ${s.transaction_date} | ${s.branch_location} | ₱${s.total_amount} | ${s.source_type}`, 15, y);
            y += 10;
        });

        doc.save("sales-report.pdf");
    };
}