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
let salesData = [
    { id: "CEK-TR-0001", customer: "Juan Dela Cruz", branch: "Sambag", date: "2026-04-1", total: 3200, method: "Cash" },
    { id: "CEK-TR-0002", customer: "Maria Santos", branch: "Sambag", date: "2026-04-3", total: 5400, method: "GCash" },
    { id: "CEK-TR-0003", customer: "Pedro Reyes", branch: "Sambag", date: "2026-04-5", total: 1800, method: "Cash" },
    { id: "CEK-TR-0004", customer: "Ana Lopez", branch: "Sambag", date: "2026-04-7", total: 6100, method: "GCash" },
    { id: "CEK-TR-0001", customer: "Juan Dela Cruz", branch: "Sambag", date: "2026-04-1", total: 3200, method: "Cash" },
    { id: "CEK-TR-0002", customer: "Maria Santos", branch: "Sambag", date: "2026-04-3", total: 5400, method: "GCash" },
    { id: "CEK-TR-0003", customer: "Pedro Reyes", branch: "Sambag", date: "2026-04-5", total: 1800, method: "Cash" },
    { id: "CEK-TR-0004", customer: "Ana Lopez", branch: "Sambag", date: "2026-04-7", total: 6100, method: "GCash" },
    { id: "CEK-TR-0001", customer: "Juan Dela Cruz", branch: "Sambag", date: "2026-04-15", total: 3200, method: "Cash" },
    { id: "CEK-TR-0002", customer: "Maria Santos", branch: "Sambag", date: "2026-04-16", total: 5400, method: "GCash" },
    { id: "CEK-TR-0003", customer: "Pedro Reyes", branch: "Sambag", date: "2026-04-17", total: 1800, method: "Cash" },
    { id: "CEK-TR-0004", customer: "Ana Lopez", branch: "Sambag", date: "2026-05-23", total: 6100, method: "GCash" },
    { id: "CEK-TR-0001", customer: "Juan Dela Cruz", branch: "Sambag", date: "2026-05-26", total: 3200, method: "Cash" },
    { id: "CEK-TR-0002", customer: "Maria Santos", branch: "Sambag", date: "2026-05-25", total: 5400, method: "GCash" },
    { id: "CEK-TR-0003", customer: "Pedro Reyes", branch: "Sambag", date: "2026-05-24", total: 1800, method: "Cash" },
    { id: "CEK-TR-0004", customer: "Ana Lopez", branch: "Sambag", date: "2026-05-23", total: 6100, method: "GCash" },
];

let chart;

/*********************************
 * INIT
 *********************************/
document.addEventListener("DOMContentLoaded", () => {

    // Initial render
    renderTable(salesData);
    updateKPIs();
    initChart();

    // Setup features
    setupDateFilters();
    setupModal();
    setupExport();
});

/*********************************
 * TABLE RENDER
 *********************************/
function renderTable(data) {
    const tbody = document.getElementById("sales-body");

    if (!data.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="padding:40px; text-align:center; color:#8d99ae;">
                    No records found
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = data.map(s => `
        <tr>
            <td>${s.id}</td>
            <td>${s.customer}</td>
            <td>${s.branch || ''}</td>
            <td>${s.date}</td>
            <td>₱${s.total.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
            <td>${s.method}</td>
        </tr>
    `).join("");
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
        .reduce((sum, s) => sum + s.total, 0);

    const monthly = salesData.reduce((sum, s) => sum + s.total, 0);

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
            id: "TXN-" + String(salesData.length + 1).padStart(3, "0"),
            branch: branch,
            customer: name,
            date: new Date().toISOString().split("T")[0],
            total: amount,
            method: method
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
            doc.text(`${s.id} | ${s.customer} | ${s.date} | ₱${s.total}`, 15, y);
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