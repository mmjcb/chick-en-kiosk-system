// sidebar
const sidebarHTML = `
<aside class="sidebar">
    <div class="logo-section">
        <img src="../assets/logo.png" alt="Logo" class="brand-logo">
        <div class="brand-names">
            <span class="name-top">Chick en</span>
            <span class="name-bottom">Kiosk</span>
        </div>
    </div>

    <nav class="nav-menu">
        <ul>
            <li class="nav-item" data-page="../index.html">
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
        <div class="user-profile">
            <img src="https://ui-avatars.com/api/?name=Admin&background=fdda50&color=4b3b10" alt="User">
            <div class="user-info">
                <span class="user-name">Manager</span>
                <span class="user-role">Administrator</span>
            </div>
        </div>
    </div>
</aside>
`;

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('sidebar-container');
    if (container) {
        container.innerHTML = sidebarHTML;

        // Logic to set Active link based on the URL
        const currentPath = "../" + window.location.pathname.substring(1);
        
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            const page = item.getAttribute('data-page');
            
            // Check if current file name matches the nav-item data-page
            if (currentPath === page) {
                item.classList.add('active');
            }

            // Click event to navigate
            item.addEventListener('click', () => {
                // If you are in a subfolder, you might need to adjust paths here
                // For now, this assumes all files are in the root directory
                window.location.href = page;
            });
        });
    }
});






// ... [Keep your existing sidebarHTML and DOMContentLoaded logic for sidebar] ...

// =====================
// STATE
// =====================
let products = [];
let editingId = null;

document.addEventListener('DOMContentLoaded', async () => {
    await load();
    render();
    setupValidationListeners();
});

async function load() {
    try {
        const stored = localStorage.getItem('inventory');
        if (stored) {
            products = JSON.parse(stored);
        } else {
            const res = await fetch('../db.json');
            const data = await res.json();
            products = data.inventory;
        }
    } catch (err) { console.error(err); }
}

// =====================
// UI RENDERING
// =====================
function render() {
    const search = document.getElementById('search').value.toLowerCase();
    const cat = document.getElementById('category').value;
    const sort = document.getElementById('sort').value;

    let list = [...products];

    // Filter
    list = list.filter(p =>
        (cat === "all" || p.category === cat) &&
        p.name.toLowerCase().includes(search)
    );

    // Sort
    list.sort((a,b) => {
        if(sort === "name") return a.name.localeCompare(b.name);
        if(sort === "stock") return a.stock - b.stock;
        return a.id - b.id;
    });

    const tbody = document.getElementById('tbody');
    tbody.innerHTML = list.map(p => {
        let statusClass = "in", statusText = "In Stock";
        if(p.stock === 0) { statusClass="out"; statusText="Out of Stock"; }
        else if(p.stock <= 10) { statusClass="low"; statusText="Low Stock"; }

        if(editingId === p.id) {
            return `
            <tr class="editing-row">
                <td>${p.id}</td>
                <td><input id="e-name" class="edit-input" value="${p.name}"><span id="e-name-error" class="error-msg"></span></td>
                <td>
                    <select id="e-cat" class="edit-input">
                        <option ${p.category==="Poultry"?"selected":""}>Poultry</option>
                        <option ${p.category==="Organs"?"selected":""}>Organs</option>
                        <option ${p.category==="Pork"?"selected":""}>Pork</option>
                        <option ${p.category==="Processed"?"selected":""}>Processed</option>
                    </select>
                </td>
                <td><input id="e-price" class="edit-input" type="number" value="${p.price}"><span id="e-price-error" class="error-msg"></span></td>
                <td><input id="e-stock" class="edit-input" type="number" value="${p.stock}"><span id="e-stock-error" class="error-msg"></span></td>
                <td>
                    <select id="e-type" class="edit-input">
                        <option value="processed" ${p.type==="processed"?"selected":""}>Processed</option>
                        <option value="wholesale" ${p.type==="wholesale"?"selected":""}>Wholesale</option>
                    </select>
                </td>
                <td><span class="status ${statusClass}">${statusText}</span></td>
                <td style="text-align: right;">
                    <button class="save-btn" onclick="saveEdit(${p.id})">Save</button>
                    <button class="del-btn" onclick="cancelEdit()"><i class='bx bx-x'></i></button>
                </td>
            </tr>`;
        }

        return `
        <tr>
            <td>#${p.id}</td>
            <td style="font-weight: 600; color: var(--brand-dark)">${p.name}</td>
            <td>${p.category}</td>
            <td style="font-weight: 700;">₱${parseFloat(p.price).toFixed(2)}</td>
            <td>${p.stock} units</td>
            <td><span style="font-size: 0.85rem; padding: 4px 8px; background: ${p.type==='wholesale'?'#fef3c7':'#dbeafe'}; color: ${p.type==='wholesale'?'#92400e':'#1e40af'}; border-radius: 6px;">${p.type==='wholesale'?'Wholesale':'Processed'}</span></td>
            <td><span class="status ${statusClass}">${statusText}</span></td>
            <td style="text-align: right;">
                <button class="edit-btn" onclick="edit(${p.id})"><i class='bx bxs-edit'></i></button>
                <button class="del-btn" onclick="del(${p.id})"><i class='bx bxs-trash'></i></button>
            </td>
        </tr>`;
    }).join('');
}

