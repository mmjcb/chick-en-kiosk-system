/*********************************
 * SIDEBAR (STATIONARY UI)
 *********************************/
const sidebarHTML = `
<aside class="sidebar">
    <div class="logo-section">
        <img src="../assets/logo.png" class="brand-logo">
        <div class="brand-names">
            <span class="name-top">Chick en</span>
            <span class="name-bottom">Kiosk</span>
        </div>
    </div>

    <nav class="nav-menu">
        <ul>
            <li class="nav-item" data-page="../dashboard/dashboard.html">
                <i class='bx bxs-grid-alt'></i> <span>Dashboard</span>
            </li>
            <li class="nav-item" data-page="../pos/pos.html">
                <i class='bx bxs-cart-add'></i> <span>POS</span>
            </li>
            <li class="nav-item" data-page="../inventory/inventory.html">
                <i class='bx bxs-package'></i> <span>Inventory</span>
            </li>
            <li class="nav-item active" data-page="../sales/sales.html">
                <i class='bx bxs-bar-chart-alt-2'></i> <span>Sales</span>
            </li>
        </ul>
    </nav>

    <div class="sidebar-footer">
        <div class="user-profile" onclick="logout()">
            <div class="avatar" style="width:40px; height:40px; background:#ffb703; border-radius:10px; display:flex; align-items:center; justify-content:center; color:#000; font-weight:bold;">A</div>
            <div class="user-info">
                <span class="user-name">Manager</span>
                <span class="user-role">Administrator</span>
            </div>
        </div>
    </div>
</aside>
`;

document.addEventListener("DOMContentLoaded", () => {

    // Inject Sidebar
    const container = document.getElementById("sidebar-container");
    if (container) {
        container.innerHTML = sidebarHTML;
        setupNavigation();
    }
});

/*********************************
 * NAVIGATION ACTIVE STATE
 *********************************/
function setupNavigation() {
    const current = window.location.pathname.split("/").pop();
    const navItems = document.querySelectorAll(".nav-item");

    navItems.forEach(item => {
        const page = item.getAttribute("data-page");

        if (current === page || (current === "" && page.includes("dashboard"))) {
            item.classList.add("active");
        }

        item.addEventListener("click", () => {
            window.location.href = page;
        });
    });
}

/*********************************
 * DATA
 *********************************/
let salesData = [];

let chart;

/*********************************
 * INIT
 *********************************/
document.addEventListener("DOMContentLoaded", async () => {

    await loadSales();
    initChart();

    // Setup features
    setupDateFilters();
    setupModal();
    setupExport();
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

        renderTable(salesData);
        updateKPIs();
    } catch (err) {
        console.error(err);
        salesData = [];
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
            <td>${escapeHTML(s.transaction_date)}</td>
            <td>${escapeHTML(s.customer_name)}</td>
            <td>${escapeHTML(s.branch_location)}</td>
            <td>${escapeHTML(s.formatted_sales_id)}</td>
            <td>₱${s.total_amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
            <td>${escapeHTML(s.source_type)}</td>
        </tr>
    `).join("");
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
 * DATE FILTER
 *********************************/
function setupDateFilters() {
    const start = document.getElementById("start-date");
    const end = document.getElementById("end-date");

    function filter() {
        const s = start.value;
        const e = end.value;

        if (s && e && new Date(s) > new Date(e)) {
            showAlert("Start date cannot be after end date", "error");
            end.value = "";
            return;
        }

        const filtered = salesData.filter(item => {
            if (s && e) return item.date >= s && item.date <= e;
            if (s) return item.date >= s;
            if (e) return item.date <= e;
            return true;
        });

        renderTable(filtered);
    }

    start.addEventListener("change", filter);
    end.addEventListener("change", filter);
}

/*********************************
 * KPI
 *********************************/
function updateKPIs() {
    const today = new Date().toISOString().split("T")[0];

    const daily = salesData
        .filter(s => s.date === today)
        .reduce((sum, s) => sum + s.total_amount, 0);

    const monthly = salesData.reduce((sum, s) => sum + s.total_amount, 0);

    document.getElementById("daily-revenue").textContent =
        "₱" + daily.toLocaleString(undefined, {minimumFractionDigits: 2});

    document.getElementById("total-monthly-sales").textContent =
        "₱" + monthly.toLocaleString(undefined, {minimumFractionDigits: 2});
}

/*********************************
 * CHART
 *********************************/
function initChart() {
    const canvas = document.getElementById("salesChart");
    if (!canvas) return;

    if (chart) chart.destroy();

    chart = new Chart(canvas, {
        type: "line",
        data: {
            labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
            datasets: [{
                data: [3000, 4500, 3200, 6000, 4800, 7000, 5500],
                borderColor: "#b60320",
                backgroundColor: "rgba(217,4,41,0.1)",
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } }
        }
    });
}

/*********************************
 * MODAL
 *********************************/
function setupModal() {
    const modal = document.getElementById("daily-sales-modal");
    const openBtn = document.getElementById("open-daily-modal");
    const closeBtn = document.getElementById("close-modal");
    const saveBtn = document.getElementById("save-sale");

    openBtn.onclick = () => modal.classList.remove("hidden");
    closeBtn.onclick = () => modal.classList.add("hidden");

    saveBtn.onclick = () => {
        const branch = document.getElementById("branch").value;
        const name = document.getElementById("customer-name").value.trim();
        const amount = parseFloat(document.getElementById("sale-amount").value);
        const method = document.getElementById("payment-method").value;

        if (!name || isNaN(amount)) {
            showAlert("Please complete all fields", "error");
            return;
        }

        const newSale = {
            sales_id: "TEMP-" + String(salesData.length + 1).padStart(3, "0"),
            formatted_sales_id: "TEMP-" + String(salesData.length + 1).padStart(3, "0"),
            branch_location: branch,
            customer_name: name,
            transaction_date: new Date().toISOString().slice(0, 19).replace("T", " "),
            date: new Date().toISOString().split("T")[0],
            total_amount: amount,
            source_type: method
        };

        salesData.unshift(newSale);

        renderTable(salesData);
        updateKPIs();

        modal.classList.add("hidden");

        // reset fields
        document.getElementById("branch").value = "Branch 1";
        document.getElementById("customer-name").value = "";
        document.getElementById("sale-amount").value = "";

        showAlert("Sale added!", "success");
    };
}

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

/* =============================
   LOGOUT
============================= */
function logout() {
    document.getElementById('logout-modal').style.display = 'flex';
    document.body.classList.add('modal-open');
}

function closeLogoutModal() {
    document.getElementById('logout-modal').style.display = 'none';
    document.body.classList.remove('modal-open');
}

function confirmLogout() {
    window.location.href = "../auth/login_type.html";
}
