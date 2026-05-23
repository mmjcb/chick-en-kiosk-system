function addToCart(id) {
    const product = products.find(p => String(p.id) === String(id));
    if (!product) return;

    const item = cart.find(i => String(i.id) === String(id));

    if (product.stock <= 0 || (product.type !== "wholesale" && product.stock < 1)) return;

    if (product.type === "wholesale") {
        const addWeight = Math.min(500, Math.floor(product.stock * 1000));

        if (addWeight <= 0) return;

        if (item) {
            item.weight += addWeight;
        } else {
            cart.push({ ...product, weight: addWeight, qty: 1 });
        }

        product.stock = Math.max(0, product.stock - (addWeight / 1000));
    } else {
        if (item) {
            item.qty++;
        } else {
            cart.push({ ...product, qty: 1 });
        }

        product.stock = Math.max(0, product.stock - 1);
    }

    updateUI();
    renderProducts();

    document.querySelector(".order-panel").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function updateUI() {
    const tbody = document.getElementById("cart-items");
    const emptyMsg = document.getElementById("empty-cart-msg");
    const proceedBtn = document.getElementById("proceed-checkout-btn");

    if (!cart.length) {
        tbody.innerHTML = "";
        emptyMsg.style.display = "block";
        document.getElementById("grand-total").innerText = "₱0.00";
        proceedBtn.disabled = true;
    } else {
        emptyMsg.style.display = "none";
        tbody.innerHTML = cart.map(i => {
            const isWholesale = i.type === "wholesale";
            const itemTotal = isWholesale
                ? (i.price * i.weight / 1000)
                : (i.price * i.qty);
            const isEditingPrice = Boolean(i.editingTotal);
            const rawImg = String(i.image || "").trim();
            const imgSrc = rawImg
                ? (/^https?:\/\//i.test(rawImg) || rawImg.startsWith("/"))
                    ? rawImg
                    : `../${rawImg.replace(/^\.?\//, "")}`
                : "";

            return `
            <div class="cart-item">
                <div class="cart-img">
                    ${imgSrc ? `<img src="${imgSrc}" alt="${i.name}">` : `<i class='bx bx-package'></i>`}
                </div>
 
                <div class="cart-details">
                    <div class="cart-top">
                        <span class="cart-name">${i.name}</span>
                        <button class="btn-remove-item" onclick="removeCartItem(${i.id})">
                            <i class='bx bx-trash'></i>
                        </button>
                    </div>

                    <div class="cart-bottom">
                        <div class="price-block">
                            <div class="cart-price-row">
                                ${
                                    isEditingPrice
                                    ? `<input type="text" value="${itemTotal.toFixed(2)}" inputmode="decimal"
                                        class="cart-price cart-price-input" data-price-edit="${i.id}"
                                        onkeydown="handlePriceEditKey(event, ${i.id})">`
                                    : `<span class="cart-price">₱${itemTotal.toFixed(2)}</span>`
                                }
                            </div>
                            <button class="price-edit-btn" onclick="${isEditingPrice ? `savePriceEdit(${i.id})` : `startPriceEdit(${i.id})`}">
                                ${isEditingPrice ? "Save" : "Edit"}
                            </button>
                        </div>

                        ${
                            isWholesale
                            ? `
                            <div class="qty-btn-group">
                                <button class="qty-control" onclick="changeQty(${i.id}, -1)">−</button>
                                <input type="number" value="${i.weight}" min="100" step="100"
                                    class="weight-input"
                                    onchange="updateWeight(${i.id}, this.value)">
                                <button class="qty-control" onclick="changeQty(${i.id}, 1)">+</button>
                            </div>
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
        }).join("");

        const total = getCartTotal();
        document.getElementById("grand-total").innerText = `₱${total.toFixed(2)}`;
        proceedBtn.disabled = false;
    }
}

function updateWeight(id, weight) {
    const item = cart.find(i => String(i.id) === String(id));
    const product = products.find(p => String(p.id) === String(id));
    const newWeight = parseFloat(weight) || 0;

    if (!item || !product) return;

    if (newWeight <= 0) {
        product.stock += (item.weight / 1000);
        cart = cart.filter(i => String(i.id) !== String(id));
    } else {
        const maxWeight = item.weight + (product.stock * 1000);
        const nextWeight = Math.min(newWeight, maxWeight);
        const diff = nextWeight - item.weight;

        item.weight = nextWeight;
        product.stock = Math.max(0, product.stock - (diff / 1000));
    }
    updateUI();
    renderProducts();
}

function changeQty(id, delta) {
    const item = cart.find(i => String(i.id) === String(id));
    const product = products.find(p => String(p.id) === String(id));

    if (!item || !product) return;

    if (product.type === "wholesale") {
        if (delta > 0) {
            const addWeight = Math.min(100, Math.floor(product.stock * 1000));
            if (addWeight <= 0) return;

            item.weight += addWeight;
            product.stock = Math.max(0, product.stock - (addWeight / 1000));
        } else {
            const removeWeight = Math.min(100, item.weight);
            item.weight -= removeWeight;
            product.stock += (removeWeight / 1000);

            if (item.weight <= 0) {
                cart = cart.filter(i => String(i.id) !== String(id));
            }
        }
    } else {
        if (delta > 0) {
            if (product.stock < 1) return;

            item.qty++;
            product.stock = Math.max(0, product.stock - 1);
        } else {
            item.qty--;
            product.stock += 1;

            if (item.qty <= 0) {
                cart = cart.filter(i => String(i.id) !== String(id));
            }
        }
    }

    updateUI();
    renderProducts();
}

function removeCartItem(id) {
    const item = cart.find(i => String(i.id) === String(id));
    restoreProductStock(item);
    cart = cart.filter(i => String(i.id) !== String(id));
    updateUI();
    renderProducts();
}

function startPriceEdit(id) {
    const item = cart.find(i => String(i.id) === String(id));
    if (!item) return;

    item.editingTotal = true;
    updateUI();

    setTimeout(() => {
        const input = document.querySelector(`[data-price-edit="${id}"]`);
        if (input) {
            input.focus();
            const end = String(input.value || "").length;
            if (typeof input.setSelectionRange === "function") {
                input.setSelectionRange(end, end);
            }
        }
    }, 0);
}

function savePriceEdit(id) {
    const input = document.querySelector(`[data-price-edit="${id}"]`);
    if (!input) return;
    commitPriceEdit(id, input.value);
}

function handlePriceEditKey(event, id) {
    if (event.key === "Enter") {
        event.preventDefault();
        commitPriceEdit(id, event.target.value);
    }

    if (event.key === "Escape") {
        event.preventDefault();
        cancelPriceEdit(id);
    }
}

function commitPriceEdit(id, value) {
    const item = cart.find(i => String(i.id) === String(id));
    if (!item) return;

    const nextTotal = parseFloat(value);
    const divisor = item.type === "wholesale"
        ? (parseFloat(item.weight) || 0) / 1000
        : (parseFloat(item.qty) || 0);

    if (Number.isFinite(nextTotal) && divisor > 0) {
        item.price = Math.max(0, nextTotal / divisor);
    }

    item.editingTotal = false;
    updateUI();
}

function cancelPriceEdit(id) {
    const item = cart.find(i => String(i.id) === String(id));
    if (!item) return;
    item.editingTotal = false;
    updateUI();
}

function getCartTotal() {
    return cart.reduce((sum, item) => {
        if (item.type === "wholesale") {
            return sum + (item.price * item.weight / 1000);
        }

        return sum + (item.price * item.qty);
    }, 0);
}

function restoreProductStock(item) {
    if (!item) return;

    const product = products.find(p => String(p.id) === String(item.id));
    if (!product) return;

    if (item.type === "wholesale") {
        product.stock += (parseFloat(item.weight) || 0) / 1000;
    } else {
        product.stock += parseFloat(item.qty) || 0;
    }
}

function clearCurrentOrder() {
    if (!cart.length) return;

    if (!confirm("Void current order?")) {
        return;
    }

    cart.forEach(restoreProductStock);
    cart = [];
    discountAmount = 0;
    remarksText = "";
    document.getElementById("discount-input").value = "";
    document.getElementById("remarks-input").value = "";
    document.getElementById("amount-input").value = "";
    document.getElementById("gcash-ref").value = "";
    document.getElementById("gcash-error").innerText = "";

    const confirmRefBtn = document.getElementById("confirm-ref-btn");
    confirmRefBtn.classList.remove("confirmed");
    confirmRefBtn.innerText = "Confirm Reference";
    gcashConfirmed = false;

    updateUI();
    renderProducts();
}
