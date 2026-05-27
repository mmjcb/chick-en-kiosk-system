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

            <li class="nav-item" data-page="../pos/pos.html">
                <i class='bx bxs-cart-add'></i>
                <span>POS</span>
            </li>

            <li class="nav-item active" data-page="../inventory/inventory.html">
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
            <div class="avatar"
                style="width:40px;
                height:40px;
                background:#ffb703;
                border-radius:10px;
                display:flex;
                align-items:center;
                justify-content:center;
                color:#000;
                font-weight:bold;">
                A
            </div>

            <div class="user-info">
                <span class="user-name">Manager</span>
                <span class="user-role">Administrator</span>
            </div>
        </div>
    </div>
</aside>
`;

/*********************************
 * GLOBAL STATE
 *********************************/
let deleteId = null;
let editingId = null;
let restockId = null;

let products = [];
let filteredProducts = [];
let userRole = 'admin';

const BASE_URL = "/chick-en-kiosk-system";

/*********************************
 * INIT
 *********************************/
document.addEventListener("DOMContentLoaded", () => {

    ensureSession();

    injectSidebar();

    setupNavigation();

    // loadProducts();

    setupSearchAndFilter();

    document.getElementById("image")
        .addEventListener("change", function(e) {

            const file = e.target.files[0];

            if (file) {
                document.getElementById("image-preview")
                    .src = URL.createObjectURL(file);
            }

        });
});

async function ensureSession() {
    try {
        const res = await fetch("../auth/actions/session_check.php", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));

        if (!res.ok || !data.success) {
            window.location.href = "../auth/login_type.html";
            return;
        }

        currentUserRole = String(data.role || "staff").toLowerCase();
        updateSidebarUserInfo(data.username, data.role);
        
        // Hide elements based on role
        updateUIPermissions();

        await loadProducts(); 

    } catch {
        window.location.href = "../auth/login_type.html";
    }
}

// Create this helper function to handle UI hiding
function updateUIPermissions() {
    if (currentUserRole === 'staff') {
        // Hide sidebar link
        const salesLink = document.getElementById("sales-sidebar-link");
        if (salesLink) salesLink.style.display = "none";
        
        // Hide Add Product button using the correct class
        const addBtn = document.querySelector(".btn-add-main"); 
        if (addBtn) {
            addBtn.style.display = "none";
        }
    }
}

/*********************************
 * SIDEBAR
 *********************************/
function injectSidebar() {

    const container = document.getElementById("sidebar-container");

    if (container) {
        container.innerHTML = sidebarHTML;
    }
}

/*********************************
 * NAVIGATION
 *********************************/
function setupNavigation() {

    const navItems = document.querySelectorAll(".nav-item");

    navItems.forEach(item => {

        item.addEventListener("click", () => {

            window.location.href =
                item.getAttribute("data-page");

        });

    });
}

/*********************************
 * SEARCH + FILTER EVENTS
 *********************************/
function setupSearchAndFilter() {

    const search = document.getElementById("search");
    const category = document.getElementById("category");
    const sort = document.getElementById("sort");

    if (search) {
        search.addEventListener("input", applyFilters);
    }

    if (category) {
        category.addEventListener("change", applyFilters);
    }

    if (sort) {
        sort.addEventListener("change", applyFilters);
    }
}

/*********************************
 * LOAD PRODUCTS (MYSQL AJAX)
 *********************************/
async function loadProducts() {

    try {

        const response =
            await fetch("actions/fetch_products.php");

        const data = await response.json();

        console.log("DATA LOADED:", data);

        // MAP DATABASE DATA
        products = data.map(p => {
            console.log("Raw Image Path from DB:", p.product_image); // Look at this in F12 Console
            return {

            id: parseInt(p.product_id),
            image: p.product_image, 

            name: p.product_name,

            price: parseFloat(p.price),

            stock: parseFloat(p.stock_quantity),

            category:
                p.category_name || "Uncategorized",

            category_id: p.category_id,

            // Inside loadProducts() -> products.map
            type: (p.unit_type || "pcs").toLowerCase().trim(),

    };
        });

        filteredProducts = [...products];

        renderProducts();

    } catch (err) {

        console.error("LOAD ERROR:", err);

    }
}

/*********************************
 * APPLY SEARCH + FILTER + SORT
 *********************************/
function applyFilters() {

    const searchValue =
        document
            .getElementById("search")
            .value
            .toLowerCase();

    const categoryValue =
        document
            .getElementById("category")
            .value
            .toLowerCase();

    const sortValue =
        document
            .getElementById("sort")
            .value;

    // FILTER
    filteredProducts = products.filter(product => {

        const matchSearch =
            product.name
                .toLowerCase()
                .includes(searchValue);

        const matchCategory =
            categoryValue === "all" ||

            product.category
                .toLowerCase() === categoryValue;

        return matchSearch && matchCategory;
    });

    // SORT
    if (sortValue === "name") {

        filteredProducts.sort((a, b) =>
            a.name.localeCompare(b.name)
        );

    } else if (sortValue === "stock") {

        filteredProducts.sort((a, b) =>
            a.stock - b.stock
        );

    } else {

        filteredProducts.sort((a, b) =>
            a.id - b.id
        );
    }

    renderProducts();
}

// Ensure this variable is set when you fetch the session
let currentUserRole = 'staff'; // Default to staff for safety

function renderProducts() {
    const tbody = document.getElementById("tbody");
    if (!tbody) return;

    // If data hasn't loaded yet, just clear and return
    if (!products || products.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Loading products...</td></tr>`;
        return;
    }

    tbody.innerHTML = "";

    if (filteredProducts.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No products match your search</td></tr>`;
        return;
    }

    filteredProducts.forEach(product => {
        const isAdmin = currentUserRole === 'admin';

        // --- PATH LOGIC (CLEANED) ---
        // This mirrors the POS module logic to handle relative paths safely
        const rawImg = String(product.image || "").trim();
        const imgSrc = rawImg 
            ? (/^https?:\/\//i.test(rawImg) || rawImg.startsWith("/")) 
                ? rawImg 
                : `../${rawImg.replace(/^\.?\/?uploads\//, "uploads/")}`
            : "../assets/logo.png";

        const actionButtons = `
            <button onclick="openRestockModal(${product.id})" class="restock-btn">
                <i class='bx bx-layer-plus'></i>
            </button>
            ${isAdmin ? `
                <button onclick="openEditModal(${product.id})" class="edit-btn">
                    <i class='bx bxs-edit'></i>
                </button>
                <button onclick="openDeleteModal(${product.id})" class="del-btn">
                    <i class='bx bxs-trash'></i>
                </button>
            ` : ''}
        `;

        // LOW STOCK CHECK
        const isLowStock =
            product.type === "kg"
                ? product.stock <= 5000   // 5kg or below
                : product.stock <= 5;     // 5 pcs or below

        // DISPLAY FORMAT
        const stockDisplay =
            product.type === "kg"
                ? (
                    product.stock >= 1000
                        ? `${(product.stock / 1000).toFixed(
                            Number.isInteger(product.stock / 1000) ? 0 : 2
                        )} kg`
                        : `${product.stock} g`
                )
                : `${product.stock} pcs`;

        tbody.innerHTML += `
        <tr>
            <td>CEK - 00${product.id}</td>
            <td>
                <div class="product-cell">
                    <img
                        src="${imgSrc}"
                        alt="${product.name}"
                        class="product-thumb"
                        onerror="this.onerror=null; console.error('Image failed to load: ' + this.src); this.src='../assets/logo.png';"
                    />
                    <span>${product.name}</span>
                </div>
            </td>
            <td>${product.category}</td>
            <td>₱ ${product.price.toFixed(2)}</td>
            <td
                style="
                    color:${isLowStock ? "#d62828" : "inherit"};
                    font-weight:${isLowStock ? "700" : "500"};
                "
            >
                ${stockDisplay}
            </td>
            <td style="text-align:right;">${actionButtons}</td>
        </tr>`;
    });
}

