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
            <li class="nav-item active" data-page="../pos/pos.html">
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
let cart = [];
let currentCategory = "all";
let currentType = "all";
let currentSearch = "";
let paymentMode = 'cash';
let gcashConfirmed = false;
let discountAmount = 0;
let remarksText = '';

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
        console.log("📡 Fetching db.json FIRST...");

        const res = await fetch('../db.json');

        if (!res.ok) throw new Error("Fetch failed");

        const data = await res.json();
        console.log("📦 JSON loaded:", data);

        // ALWAYS use db.json as source of truth
        products = data.inventory || [];

        // Save to localStorage (optional cache)
        localStorage.setItem('inventory', JSON.stringify(products));

        console.log("✅ Loaded from db.json (fresh)");

    } catch (err) {
        console.warn("⚠️ Failed to fetch db.json, using localStorage fallback");

        const stored = localStorage.getItem('inventory');

        if (stored) {
            products = JSON.parse(stored);
            console.log("✅ Loaded from localStorage fallback:", products);
        } else {
            console.error("❌ No data available at all");
            products = [];
        }
    }
}

function setupEventListeners() {
    document.getElementById('product-search').addEventListener('input', (e) => {
        currentSearch = e.target.value.toLowerCase();
        renderProducts();
    });

    document.getElementById('type-filter').addEventListener('change', (e) => {
        currentType = e.target.value;
        renderProducts();
    });

    document.querySelectorAll('#category-filters .filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#category-filters .filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCategory = btn.dataset.category;
            renderProducts();
        });
    });

    document.getElementById('amount-input').addEventListener('input', () => {
        updateChangeDisplay();
        validatePayment();
    });    

    document.querySelectorAll('input[name="payment-mode"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            paymentMode = e.target.value;
            const gcashForm = document.getElementById('gcash-form');
            const gcashRef = document.getElementById('gcash-ref');
            const gcashError = document.getElementById('gcash-error');
            const confirmRefBtn = document.getElementById('confirm-ref-btn');
            
            if (paymentMode === 'gcash' || paymentMode === 'grab') {
                gcashForm.style.display = 'block';
            } else {
                gcashForm.style.display = 'none';
                gcashRef.value = '';
                gcashError.innerText = '';
                gcashError.style.color = '';
                confirmRefBtn.classList.remove('confirmed');
                confirmRefBtn.innerText = 'Confirm Reference';
                gcashConfirmed = false;
            }
            validatePayment();
        });
    });

    document.getElementById('gcash-ref').addEventListener('input', validateGCashReference);
    
    document.getElementById('confirm-ref-btn').addEventListener('click', confirmGCashReference);

    document.getElementById('proceed-checkout-btn').addEventListener('click', openCheckoutModal);
    document.getElementById('cancel-checkout-btn').addEventListener('click', closeCheckoutModal);
    document.getElementById('complete-checkout-btn').addEventListener('click', completeTransaction);
    document.getElementById('discount-input').addEventListener('input', (e) => {
        discountAmount = parseFloat(e.target.value) || 0;
        validatePayment();
    });
    document.getElementById('remarks-input').addEventListener('input', (e) => {
        remarksText = e.target.value.trim();
    });

    document.getElementById('void-order').addEventListener('click', () => {
        cart = [];
        discountAmount = 0;
        remarksText = '';
        document.getElementById('discount-input').value = '';
        document.getElementById('remarks-input').value = '';
        document.getElementById('amount-input').value = '';
        document.getElementById('gcash-ref').value = '';
        document.getElementById('gcash-error').innerText = '';
        const confirmRefBtn = document.getElementById('confirm-ref-btn');
        confirmRefBtn.classList.remove('confirmed');
        confirmRefBtn.innerText = 'Confirm Reference';
        gcashConfirmed = false;
        updateUI();
    });

}

