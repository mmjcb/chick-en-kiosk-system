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
                <i class='bx bxs-grid-alt'></i>
                <span>Dashboard</span>
            </li>

            <li class="nav-item" data-page="../pos/pos.html">
                <i class='bx bxs-cart-add'></i>
                <span>POS</span>
            </li>

            <li class="nav-item" data-page="../inventory/inventory.html">
                <i class='bx bxs-package'></i>
                <span>Inventory</span>
            </li>

            <li class="nav-item" id="sales-sidebar-link" data-page="../sales/sales.html">
                <i class='bx bxs-bar-chart-alt-2'></i>
                <span>Sales</span>
            </li>
        </ul>
    </nav>

    <div class="sidebar-footer">
        <div class="user-profile" onclick="openLogoutModal()">

            <div class="avatar" id="sidebarAvatar">
                A
            </div>

            <div class="user-info">
                <span class="user-name" id="sidebarUserName">
                    Loading...
                </span>

                <span class="user-role" id="sidebarUserRole">
                    Administrator
                </span>
            </div>
        </div>
    </div>

</aside>
`;

/*********************************
 * INIT
 *********************************/
document.addEventListener("DOMContentLoaded", async () => {
    // 1. Fetch data first
    const res = await fetch("../auth/actions/session_check.php");
    const data = await res.json().catch(() => ({}));
    const role = data.role || 'staff'; // Default to staff for safety

    // 2. Inject Sidebar with logic applied
    const container = document.getElementById("sidebar-container");
    if (container) {
        container.innerHTML = sidebarHTML;

        // Apply visibility rules immediately after injection
        if (role === 'staff') {
            const salesLink = document.getElementById('sales-sidebar-link');
            if (salesLink) salesLink.style.display = 'none';
        }
        setupNavigation();
    }

    // 3. Continue with other logic
    await ensureSession();
    loadDashboardData();
    updateTime();
    setInterval(updateTime, 1000);
});

/*********************************
 * SESSION CHECK
 *********************************/
async function ensureSession() {
    try {
        const res = await fetch(
            "../auth/actions/session_check.php",
            { cache: "no-store" }
        );

        const data =
            await res.json().catch(() => ({}));

        if (!res.ok || !data.success) {
            window.location.href =
                "../auth/login_type.html";
            return;
        }

        updateSidebarUserInfo(
            data.username,
            data.role
        );

    } catch {
        window.location.href =
            "../auth/login_type.html";
    }
}

function updateSidebarUserInfo(
    username,
    role
) {
    const name =
        document.getElementById("sidebarUserName");

    const roleText =
        document.getElementById("sidebarUserRole");

    const avatar =
        document.getElementById("sidebarAvatar");

    if (!name || !roleText || !avatar) return;

    name.textContent =
        username || "Manager";

    roleText.textContent =
        role
            ? role.charAt(0).toUpperCase() +
              role.slice(1)
            : "Administrator";

    avatar.textContent =
        (username || "A")
            .charAt(0)
            .toUpperCase();
}

/*********************************
 * NAVIGATION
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
 * LOAD DATA (MYSQL API)
 *********************************/
async function loadDashboardData() {
    try {
        const response = await fetch("./actions/get_dashboard_data.php");
        const data = await response.json();

        if (!data.success) {
            console.error(data.message);
            return;
        }

        renderStats(data.summary);
        renderNotifications(data.notifications);
        renderBestSellers(data.best_sellers);
        renderRecentOrders(data.recent_orders);

        renderCharts(data);

    } catch (error) {
        console.error("Dashboard load error:", error);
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
                <h2>
                    ₱ ${Number(summary.daily_revenue).toLocaleString('en-PH', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    })}
                </h2>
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
function renderNotifications(items) {
    const list = document.querySelector('.notification-list');
    if (!list) return;

    if (!items.length) {
        list.innerHTML = `<p class="empty-state">All stocks are healthy.</p>`;
        return;
    }

    list.innerHTML = items.map(item => {
        const unit = (item.unit_type || '').trim().toLowerCase();
        const stock = Number(item.stock_quantity) || 0;

        let stockDisplay = '';

        if (unit === 'kg') {
            stockDisplay =
                stock >= 1000
                    ? `${(stock / 1000).toFixed(
                        Number.isInteger(stock / 1000) ? 0 : 2
                    )} kg`
                    : `${stock} g`;
        } else if (unit === 'piece') {
            stockDisplay = `${stock} pcs`;
        } else {
            stockDisplay = stock;
        }

        return `
            <div class="notification-item">
                <div class="notif-icon">
                    <i class='bx bxs-error-circle'></i>
                </div>

                <div class="notif-text">
                    <strong>${item.product_name}</strong>
                    <span>Remaining: ${stockDisplay}</span>
                </div>
            </div>
        `;
    }).join('');
}

/*********************************
 * BEST SELLERS
 *********************************/
function renderBestSellers(items) {
    const list = document.querySelector('.best-sellers-list');
    if (!list) return;

    list.innerHTML = items.map((item, i) => `
        <div class="seller-item">
            <div class="rank-circle">#${i + 1}</div>

            <div class="seller-info">
                <strong>${item.product_name}</strong>
                <p>${item.category_name || ''}</p>
            </div>

            <div class="seller-price">
                ₱${Number(item.total_sales).toFixed(2)}
            </div>
        </div>
    `).join('');
}

/*********************************
 * RECENT ORDERS
 *********************************/
function renderRecentOrders(items) {
    const tbody = document.querySelector(".orders-table tbody");
    if (!tbody) return;

    tbody.innerHTML = items.map(order => {

        const total =
            Number(order.total_with_disc) > 0
                ? Number(order.total_with_disc)
                : Number(order.total_amount) || 0;

        return `
            <tr>
                <td>
                    ${(() => {
                        const date = new Date(order.transaction_date);
                        const yyyymmdd =
                            date.getFullYear() +
                            String(date.getMonth() + 1).padStart(2, '0') +
                            String(date.getDate()).padStart(2, '0');

                        const id = String(order.sales_id).padStart(4, '0');

                        return `CEK-${yyyymmdd}-${id}`;
                    })()}
                </td>
                <td>${order.transaction_date}</td>
                <td>₱${total.toFixed(2)}</td>
                <td><span class="status done">Completed</span></td>
            </tr>
        `;
    }).join('');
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
 * CHARTS
 *********************************/
function renderCharts(data) {

    const best = data.best_sellers || [];
    const recent = data.recent_orders || [];

    /* -------------------------
       1. SALES LINE CHART
    ------------------------- */
    const ctx1 = document.getElementById("salesChart");
    if (ctx1) {
        new Chart(ctx1, {
            type: "line",
            data: {
                labels: recent.map(r => r.sales_id),
                datasets: [{
                    label: "Sales (₱)",
                    data: recent.map(r =>
                        Number(
                            r.total_with_disc ??
                            r.total_amount ??
                            0
                        )
                    ),
                    borderWidth: 2,
                    fill: true
                }]
            }
        });
    }

    /* -------------------------
       2. REVENUE VS ORDERS
    ------------------------- */
    const ctx2 = document.getElementById("revenueChart");
    if (ctx2) {
        new Chart(ctx2, {
            type: "bar",
            data: {
                labels: ["Revenue", "Orders"],
                datasets: [{
                    label: "Today",
                    data: [
                        data.summary.daily_revenue,
                        data.summary.total_orders
                    ],
                    borderWidth: 1
                }]
            }
        });
    }

    /* -------------------------
       3. TOP PRODUCTS PIE
    ------------------------- */
    const ctx3 = document.getElementById("productChart");
    if (ctx3) {
        new Chart(ctx3, {
            type: "pie",
            data: {
                labels: best.map(b => b.product_name),
                datasets: [{
                    data: best.map(b => b.total_sales),
                    borderWidth: 1
                }]
            }
        });
    }
}



/*********************************
 * LOGOUT
 *********************************/
function logout() {

    fetch(
        "../auth/actions/logout.php",
        { method: "POST" }
    )
        .catch(() => {})
        .finally(() => {
            window.location.href =
                "../auth/login_type.html";
        });
}

function openLogoutModal() {
    document
        .getElementById("logoutModal")
        .classList.add("show");
}

function closeLogoutModal() {
    document
        .getElementById("logoutModal")
        .classList.remove("show");
}

window.addEventListener("click", e => {
    const modal =
        document.getElementById("logoutModal");

    if (e.target === modal) {
        closeLogoutModal();
    }
});