/*********************************
 * ADD PRODUCT
 *********************************/
function openAddModal() {

    editingId = null;

    document.getElementById("modal-title")
        .innerText = "Add Product";

    document.getElementById("name").value = "";

    document.getElementById("price").value = "";

    document.getElementById("stock").value = "";

    document.getElementById("category-input").value = "1";

    document.getElementById("modal-overlay")
        .classList.remove("hidden");
}

function closeModal() {

    document.getElementById("modal-overlay")
        .classList.add("hidden");
}

function saveProduct() {

    let formData = new FormData();

    if (editingId) {
        formData.append("id", editingId);
    }

    formData.append(
        "name",
        document.getElementById("name").value
    );

    formData.append(
        "category",
        document.getElementById("category-input").value
    );

    formData.append(
        "price",
        document.getElementById("price").value
    );

    formData.append(
        "stock",
        document.getElementById("stock").value
    );

    formData.append(
        "unit_type",
        document.getElementById("type-input").value
    );

    const imageFile = document.getElementById("image").files[0];

    if (imageFile) {
        formData.append("image", imageFile);
    }

    let url = editingId
        ? "actions/update_product.php"
        : "actions/add_product.php";

    fetch(url, {
        method: "POST",
        body: formData
    })
    .then(res => res.text())
    .then(res => {
    if (res.trim() === "success") {
                const action = editingId ? "edited" : "added";
                const productName = document.getElementById("name").value;
                showToast(`Product '${productName}' ${action} successfully!`, "success");
                
                closeModal();
                loadProducts();
                editingId = null;
            } else {
                showToast("Error: " + res, "warning");
            }
        })
        .catch(err => {
            console.error(err);
            showToast("Connection failed", "warning");
        });
}