function renderProducts() {
    const grid = document.getElementById('product-grid');
    const sortValue = document.getElementById('sort-filter').value; // Get the current sort selection

    // 1. FILTERING
    let filtered = products.filter(p => {
        const category = (p.category || "").toLowerCase().trim();
        const type = (p.type || "processed").toLowerCase();
        const search = (p.name || "").toLowerCase();

        return (
            (currentCategory === "all" || category === currentCategory.toLowerCase()) &&
            (currentType === "all" || type === currentType.toLowerCase()) &&
            search.includes(currentSearch)
        );
    });

    // 2. SORTING (New logic added here)
    filtered.sort((a, b) => {
        switch (sortValue) {
            case 'name-asc':
                return a.name.localeCompare(b.name);
            case 'name-desc':
                return b.name.localeCompare(a.name);
            case 'price-low':
                return a.price - b.price;
            case 'price-high':
                return b.price - a.price;
            case 'stock-low':
                return a.stock - b.stock;
            case 'id-asc':
                return a.id - b.id;
            default:
                return 0;
        }
    });

    // 3. RENDERING
    grid.innerHTML = filtered.map(p => {
        const disabled = p.stock <= 0;
        const isWholesale = (p.type === 'wholesale');
        const typeLabel = isWholesale ? '(per kg)' : '';

        return `
        <div class="product-card ${disabled ? 'disabled' : ''}" data-id="${p.id}">
            
            <div class="product-img">
                <i class='bx bx-package'></i>
            </div>

            <div class="product-info">
                <span class="product-name">${p.name}</span>
                <span class="product-price">₱${p.price.toFixed(2)}</span>
                <span class="product-category">${p.category || 'Uncategorized'}</span>
                <span class="product-stock">
                    ${disabled ? 'Out of Stock' : `Stock: ${p.stock}`}
                </span>
            </div>

        </div>
        `;
    }).join('');

    // ✅ ADD EVENT LISTENERS AFTER RENDER
    document.querySelectorAll('.product-card').forEach(card => {
        if (!card.classList.contains('disabled')) {
            card.addEventListener('click', () => {
                const id = parseInt(card.dataset.id);
                addToCart(id);
            });
        }
    });
}

function addToCart(id) {
    const product = products.find(p => String(p.id) === String(id));

    if (!product) {
        console.error("❌ Product not found for ID:", id, products);
        return;
    }

    const item = cart.find(i => String(i.id) === String(id));

    if (product.type === 'wholesale') {
        if (item) {
            item.weight += 500;
        } else {
            cart.push({ ...product, weight: 500, qty: 1 });
        }
    } else {
        if (item) {
            if (item.qty < product.stock) item.qty++;
        } else {
            cart.push({ ...product, qty: 1 });
        }
    }

    updateUI();
}

function updateUI() {
    const tbody = document.getElementById('cart-items');
    const emptyMsg = document.getElementById('empty-cart-msg');
    const proceedBtn = document.getElementById('proceed-checkout-btn');
    
    if (!cart.length) {
        tbody.innerHTML = '';
        emptyMsg.style.display = 'block';
        document.getElementById('grand-total').innerText = "₱0.00";
        proceedBtn.disabled = true;
    } else {
        emptyMsg.style.display = 'none';
        tbody.innerHTML = cart.map(i => {
            const isWholesale = i.type === 'wholesale';
            const itemTotal = isWholesale 
                ? (i.price * i.weight / 1000) 
                : (i.price * i.qty);

            return `
            <div class="cart-item">

                <!-- IMAGE -->
                <div class="cart-img">
                    <i class='bx bx-package'></i>
                </div>

                <!-- DETAILS -->
                <div class="cart-details">
                    <div class="cart-top">
                        <span class="cart-name">${i.name}</span>
                        <button class="btn-remove-item" onclick="removeCartItem(${i.id})">
                            <i class='bx bx-trash'></i>
                        </button>
                    </div>

                    <div class="cart-bottom">
                        <span class="cart-price">₱${itemTotal.toFixed(2)}</span>

                        ${
                            isWholesale
                            ? `
                            <input type="number" value="${i.weight}" min="100" step="100"
                                class="weight-input"
                                onchange="updateWeight(${i.id}, this.value)">
                            `
                            : `
                            <div class="qty-btn-group">
                                <button class="qty-control" onclick="changeQty(${i.id}, -1)">−</button>
                                <span>${i.qty}</span>
                                <button class="qty-control" onclick="changeQty(${i.id}, 1)">+</button>
                            </div>
                            `
                        }
                    </div>
                </div>

            </div>
            `;
        }).join('');
        
        const total = cart.reduce((s,i) => {
            if (i.type === 'wholesale') {
                return s + (i.price * i.weight / 1000);
            } else {
                return s + (i.price * i.qty);
            }
        }, 0);
        document.getElementById('grand-total').innerText = `₱${total.toFixed(2)}`;
        proceedBtn.disabled = false;
    }
}

function updateWeight(id, weight) {
    const item = cart.find(i => i.id === id);
    const newWeight = parseFloat(weight) || 0;
    
    if (newWeight <= 0) {
        cart = cart.filter(i => i.id !== id);
    } else {
        item.weight = newWeight;
    }
    updateUI();
}

