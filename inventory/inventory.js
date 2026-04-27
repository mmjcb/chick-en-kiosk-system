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
            <li class="nav-item" data-page="dashboard.html">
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

let products = [];
let editingId = null;
let currentImageData = "";

/* =============================
   INIT
============================= */
document.addEventListener("DOMContentLoaded", () => {
    loadData();
    render();

    document.getElementById("search").addEventListener("input", render);
    document.getElementById("category").addEventListener("change", render);
    document.getElementById("sort").addEventListener("change", render);
});

/* =============================
   LOAD DATA
============================= */
async function loadData() {
    try {
        const res = await fetch("../db.json");
        const data = await res.json();

        // IMPORTANT: your JSON structure
        products = data.inventory;

        render();
    } catch (error) {
        console.error("Failed to load inventory:", error);

        // fallback data (optional safety)
        products = [];
        render();
    }
}

/* =============================
   SAVE
============================= */
function save() {
    localStorage.setItem("inventory", JSON.stringify(products));
}

/* =============================
   RENDER TABLE
============================= */
function render() {
    const search = document.getElementById("search").value.toLowerCase();
    const category = document.getElementById("category").value;
    const sort = document.getElementById("sort").value;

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
                <img class="product-img" src="${p.image || 'https://via.placeholder.com/40'}" alt="product">
                <span>${p.name}</span>
            </td>
            <td>${p.category}</td>
            <td>₱${Number(p.price).toFixed(2)}</td>
            <td>${p.stock}</td>

            <td style="text-align:right;">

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

/* =============================
   MODAL CONTROL
============================= */
function openAddModal() {
    editingId = null;

    document.getElementById("modal-title").innerText = "Add Product";
    document.getElementById("edit-id").value = "";
    document.getElementById("name").value = "";
    document.getElementById("price").value = "";
    document.getElementById("stock").value = "";
    document.getElementById("category-input").value = "Poultry";
    document.getElementById("image").value = "";
    document.getElementById("image-preview").src = "https://via.placeholder.com/120";
    currentImageData = "";
    document.getElementById("image").onchange = handleImageUpload;

    document.getElementById("modal-overlay").classList.remove("hidden");
}

function openEditModal(id) {
    const p = products.find(x => x.id === id);
    if (!p) return;

    editingId = id;

    document.getElementById("modal-title").innerText = "Edit Product";
    document.getElementById("edit-id").value = p.id;
    document.getElementById("name").value = p.name;
    document.getElementById("price").value = p.price;
    document.getElementById("stock").value = p.stock;
    document.getElementById("category-input").value = p.category;
    document.getElementById("image").value = "";
    document.getElementById("image-preview").src = p.image || "https://via.placeholder.com/120";
    currentImageData = p.image || "";
    document.getElementById("image").onchange = handleImageUpload;

    document.getElementById("modal-overlay").classList.remove("hidden");
}

function closeModal(e) {
    if (!e || e.target.id === "modal-overlay") {
        document.getElementById("modal-overlay").classList.add("hidden");
    }
}

/* =============================
   SAVE (ADD / EDIT)
============================= */
function saveProduct() {
    const name = document.getElementById("name").value.trim();
    const category = document.getElementById("category-input").value;
    const price = parseFloat(document.getElementById("price").value);
    const stock = parseInt(document.getElementById("stock").value);

    if (!name || isNaN(price) || isNaN(stock)) {
        alert("Please complete all fields correctly.");
        return;
    }

    // EDIT MODE
    if (editingId !== null) {
        const product = products.find(p => p.id === editingId);
        if (product) {
            product.name = name;
            product.category = category;
            product.price = price;
            product.stock = stock;
            if (currentImageData) product.image = currentImageData;
        }
    } 
    // ADD MODE
    else {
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


/* =============================
   DELETE
============================= */
let deleteId = null;

function deleteProduct(id) {
    deleteId = id;
    document.getElementById("delete-modal").classList.remove("hidden");
}

function closeDeleteModal(e) {
    if (!e || e.target.id === "delete-modal") {
        document.getElementById("delete-modal").classList.add("hidden");
        deleteId = null;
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

/* =============================
   LOGOUT
============================= */
function logout() {
    document.getElementById("logout-modal").classList.remove("hidden");
}

function closeLogoutModal() {
    document.getElementById("logout-modal").classList.add("hidden");
}

function confirmLogout() {
    window.location.href = "../auth/login_type.html";
}