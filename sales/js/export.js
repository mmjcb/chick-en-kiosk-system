/*********************************
 * EXPORT PDF
 *********************************/
function setupExport() {
    const btn = document.getElementById("download-report-btn");
    const modal = document.getElementById("exportModal");
    const cancelBtn = document.getElementById("cancel-export-btn");
    const confirmBtn = document.getElementById("confirm-export-btn");

    btn.onclick = () => {
        renderExportPreview();
        modal.classList.add("show");
    };

    cancelBtn.onclick = () => modal.classList.remove("show");

    confirmBtn.onclick = async () => {
        const { jsPDF } = window.jspdf;
        const target = document.getElementById("export-preview-report");
        if (!target) return;

        confirmBtn.disabled = true;
        confirmBtn.textContent = "Exporting...";

        try {
            const canvas = await html2canvas(target, {
                scale: 2,
                useCORS: true,
                backgroundColor: "#ffffff"
            });
            const imageData = canvas.toDataURL("image/png");

            const pdf = new jsPDF("p", "mm", "a4");
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            const margin = 8;
            const imgWidth = pageWidth - margin * 2;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            let y = margin;
            let remainingHeight = imgHeight;

            pdf.addImage(imageData, "PNG", margin, y, imgWidth, imgHeight);
            remainingHeight -= pageHeight - margin * 2;

            while (remainingHeight > 0) {
                y = remainingHeight - imgHeight + margin;
                pdf.addPage();
                pdf.addImage(imageData, "PNG", margin, y, imgWidth, imgHeight);
                remainingHeight -= pageHeight - margin * 2;
            }

            pdf.save("sales-report.pdf");
            modal.classList.remove("show");
        } finally {
            confirmBtn.disabled = false;
            confirmBtn.textContent = "Export PDF";
        }
    };
}

function renderExportPreview() {
    const preview = document.getElementById("export-preview-body");
    const rows = filteredSalesData || [];
    const total = rows.reduce((sum, sale) => sum + sale.total_amount, 0);

    preview.innerHTML = `
        <section class="export-report" id="export-preview-report">
            <div class="export-report-header">
                <div>
                    <h2>Sales Report</h2>
                    <p>${escapeHTML(getExportDateLabel())}</p>
                </div>
                <div class="export-report-total">
                    <span>Total Sales</span>
                    <strong>${formatSalesCurrency(total)}</strong>
                </div>
            </div>

            <table class="export-report-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Branch Location</th>
                        <th>Sales ID</th>
                        <th>Amount</th>
                        <th>Source Type</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows.length ? rows.map(sale => `
                        <tr>
                            <td>${escapeHTML(sale.transaction_date)}</td>
                            <td>${escapeHTML(sale.customer_name || "-")}</td>
                            <td>${escapeHTML(sale.branch_location)}</td>
                            <td>${escapeHTML(sale.formatted_sales_id)}</td>
                            <td>${formatSalesCurrency(sale.total_amount)}</td>
                            <td>${escapeHTML(sale.source_type || "-")}</td>
                        </tr>
                    `).join("") : `
                        <tr>
                            <td colspan="6" class="export-empty">No records found</td>
                        </tr>
                    `}
                </tbody>
            </table>
        </section>
    `;
}

function getExportDateLabel() {
    const start = document.getElementById("start-date")?.value;
    const end = document.getElementById("end-date")?.value;
    const filterType = document.getElementById("filter-type")?.value || "all";

    if (start && end) return `${start} to ${end}`;
    if (start) return `From ${start}`;
    if (end) return `Until ${end}`;
    if (filterType !== "all") return `${filterType.charAt(0).toUpperCase()}${filterType.slice(1)} report`;
    return "All sales";
}