function changeQty(id, delta) {
    const item = cart.find(i => String(i.id) === String(id));
    const product = products.find(p => String(p.id) === String(id));

    if (!item || !product) return; // safety guard

    if (product.type === 'wholesale') {
        item.weight += delta;
        if (item.weight <= 0) {
            cart = cart.filter(i => String(i.id) !== String(id));
        }
    } else {
        item.qty += delta;

        if (item.qty <= 0) {
            cart = cart.filter(i => String(i.id) !== String(id));
        }

        if (item.qty > product.stock) {
            item.qty = product.stock;
        }
    }

    updateUI();
}

function removeCartItem(id) {
    cart = cart.filter(i => i.id !== id);
    updateUI();
}

function validateGCashReference() {
    const gcashRef = document.getElementById('gcash-ref');
    const gcashError = document.getElementById('gcash-error');
    const confirmRefBtn = document.getElementById('confirm-ref-btn');
    const value = gcashRef.value;

    if (!value) {
        gcashError.innerText = '';
        confirmRefBtn.disabled = true;
        return false;
    }

    const errors = [];
    
    if (!/^\d*$/.test(value)) {
        errors.push('Reference number must contain only digits');
    }
    
    if (value.length > 13) {
        errors.push('Reference number cannot exceed 13 characters');
    }

    if (errors.length > 0) {
        gcashError.innerText = errors.join('. ');
        gcashError.style.color = '#b60320';
        confirmRefBtn.disabled = true;
        return false;
    } else {
        gcashError.innerText = '';
        confirmRefBtn.disabled = false;
        return true;
    }
}

function confirmGCashReference() {
    if (validateGCashReference()) {
        gcashConfirmed = true;
        const confirmRefBtn = document.getElementById('confirm-ref-btn');
        confirmRefBtn.classList.add('confirmed');
        confirmRefBtn.innerText = '✓ Confirmed';
        validatePayment();
    } else {
        gcashConfirmed = false;
        const confirmRefBtn = document.getElementById('confirm-ref-btn');
        confirmRefBtn.classList.remove('confirmed');
        confirmRefBtn.innerText = 'Confirm Reference';
        validatePayment();
    }
}

function validatePayment() {
    const completeBtn = document.getElementById('complete-checkout-btn');

    const hasItems = cart.length > 0;
    const { discountedTotal, amount } = updateChangeDisplay();

    let isValid = false;

    if (paymentMode === 'gcash' || paymentMode === 'grab') {
        isValid = hasItems && gcashConfirmed;
    } else {
        isValid = hasItems && amount > 0 && amount >= discountedTotal;
    }

    completeBtn.disabled = !isValid;
}

function updateChangeDisplay() {
    const total = cart.reduce((s, i) => {
        if (i.type === 'wholesale') {
            return s + (i.price * i.weight / 1000);
        } else {
            return s + (i.price * i.qty);
        }
    }, 0);

    const discountedTotal = Math.max(0, total - discountAmount);
    const amount = parseFloat(document.getElementById('amount-input').value) || 0;

    const change = amount - discountedTotal;

    document.getElementById('change-amount-display').innerText =
        `₱${change >= 0 ? change.toFixed(2) : '0.00'}`;

    return { discountedTotal, amount };
}

