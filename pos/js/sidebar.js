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
                <i class='bx bxs-grid-alt'></i>
                <span>Dashboard</span>
            </li>

            <li class="nav-item active" data-page="../pos/pos.html">
                <i class='bx bxs-cart-add'></i>
                <span>POS</span>
            </li>

            <li class="nav-item" data-page="../inventory/inventory.html">
                <i class='bx bxs-package'></i>
                <span>Inventory</span>
            </li>

            <li class="nav-item" data-page="../sales/sales.html">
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

    const nameEl =
        document.querySelector(
            ".user-name"
        );

    const roleEl =
        document.querySelector(
            ".user-role"
        );

    const avatarEl =
        document.querySelector(
            ".avatar"
        );

    if (nameEl) {
        nameEl.innerText =
            username || "Manager";
    }

    if (roleEl) {
        roleEl.innerText =
            role
                ? role.charAt(0).toUpperCase() +
                  role.slice(1)
                : "Administrator";
    }

    if (avatarEl) {
        avatarEl.innerText =
            (username || "A")
                .charAt(0)
                .toUpperCase();
    }
}

function initSidebar() {
    const container = document.getElementById("sidebar-container");
    if (container) {
        container.innerHTML = sidebarHTML;
        setupNavigation();
    }

    // Verify active session (redirect on expiry/unauthorized)
    ensureSession();
}

/*********************************
 * NAVIGATION ACTIVE STATE
 *********************************/
function setupNavigation() {

    const current =
        window.location.pathname
            .split("/")
            .pop();

    const navItems =
        document.querySelectorAll(
            ".nav-item"
        );

    navItems.forEach(item => {

        const page =
            item.getAttribute(
                "data-page"
            );

        const pageName =
            page.split("/").pop();

        if (
            current === pageName ||
            (
                current === "" &&
                pageName === "dashboard.html"
            )
        ) {
            item.classList.add(
                "active"
            );
        }

        item.addEventListener(
            "click",
            () => {
                window.location.href =
                    page;
            }
        );
    });
}

function openLogoutModal() {

    const modal =
        document.getElementById(
            "logout-modal"
        );

    if (!modal) return;

    modal.style.display =
        "flex";

    document.body.classList.add(
        "modal-open"
    );
}

function closeLogoutModal() {

    const modal =
        document.getElementById(
            "logout-modal"
        );

    if (!modal) return;

    modal.style.display =
        "none";

    document.body.classList.remove(
        "modal-open"
    );
}

window.addEventListener(
    "click",
    function (e) {

        const modal =
            document.getElementById(
                "logout-modal"
            );

        if (
            e.target === modal
        ) {
            closeLogoutModal();
        }
    }
);

function confirmLogout() {
    fetch("../auth/actions/logout.php", { method: "POST" })
        .catch(() => {})
        .finally(() => {
            window.location.href = "../auth/login_type.html";
        });
}
