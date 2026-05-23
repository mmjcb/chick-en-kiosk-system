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
            <li class="nav-item active" data-page="../dashboard/dashboard.html">
                <i class='bx bxs-grid-alt'></i> <span>Dashboard</span>
            </li>
            <li class="nav-item" data-page="../pos/pos.html">
                <i class='bx bxs-cart-add'></i> <span>POS</span>
            </li>
            <li class="nav-item" data-page="../inventory/inventory.html">
                <i class='bx bxs-package'></i> <span>Inventory</span>
            </li>
            <li class="nav-item" data-page="../sales/sales.html">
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


/*********************************
 * INIT
 *********************************/
document.addEventListener("DOMContentLoaded", () => {

    ensureSession();

    const container = document.getElementById("sidebar-container");
    if (container) {
        container.innerHTML = sidebarHTML;
        setupNavigation();
    }

    loadDashboardData();

    updateTime();
    setInterval(updateTime, 1000);
});

async function ensureSession() {
    try {
        const res = await fetch("../auth/actions/session_check.php", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
            window.location.href = "../auth/login_type.html";
        }
    } catch {
        window.location.href = "../auth/login_type.html";
    }
}

/*********************************
 * NAVIGATION (FIXED - ONLY ONE VERSION)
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
 * LOAD DASHBOARD DATA
 *********************************/
async function loadDashboardData() {
    try {
        const response = await fetch('../db.json');
        const data = await response.json();

        renderStats(data.summary);
        renderNotifications(data.inventory, data.summary.low_stock_threshold);
        renderBestSellers(data.inventory);

    } catch (error) {
        console.error("Error loading db.json:", error);
    }
}

/*********************************
 * STATS
 *********************************/
function renderStats(summary) {
    const statsGrid = document.querySelector('.stats-grid');
    if (!statsGrid) return;

    statsGrid.innerHTML = `
        <div class="stat-card">
            <div class="stat-info">
                <p>Total Revenue</p>
                <h2>₱${summary.daily_revenue.toLocaleString()}</h2>
            </div>
            <i class='bx bx-money'></i>
        </div>

        <div class="stat-card">
            <div class="stat-info">
                <p>Orders Today</p>
                <h2>${summary.total_orders}</h2>
            </div>
            <i class='bx bx-receipt'></i>
        </div>

        <div class="stat-card">
            <div class="stat-info">
                <p>Active Inventory</p>
                <h2>${summary.total_inventory || 0}</h2>
            </div>
            <i class='bx bx-box'></i>
        </div>
    `;
}

/*********************************
 * NOTIFICATIONS
 *********************************/
function renderNotifications(inventory, threshold) {
    const list = document.querySelector('.notification-list');
    if (!list) return;

    const lowStockItems = inventory.filter(item => item.stock <= threshold);

    if (lowStockItems.length === 0) {
        list.innerHTML = `<p class="empty-state">All stocks are healthy.</p>`;
        return;
    }

    list.innerHTML = lowStockItems.map(item => `
        <div class="notification-item">
            <div class="notif-icon">
                <i class='bx bxs-error-circle'></i>
            </div>
            <div class="notif-text">
                <strong>${item.name}</strong>
                <span>Remaining: ${item.stock}</span>
            </div>
        </div>
    `).join('');
}

/*********************************
 * BEST SELLERS
 *********************************/
function renderBestSellers(inventory) {
    const list = document.querySelector('.best-sellers-list');
    if (!list) return;

    const topThree = [...inventory]
        .sort((a, b) => b.price - a.price)
        .slice(0, 3);

    list.innerHTML = topThree.map((item, index) => `
        <div class="seller-item">
            <span class="rank">#${index + 1}</span>

            <div class="seller-info">
                <strong>${item.name}</strong>
                <p>${item.category}</p>
            </div>

            <div class="seller-price">₱${item.price}</div>
        </div>
    `).join('');
}

/*********************************
 * CLOCK
 *********************************/
function updateTime() {
    const timeDisplay = document.querySelector('.time');
    const dateDisplay = document.querySelector('.date');

    if (!timeDisplay || !dateDisplay) return;

    const now = new Date();

    timeDisplay.textContent = now.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });

    dateDisplay.textContent = now.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

/*********************************
 * LOGOUT
 *********************************/
function logout() {
    if (confirm("Are you sure you want to logout?")) {
        fetch("../auth/actions/logout.php", { method: "POST" })
            .catch(() => {})
            .finally(() => {
                window.location.href = "../auth/login_type.html";
            });
    }
}