function completeTransaction() {
    const total = cart.reduce((s,i) => {
        if (i.type === 'wholesale') {
            return s + (i.price * i.weight / 1000);
        } else {
            return s + (i.price * i.qty);
        }
    }, 0);
    const discountedTotal = Math.max(0, total - discountAmount);
    const amount = parseFloat(document.getElementById('amount-input').value) || 0;
    const receipt = document.getElementById('receipt-data');
    const gcashRefNumber = (paymentMode === 'gcash' || paymentMode === 'grab') ? document.getElementById('gcash-ref').value : '';

    let receiptHTML = `
        <div class="receipt">
            <div class="receipt-header"><h3>CHICK-EN KIOSK</h3><p>${new Date().toLocaleString()}</p></div>
            <div class="receipt-divider"></div>
            ${cart.map(i => {
                const linePrice = i.type === 'wholesale' ? (i.price * i.weight / 1000) : (i.price * i.qty);
                const qtyLabel = i.type === 'wholesale' ? `${i.weight}g` : `x${i.qty}`;
                return `<div class="receipt-row"><span>${i.name} ${qtyLabel}</span><span>₱${linePrice.toFixed(2)}</span></div>`;
            }).join('')}
            <div class="receipt-divider"></div>
            <div class="receipt-row"><span>SUBTOTAL</span><span>₱${total.toFixed(2)}</span></div>
    `;

    if (discountAmount > 0) {
        receiptHTML += `<div class="receipt-row"><span>DISCOUNT</span><span>-₱${discountAmount.toFixed(2)}</span></div>`;
    }

    receiptHTML += `
            <div class="receipt-row" style="font-weight:bold"><span>TOTAL</span><span>₱${discountedTotal.toFixed(2)}</span></div>
            <div class="receipt-row"><span>METHOD</span><span>${paymentMode.toUpperCase()}</span></div>
    `;

    if (paymentMode === 'gcash' || paymentMode === 'grab') {
        receiptHTML += `<div class="receipt-row"><span>REF NUMBER</span><span>${gcashRefNumber}</span></div>`;
    } else {
        receiptHTML += `<div class="receipt-row"><span>RECEIVED</span><span>₱${amount.toFixed(2)}</span></div>
                        <div class="receipt-row"><span>CHANGE</span><span>₱${(amount - discountedTotal).toFixed(2)}</span></div>`;
    }

    if (remarksText) {
        receiptHTML += `<div class="receipt-row"><span>REMARKS</span><span>${remarksText}</span></div>`;
    }

    receiptHTML += `
            <div class="receipt-divider"></div>
            <p style="text-align:center">THANK YOU!</p>
        </div>
    `;

    receipt.innerHTML = receiptHTML;

    // Update Stock
    cart.forEach(item => {
        const product = products.find(p => p.id === item.id);
        if (product) product.stock -= item.qty;
    });

    localStorage.setItem('inventory', JSON.stringify(products));

    // Save Sale
    const sales = JSON.parse(localStorage.getItem('sales')) || [];
    const saleData = { 
        id: Date.now(), 
        date: new Date().toLocaleString(), 
        subtotal: total,
        discount: discountAmount,
        total: discountedTotal, 
        paymentMode 
    };
    if (paymentMode === 'gcash' || paymentMode === 'grab') {
        saleData.referenceNumber = gcashRefNumber;
    } else {
        saleData.amountReceived = amount;
        saleData.change = amount - discountedTotal;
    }
    if (remarksText) saleData.remarks = remarksText;
    sales.push(saleData);
    localStorage.setItem('sales', JSON.stringify(sales));

    closeCheckoutModal();
    document.getElementById('receipt-modal').style.display = 'flex';
    document.body.classList.add('modal-open');
    cart = [];
    discountAmount = 0;
    remarksText = '';
    document.getElementById('discount-input').value = '';
    document.getElementById('remarks-input').value = '';
    document.getElementById('amount-input').value = '';
    document.getElementById('gcash-ref').value = '';
    document.getElementById('gcash-error').innerText = '';
    const confirmRefBtn = document.getElementById('confirm-ref-btn');
    confirmRefBtn.classList.remove('confirmed');
    confirmRefBtn.innerText = 'Confirm Reference';
    gcashConfirmed = false;
    renderProducts();
    updateUI();
}

function openCheckoutModal() {
    const total = cart.reduce((s,i) => {
        if (i.type === 'wholesale') {
            return s + (i.price * i.weight / 1000);
        } else {
            return s + (i.price * i.qty);
        }
    }, 0);

    discountAmount = Math.min(
        Math.max(parseFloat(document.getElementById('discount-input').value) || 0, 0),
        total
    );

    document.getElementById('discount-input').value = discountAmount > 0 ? discountAmount : '';
    document.getElementById('remarks-input').value = remarksText;
    document.getElementById('amount-input').value = '';

    // ✅ FIX: update checkout total display
    document.getElementById('grand-total-checkout').innerText = `₱${total.toFixed(2)}`;

    document.getElementById('change-amount-display').innerText = `₱0.00`;

    document.getElementById('checkout-modal').style.display = 'flex';
    document.body.classList.add('modal-open');

    validatePayment();
}

function closeCheckoutModal() {
    document.getElementById('checkout-modal').style.display = 'none';
    document.body.classList.remove('modal-open');
}

function closeReceiptModal() { 
    document.getElementById('receipt-modal').style.display = 'none';
    document.body.classList.remove('modal-open');
}

/* =============================
   LOGOUT
============================= */
function logout() {
    document.getElementById('logout-modal').style.display = 'flex';
    document.body.classList.add('modal-open');
}

function closeLogoutModal() {
    document.getElementById('logout-modal').style.display = 'none';
    document.body.classList.remove('modal-open');
}

function confirmLogout() {
    window.location.href = "../auth/login_type.html";
}
