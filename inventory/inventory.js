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
`;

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
 * GLOBAL STATE
 *********************************/
let products = [];
let editingId = null;
let currentImageData = "";
let restockId = null;
let deleteId = null;

/*********************************
 * INIT (FIXED - SINGLE DOM LOAD)
 *********************************/
document.addEventListener("DOMContentLoaded", () => {

    // Sidebar inject
    const container = document.getElementById("sidebar-container");
    if (container) {
        container.innerHTML = sidebarHTML;
        setupNavigation();
    }

    // Load data FIRST
    loadData();

    // Events
    const search = document.getElementById("search");
    const category = document.getElementById("category");
    const sort = document.getElementById("sort");

    if (search) search.addEventListener("input", render);
    if (category) category.addEventListener("change", render);
    if (sort) sort.addEventListener("change", render);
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
 * LOAD DATA (FIXED: localStorage support)
 *********************************/
async function loadData() {

    // ✅ FIRST: try localStorage
    const saved = localStorage.getItem("inventory");

    if (saved) {
        products = JSON.parse(saved);
        render();
        return;
    }

    // fallback to db.json
    try {
        const res = await fetch("../db.json");
        const data = await res.json();

        products = data.inventory || [];
        render();

    } catch (error) {
        console.error("Failed to load inventory:", error);
        products = [];
        render();
    }
}

/*********************************
 * SAVE
 *********************************/
function save() {
    localStorage.setItem("inventory", JSON.stringify(products));
}

/*********************************
 * RENDER TABLE
 *********************************/
function render() {

    if (!document.getElementById("tbody")) return;

    const search = (document.getElementById("search")?.value || "").toLowerCase();
    const category = document.getElementById("category")?.value || "all";
    const sort = document.getElementById("sort")?.value || "id";

    let list = [...products];

    // FILTER
    list = list.filter(p =>
        (category === "all" || p.category === category) &&
        p.name.toLowerCase().includes(search)
    );

    // SORT
    list.sort((a, b) => {
        if (sort === "name") return a.name.localeCompare(b.name);
        if (sort === "stock") return a.stock - b.stock;
        return a.id - b.id;
    });

    const tbody = document.getElementById("tbody");

    tbody.innerHTML = list.map(p => `
        <tr>
            <td>#${p.id}</td>
            <td class="product-cell">
                <img class="product-img"
                    src="${p.image || '../assets/logo.png'}"
                    onerror="this.src='../assets/logo.png'">
                <span>${p.name}</span>
            </td>
            <td>${p.category}</td>
            <td>₱${Number(p.price).toFixed(2)}</td>
            <td>${formatStock(p.stock)}</td>
            <td style="text-align:right;">
                <button class="restock-btn" onclick="openRestockModal(${p.id})">
                    <i class='bx bx-layer-plus'></i>
                </button>

                <button class="edit-btn" onclick="openEditModal(${p.id})">
                    <i class='bx bxs-edit'></i>
                </button>

                <button class="del-btn" onclick="deleteProduct(${p.id})">
                    <i class='bx bxs-trash'></i>
                </button>
            </td>
        </tr>
    `).join("");
}

function formatStock(stock) {
    if (stock >= 1000) {
        return (stock / 1000).toFixed(2) + " kg";
    }
    return stock.toLocaleString() + " g";
}

/*********************************
 * MODALS
 *********************************/
function openAddModal() {
    editingId = null;
    const modal = document.getElementById("modal-overlay");
    
    document.getElementById("modal-title").innerText = "Add Product";
    document.getElementById("name").value = "";
    document.getElementById("price").value = "";
    document.getElementById("stock").value = "";
    document.getElementById("category-input").value = "Poultry";
    document.getElementById("image-preview").src = "https://via.placeholder.com/120";
    currentImageData = "";

    modal.classList.remove("hidden");
}

function openEditModal(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;

    editingId = id;
    const modal = document.getElementById("modal-overlay");

    // UI Updates
    document.getElementById("modal-title").innerText = "Edit Product";
    document.getElementById("name").value = product.name;
    document.getElementById("price").value = product.price;
    document.getElementById("stock").value = product.stock;
    document.getElementById("category-input").value = product.category;

    currentImageData = product.image ?? "";
    document.getElementById("image-preview").src = product.image || "https://via.placeholder.com/120";

    // Show Modal
    modal.classList.remove("hidden");
}

function openRestockModal(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;

    restockId = id;
    const modal = document.getElementById("restock-modal");

    document.getElementById("restock-name").value = product.name;
    document.getElementById("restock-amount").value = "";

    modal.classList.remove("hidden");
}

function closeModal(e) {
    if (!e || e.target.id === "modal-overlay") {
        const modal = document.getElementById("modal-overlay");
        modal.classList.add("hidden");
        modal.style.display = "none";
    }
}

/*********************************
 * SAVE PRODUCT
 *********************************/
function saveProduct() {
    const name = document.getElementById("name").value.trim();
    const category = document.getElementById("category-input").value;
    const price = parseFloat(document.getElementById("price").value);
    const stock = parseInt(document.getElementById("stock").value);

    if (!name || isNaN(price) || isNaN(stock)) {
        alert("Please complete all fields correctly.");
        return;
    }

    if (editingId !== null) {

        const product = products.find(p => p.id === editingId);
        if (product) {
            product.name = name;
            product.category = category;
            product.price = price;
            product.stock = stock;

            if (currentImageData) {
                product.image = currentImageData;
            }
        }

    } else {

        const newProduct = {
            id: products.length ? Math.max(...products.map(p => p.id)) + 1 : 1,
            name,
            category,
            price,
            stock,
            image: currentImageData || ""
        };

        products.push(newProduct);
    }

    save();
    render();
    closeModal();
}

/*********************************
 * IMAGE
 *********************************/
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
        currentImageData = reader.result;
        document.getElementById("image-preview").src = currentImageData;
    };
    reader.readAsDataURL(file);
}

function closeRestockModal(e) {
    if (!e || e.target.id === "restock-modal") {
        const modal = document.getElementById("restock-modal");
        modal.classList.add("hidden");
        modal.style.display = "none";
    }
}

function confirmRestock() {
    const amount = parseInt(document.getElementById("restock-amount").value);

    if (isNaN(amount) || amount <= 0) {
        alert("Please enter a valid amount.");
        return;
    }

    const product = products.find(p => p.id === restockId);
    if (product) product.stock += amount;

    save();
    render();
    closeRestockModal();
}

/*********************************
 * DELETE
 *********************************/
function deleteProduct(id) {
    deleteId = id;
    document.getElementById("delete-modal").classList.remove("hidden");
}

function closeDeleteModal(e) {
    if (!e || e.target.id === "delete-modal") {
        const modal = document.getElementById("delete-modal");
        modal.classList.add("hidden");
        modal.style.display = "none";
    }
}

function confirmDelete() {
    if (deleteId !== null) {
        products = products.filter(p => p.id !== deleteId);
        save();
        render();
        closeDeleteModal();
    }
}

/*********************************
 * LOGOUT
 *********************************/
function logout() {
    document.getElementById("logout-modal").classList.remove("hidden");
}

function closeLogoutModal(e) {
    if (!e || e.target.id === "modal-overlay") {
        const modal = document.getElementById("modal-overlay");
        modal.classList.add("hidden");
        modal.style.display = "none";
    }
}

function confirmLogout() {
    window.location.href = "../auth/login_type.html";
}