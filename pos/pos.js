// 1. Sidebar HTML Component (STAYS UNCHANGED)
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

function setupNavigation() {
    const currentPath = "../" + window.location.pathname.substring(1);
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        const page = item.getAttribute('data-page');
        if (currentPath.includes(page.replace('..', ''))) item.classList.add('active');
        item.addEventListener('click', () => { window.location.href = page; });
    });
}

let products = [];
let cart = [];
let currentCategory = "all";
let currentSearch = "";
let paymentMode = 'cash';

document.addEventListener('DOMContentLoaded', async () => {
    const container = document.getElementById('sidebar-container');
    if (container) {
        container.innerHTML = sidebarHTML;
        setupNavigation();
    }
    
    await loadProducts();
    setupEventListeners();
    renderProducts();
    updateUI();
});

async function loadProducts() {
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

function setupEventListeners() {
    document.getElementById('product-search').addEventListener('input', (e) => {
        currentSearch = e.target.value.toLowerCase();
        renderProducts();
    });

    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCategory = btn.dataset.category;
            renderProducts();
        });
    });

    document.getElementById('amount-input').addEventListener('input', validatePayment);
    
    document.querySelectorAll('input[name="payment-mode"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            paymentMode = e.target.value;
            validatePayment();
        });
    });

    document.getElementById('void-order').addEventListener('click', () => {
        cart = [];
        document.getElementById('amount-input').value = '';
        updateUI();
    });

    document.getElementById('checkout-btn').addEventListener('click', completeTransaction);
}

function renderProducts() {
    const grid = document.getElementById('product-grid');
    const filtered = products.filter(p =>
        (currentCategory === "all" || p.category === currentCategory) &&
        p.name.toLowerCase().includes(currentSearch)
    );

    grid.innerHTML = filtered.map(p => {
        const disabled = p.stock <= 0;
        return `
        <div class="product-card" onclick="${disabled ? '' : `addToCart(${p.id})`}" style="${disabled ? 'opacity:0.5;' : ''}">
            <div class="product-img"><i class='bx bx-package'></i></div>
            <h4>${p.name}</h4>
            <p class="price">₱${p.price.toFixed(2)}</p>
            <small>${disabled ? 'Out of Stock' : `Stock: ${p.stock}`}</small>
        </div>`;
    }).join('');
}

function addToCart(id) {
    const product = products.find(p => p.id === id);
    const item = cart.find(i => i.id === id);
    if (item) {
        if (item.qty < product.stock) item.qty++;
    } else {
        cart.push({ ...product, qty: 1 });
    }
    updateUI();
}

function updateUI() {
    const tbody = document.getElementById('cart-items');
    const emptyMsg = document.getElementById('empty-cart-msg');
    
    if (!cart.length) {
        tbody.innerHTML = '';
        emptyMsg.style.display = 'block';
        document.getElementById('grand-total').innerText = "₱0.00";
    } else {
        emptyMsg.style.display = 'none';
        tbody.innerHTML = cart.map(i => `
            <tr>
                <td>${i.name}</td>
                <td>₱${(i.price * i.qty).toFixed(2)}</td>
                <td>
                    <div class="qty-btn-group">
                        <button class="qty-control" onclick="changeQty(${i.id},-1)">-</button>
                        <span>${i.qty}</span>
                        <button class="qty-control" onclick="changeQty(${i.id},1)">+</button>
                    </div>
                </td>
                <td><button class="btn-remove-item" onclick="removeCartItem(${i.id})"><i class='bx bx-trash'></i></button></td>
            </tr>
        `).join('');
        
        const total = cart.reduce((s,i) => s + (i.price * i.qty), 0);
        document.getElementById('grand-total').innerText = `₱${total.toFixed(2)}`;
    }
    validatePayment();
}

function changeQty(id, delta) {
    const item = cart.find(i => i.id === id);
    const product = products.find(p => p.id === id);
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
    if (item.qty > product.stock) item.qty = product.stock;
    updateUI();
}

function removeCartItem(id) {
    cart = cart.filter(i => i.id !== id);
    updateUI();
}

function validatePayment() {
    const total = cart.reduce((s,i) => s + (i.price * i.qty), 0);
    const amountReceived = parseFloat(document.getElementById('amount-input').value) || 0;
    const checkoutBtn = document.getElementById('checkout-btn');

    const change = amountReceived - total;
    document.getElementById('change-amount').innerText = `₱${change >= 0 ? change.toFixed(2) : "0.00"}`;
    
    // Enable button if there are items and enough money is received
    checkoutBtn.disabled = (cart.length === 0 || amountReceived < total);
}

function completeTransaction() {
    const total = cart.reduce((s,i) => s + (i.price * i.qty), 0);
    const amount = parseFloat(document.getElementById('amount-input').value) || 0;
    const receipt = document.getElementById('receipt-data');

    receipt.innerHTML = `
        <div class="receipt">
            <div class="receipt-header"><h3>CHICK-EN KIOSK</h3><p>${new Date().toLocaleString()}</p></div>
            <div class="receipt-divider"></div>
            ${cart.map(i => `<div class="receipt-row"><span>${i.name} x${i.qty}</span><span>₱${(i.price*i.qty).toFixed(2)}</span></div>`).join('')}
            <div class="receipt-divider"></div>
            <div class="receipt-row" style="font-weight:bold"><span>TOTAL</span><span>₱${total.toFixed(2)}</span></div>
            <div class="receipt-row"><span>METHOD</span><span>${paymentMode.toUpperCase()}</span></div>
            <div class="receipt-row"><span>RECEIVED</span><span>₱${amount.toFixed(2)}</span></div>
            <div class="receipt-row"><span>CHANGE</span><span>₱${(amount - total).toFixed(2)}</span></div>
            <div class="receipt-divider"></div>
            <p style="text-align:center">THANK YOU!</p>
        </div>
    `;

    // Update Stock
    cart.forEach(item => {
        const product = products.find(p => p.id === item.id);
        if (product) product.stock -= item.qty;
    });

    localStorage.setItem('inventory', JSON.stringify(products));

    // Save Sale
    const sales = JSON.parse(localStorage.getItem('sales')) || [];
    sales.push({ id: Date.now(), date: new Date().toLocaleString(), total, paymentMode });
    localStorage.setItem('sales', JSON.stringify(sales));

    document.getElementById('receipt-modal').style.display = 'flex';
    cart = [];
    document.getElementById('amount-input').value = '';
    renderProducts();
    updateUI();
}

function closeModal() { document.getElementById('receipt-modal').style.display = 'none'; }