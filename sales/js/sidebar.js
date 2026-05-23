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

function initSidebar() {
    const container = document.getElementById("sidebar-container");
    if (container) {
        container.innerHTML = sidebarHTML;
        setupNavigation();
    }

    ensureSession();
}

document.addEventListener("DOMContentLoaded", () => {
    initSidebar();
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

function logout() {
    document.getElementById("logout-modal").style.display = "flex";
    document.body.classList.add("modal-open");
}

function closeLogoutModal() {
    document.getElementById("logout-modal").style.display = "none";
    document.body.classList.remove("modal-open");
}

function confirmLogout() {
    fetch("../auth/actions/logout.php", { method: "POST" })
        .catch(() => {})
        .finally(() => {
            window.location.href = "../auth/login_type.html";
        });
}