/*********************************
 * RESTOCK PRODUCT
 *********************************/
function closeRestockModal() {

    document.getElementById("restock-modal")
        .classList.add("hidden");
}

function openRestockModal(id) {

    restockId = id;

    const product =
        products.find(p => p.id == id);

    if (!product) return;

    document.getElementById("restock-name").value =
        product.name;

    document.getElementById("restock-amount").value = "";

    // GET LABEL + INPUT
    const label =
        document.querySelector(
            '#restock-modal label[for="restock-amount"]'
        ) || document.querySelectorAll(
            "#restock-modal .form-group label"
        )[1];

    const input =
        document.getElementById("restock-amount");

    // CHANGE BASED ON TYPE
    if (product.type === "kg") {

        label.innerText = "Amount to Add (g)";

        input.placeholder = "e.g. 500";

    } else {

        label.innerText = "Amount to Add (pcs)";

        input.placeholder = "e.g. 10";
    }

    document
        .getElementById("restock-modal")
        .classList.remove("hidden");
}

function confirmRestock() {

    const amount = parseFloat(
        document.getElementById("restock-amount").value
    );

    if (isNaN(amount) || amount <= 0) {
        showToast("Invalid amount", "warning");
        return;
    }

    if (!restockId) {
        showToast("No product selected", "warning");
        return;
    }

    let formData = new FormData();

    formData.append("id", restockId);

    formData.append("amount", amount);

    fetch("actions/restock_product.php", {
        method: "POST",
        body: formData
    })
        .then(res => res.text())

        .then(res => {
            if (res.trim() === "success") {
                const name = document.getElementById("restock-name").value;
                const amount = document.getElementById("restock-amount").value;
                showToast(`Restocked ${name} successfully.`, "success");
                
                closeRestockModal();
                loadProducts();
            } else {
                showToast("Restock failed: " + res, "warning");
            }
        });
}

/*********************************
 * EDIT PRODUCT
 *********************************/
function openEditModal(id) {
    editingId = id;

    const product = products.find(p => p.id == id);
    if (!product) return;

    document.getElementById("modal-title").innerText = "Edit Product";
    document.getElementById("name").value = product.name;
    document.getElementById("price").value = product.price;
    document.getElementById("stock").value = product.stock;
    document.getElementById("category-input").value = product.category_id;

    // --- FIX: Explicitly set the Type ---
    const typeInput = document.getElementById("type-input");
    // Ensure the value exists in the select options, otherwise default to 'pcs'
    typeInput.value = product.type && typeInput.querySelector(`option[value="${product.type}"]`) 
                      ? product.type 
                      : 'pcs'; 

    document.getElementById("modal-overlay").classList.remove("hidden");
}

/*********************************
 * DELETE PRODUCT
 *********************************/
function openDeleteModal(id) {

    deleteId = id;

    document.getElementById("delete-modal")
        .classList.remove("hidden");
}

function closeDeleteModal() {

    document.getElementById("delete-modal")
        .classList.add("hidden");
}

function confirmDelete() {

    let formData = new FormData();
    formData.append("id", deleteId);

    fetch("actions/delete_product.php", {
        method: "POST",
        body: formData
    })
        .then(res => res.json())
        .then(data => {
            if (data.status === "success") {
                showToast("Product deleted successfully.", "success");
                closeDeleteModal();
                loadProducts();
            } else {
                showToast("Delete failed: " + data.message, "warning");
            }
        })
        .catch(err => {
            console.error(err);
            showToast("Server error", "warning");
        });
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

function showToast(message, type = "default") {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.classList.add('toast');
    if (type === "success") toast.classList.add('success');
    if (type === "warning") toast.classList.add('warning');

    toast.innerHTML = `<p>${message}</p>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = "fadeOut 0.3s ease forwards";
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

/*********************************
 * CLOSE IF CLICK OUTSIDE
 *********************************/
window.addEventListener(
    "click",
    e => {

        const modal =
            document.getElementById(
                "logoutModal"
            );

        if (
            e.target === modal
        ) {
            closeLogoutModal();
        }
    }
);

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
                ? role.charAt(0)
                    .toUpperCase() +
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
