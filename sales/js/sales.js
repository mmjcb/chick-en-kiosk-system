/*********************************
 * DATA
 *********************************/
let salesData = [];
let filteredSalesData = [];
let currentChartContext = { filterType: "all" };

/*********************************
 * INIT
 *********************************/
document.addEventListener("DOMContentLoaded", async () => {

    await loadSales();

    // Setup features
    setupDateFilters();
    setupModal();
    setupExport();
    // Listen for cross-tab sale updates and reload when a sale is added elsewhere
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            const bc = new BroadcastChannel('sales-updates');
            bc.onmessage = (ev) => {
                try {
                    if (ev && ev.data && ev.data.type === 'sale-added') {
                        loadSales();
                    }
                } catch (e) { console.error('sales update handler', e); }
            };
        }
    } catch (e) {
        console.warn('BroadcastChannel not available', e);
    }
});

async function loadSales() {
    const tbody = document.getElementById("sales-body");
    tbody.innerHTML = `
        <tr>
            <td colspan="6" style="padding:40px; text-align:center; color:#8d99ae;">
                Loading sales...
            </td>
        </tr>
    `;

    try {
        const res = await fetch("actions/fetch_sales.php");
        const result = await res.json();

        if (!res.ok || !result.success) {
            throw new Error(result.error || "Failed to fetch sales");
        }

        salesData = result.sales.map(s => ({
            sales_id: s.sales_id,
            formatted_sales_id: s.formatted_sales_id || s.sales_id,
            customer_name: s.customer_name || "",
            transaction_date: s.transaction_date || "",
            date: (s.transaction_date || "").split(" ")[0],
            branch_location: s.branch_location || "",
            total_amount: parseFloat(s.total_amount) || 0,
            source_type: s.source_type || ""
        }));

        filteredSalesData = [...salesData];
        currentChartContext = { filterType: "all" };
        renderTable(filteredSalesData);
        updateKPIs();
    } catch (err) {
        console.error(err);
        salesData = [];
        filteredSalesData = [];
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="padding:40px; text-align:center; color:#8d99ae;">
                    ${err.message}
                </td>
            </tr>
        `;
        updateKPIs();
    }
}

/*********************************
 * TABLE RENDER
 *********************************/
function renderTable(data) {
    const tbody = document.getElementById("sales-body");

    if (!data.length) {
        tbody.innerHTML = `
            <tr>
            <td colspan="6" style="padding:40px; text-align:center; color:#8d99ae;">
                No records found
            </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = data.map(s => `
        <tr>
            <td>${escapeHTML(s.formatted_sales_id)}</td>
            <td>${escapeHTML(s.transaction_date)}</td>
            <td>${escapeHTML(s.branch_location)}</td>
            <td>${escapeHTML(s.customer_name)}</td>
            <td>${formatSalesCurrency(s.total_amount)}</td>
            <td>${escapeHTML(s.source_type.toUpperCase())}</td>
        </tr>
    `).join("");
}

function formatSalesCurrency(value) {
    return `\u20b1 ${(Number(value) || 0).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/*********************************
 * MODAL
 *********************************/
function setupModal() {
    const openBtn = document.getElementById("open-daily-modal");
    openBtn.onclick = () => {
        window.location.href = "addSales/addSales.html";
    };
}

/*********************************
 * ALERT
 *********************************/
function showAlert(message, type) {
    const el = document.createElement("div");

    el.style = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 10px;
        color: white;
        font-weight: 600;
        background: ${type === "error" ? "#b60320" : "#2ecc71"};
        z-index: 9999;
    `;

    el.textContent = message;

    document.body.appendChild(el);

    setTimeout(() => el.remove(), 3000);
}