// =====================
// MODAL LOGIC
// =====================
function toggleAdd() {
    const modal = document.getElementById('modal-overlay');
    modal.classList.toggle('hidden');
    if (!modal.classList.contains('hidden')) {
        clearErrors('new-');
    }
}

function closeModal(e) {
    if(e.target.id === 'modal-overlay') toggleAdd();
}

// =====================
// CORE ACTIONS
// =====================
function addProduct() {
    clearErrors('new-');
    const name = document.getElementById('new-name').value;
    const price = parseFloat(document.getElementById('new-price').value);
    const stock = parseInt(document.getElementById('new-stock').value);
    const cat = document.getElementById('new-category').value;
    const type = document.getElementById('new-type').value;

    if (!validateProduct(name, price, stock, 'new-')) return;

    const id = products.length > 0 ? Math.max(...products.map(p=>p.id)) + 1 : 1;
    products.push({id, name: name.trim(), price, stock, category: cat, type});
    
    saveToStorage();
    toggleAdd();
    render();
}

function edit(id) {
    editingId = id;
    render();
}

function cancelEdit() {
    editingId = null;
    render();
}

function saveEdit(id) {
    clearErrors('e-');
    const name = document.getElementById('e-name').value;
    const price = parseFloat(document.getElementById('e-price').value);
    const stock = parseInt(document.getElementById('e-stock').value);
    const cat = document.getElementById('e-cat').value;
    const type = document.getElementById('e-type').value;

    if (!validateProduct(name, price, stock, 'e-')) return;

    const p = products.find(x=>x.id===id);
    Object.assign(p, {name: name.trim(), category: cat, price, stock, type});

    saveToStorage();
    editingId = null;
    render();
}

function del(id) {
    if(confirm("Delete this product?")) {
        products = products.filter(p=>p.id!==id);
        saveToStorage();
        render();
    }
}

// =====================
// UTILS
// =====================
function saveToStorage() {
    localStorage.setItem('inventory', JSON.stringify(products));
}

function validateProduct(name, price, stock, prefix) {
    let isValid = true;
    if(!name.trim()) { showError(prefix+'name-error', 'Required'); isValid = false; }
    if(isNaN(price) || price <= 0) { showError(prefix+'price-error', 'Invalid Price'); isValid = false; }
    if(isNaN(stock) || stock < 0) { showError(prefix+'stock-error', 'Invalid Stock'); isValid = false; }
    return isValid;
}

function showError(id, msg) {
    const el = document.getElementById(id);
    if(el) { el.textContent = msg; el.classList.add('show'); }
}

function clearErrors(prefix) {
    ['name-error', 'price-error', 'stock-error'].forEach(s => {
        const el = document.getElementById(prefix+s);
        if(el) { el.textContent = ''; el.classList.remove('show'); }
    });
}

function setupValidationListeners() {
    document.getElementById('search').addEventListener('input', render);
    document.getElementById('category').addEventListener('change', render);
    document.getElementById('sort').addEventListener('change', render);
}