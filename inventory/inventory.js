/*********************************
 * SIDEBAR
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
            <li class="nav-item active" data-page="../inventory/inventory.html">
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
</aside>
`;

/*********************************
 * GLOBAL STATE
 *********************************/
let deleteId = null;

/*********************************
 * INIT
 *********************************/
document.addEventListener("DOMContentLoaded", () => {
    injectSidebar();
    setupNavigation();
    loadProducts();
    setupEvents();
});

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
            window.location.href = item.getAttribute("data-page");
        });
    });
}

/*********************************
 * EVENTS
 *********************************/
function setupEvents() {
    const search = document.getElementById("search");
    const category = document.getElementById("category");
    const sort = document.getElementById("sort");

    if (search) search.addEventListener("input", loadProducts);
    if (category) category.addEventListener("change", loadProducts);
    if (sort) sort.addEventListener("change", loadProducts);
}

/*********************************
 * LOAD PRODUCTS (MYSQL)
 *********************************/
function loadProducts() {
    fetch("actions/fetch_products.php")
        .then(res => res.json())
        .then(data => {
            console.log("DATA LOADED:", data); // DEBUG
            renderTable(data);
        })
        .catch(err => console.error("LOAD ERROR:", err));
}


 // RENDER TABLE

function renderTable(data) {
    const tbody = document.getElementById("tbody");
    if (!tbody) return;

    tbody.innerHTML = "";

    data.forEach(p => {
        tbody.innerHTML += `
        <tr>
            <td>${p.product_id}</td>
            <td>${p.product_name}</td>
            <td>${p.category_id}</td>
            <td>₱${Number(p.price).toFixed(2)}</td>
            <td>${p.stock_quantity}</td>
            <td style="text-align:right;">
               
                <button onclick="openRestockModal(${p.product_id})" class="restock-btn">
                    <i class='bx bx-layer-plus'></i>
                </button>
                       
                <button onclick="openEditModal(${p.product_id})" class="edit-btn">
                    <i class='bx bxs-edit'></i>
                </button>

                <button onclick="openDeleteModal(${p.product_id})" class="del-btn">
                    <i class='bx bxs-trash'></i>
                </button>
            </td>
        </tr>
        `;
    });
}


// ADD PRODUCT

function openAddModal() {
    document.getElementById("modal-title").innerText = "Add Product";
    document.getElementById("name").value = "";
    document.getElementById("price").value = "";
    document.getElementById("stock").value = "";
    document.getElementById("category-input").value = "Poultry";

    document.getElementById("modal-overlay").classList.remove("hidden");
}

function closeModal() {
    document.getElementById("modal-overlay").classList.add("hidden");
}

let editingId = null;

function saveProduct() {

    let formData = new FormData();

    if (editingId) {
        formData.append("id", editingId);
    }

    formData.append("name", document.getElementById("name").value);
    formData.append("category", document.getElementById("category-input").value);
    formData.append("price", document.getElementById("price").value);
    formData.append("stock", document.getElementById("stock").value);
    formData.append("unit_type", document.getElementById("type-input").value);

    let url = editingId
        ? "actions/update_product.php"
        : "actions/add_product.php";

    fetch(url, {
        method: "POST",
        body: formData
    })
        .then(res => res.text())
        .then(res => {

            console.log(res);

            if (res.trim() === "success") {
                closeModal();
                loadProducts();
                editingId = null;
            } else {
                alert(res);
            }

        });
}

// RESTOCK PRODUCT

function closeRestockModal() {
    document.getElementById("restock-modal").classList.add("hidden");
}
function openRestockModal(id) {

    restockId = id;

    fetch("actions/fetch_products.php")
        .then(res => res.json())
        .then(data => {
            const product = data.find(p => p.product_id == id);
            if (!product) return;

            document.getElementById("restock-name").value = product.product_name;
            document.getElementById("restock-amount").value = "";

            document.getElementById("restock-modal").classList.remove("hidden");
        });
}

function confirmRestock() {

    const amount = parseFloat(document.getElementById("restock-amount").value);

    if (isNaN(amount) || amount <= 0) {
        alert("Invalid amount");
        return;
    }

    if (!restockId) {
        alert("No product selected");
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

            console.log(res);

            if (res.trim() === "success") {
                closeRestockModal();
                loadProducts();
            } else {
                alert(res);
            }

        });
}

// EDIT PRODUCT
function openEditModal(id) {

    editingId = id;

    fetch("actions/fetch_products.php")
        .then(res => res.json())
        .then(data => {
            const product = data.find(p => p.product_id == id);
            if (!product) return;

            document.getElementById("modal-title").innerText = "Edit Product";
            document.getElementById("name").value = product.product_name;
            document.getElementById("price").value = product.price;
            document.getElementById("stock").value = product.stock_quantity;
            document.getElementById("category-input").value = product.category_id;

            document.getElementById("modal-overlay").classList.remove("hidden");
        });
}

// DELETE PRODUCT

function openDeleteModal(id) {
    deleteId = id;
    document.getElementById("delete-modal").classList.remove("hidden");
}

function closeDeleteModal() {
    document.getElementById("delete-modal").classList.add("hidden");
}

function confirmDelete() {
    let formData = new FormData();
    formData.append("id", deleteId);

    fetch("actions/delete_product.php", {
        method: "POST",
        body: formData
    })
        .then(res => res.text())
        .then(res => {
            if (res.trim() === "deleted") {
                closeDeleteModal();
                loadProducts();
            } else {
                alert("Delete failed");
            }
        });
}

// LOGOUT

function logout() {
    document.getElementById("logout-modal").classList.remove("hidden");
}

function closeLogoutModal() {
    document.getElementById("logout-modal").classList.add("hidden");
}

function confirmLogout() {
    window.location.href = "../auth/login_type.html";
}