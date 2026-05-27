/* =========================
   COMPLETE TRANSACTION
========================= */
async function completeTransaction() {

    const state = getPaymentState();

    // Optional reference number
    const gcashRef =
        document.getElementById("gcash-ref")?.value.trim() || "";

    // Optional customer name
    const customerName =
        document.getElementById("customer-name")?.value.trim() || "Guest";

    if (cart.length === 0) {
        return alert("Cart is empty");
    }

    // Validate payment
    if (state.amount < (state.total - 0.01)) {
        return alert("Insufficient payment");
    }

    const payload = {
        customer_name: customerName,
        payment_mode: paymentMode,
        amount_received: state.amount,

        // Optional fields
        discount: state.discount || 0,

        // total after discount
        total_with_disc: state.total || 0,

        remarks: remarksText || "",

        cart: cart,
        gcash_ref: gcashRef
    };
    try {

        const res = await fetch("actions/order_products.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const result = await res.json();

        if (!result.success) {
            alert(result.error);
            return;
        }

        // Render receipt
        renderReceipt(result, gcashRef);
        openReceiptModal();

        // Auto print immediately
        print_receipt();

        // Return to POS after printing
        closeReceiptModal();

        // Reset system
        resetAfterTransaction();

        // Notify reports/other tabs
        try {

            if (typeof BroadcastChannel !== "undefined") {

                const bc = new BroadcastChannel("sales-updates");

                bc.postMessage({
                    type: "sale-added",
                    id: result?.receipt_id ?? null
                });
            }

        } catch (e) {

            console.warn("Could not post sale update", e);
        }

    } catch (error) {

        console.error("Transaction Error:", error);

        alert("Failed to process transaction. Please check connection.");
    }
}

function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

async function searchCustomerSuggestions(query = "") {
    const res = await fetch(`actions/search_customers.php?q=${encodeURIComponent(query)}`);
    const result = await res.json();

    if (!result.success) {
        throw new Error(result.error || "Unable to load customers");
    }

    return result.customers || [];
}

function renderCustomerDropdown(customers = []) {
    const dropdown = document.getElementById("customer-dropdown");
    if (!dropdown) return;

    if (!customers.length) {
        dropdown.innerHTML = `<div class="customer-dropdown-empty">No matching customers found</div>`;
        dropdown.classList.remove("hidden");
        return;
    }

    dropdown.innerHTML = customers.map(customer => {
        const name = String(customer.customer_name || "");
        const safeName = escapeHTML(name);

        return `
            <button type="button" class="customer-dropdown-item" data-customer-name="${safeName}">
                <strong>${escapeHTML(name)}</strong>
                <span>${Number(customer.sales_count || 0)} sale(s)</span>
            </button>
        `;
    }).join("");

    dropdown.classList.remove("hidden");
}

function hideCustomerDropdown() {
    const dropdown = document.getElementById("customer-dropdown");
    if (dropdown) {
        dropdown.classList.add("hidden");
        dropdown.innerHTML = "";
    }
}

async function loadCustomerSuggestions(query = "") {
    const dropdown = document.getElementById("customer-dropdown");
    if (!dropdown) return;

    dropdown.innerHTML = `<div class="customer-dropdown-empty">Searching customers...</div>`;
    dropdown.classList.remove("hidden");

    try {
        const customers = await searchCustomerSuggestions(query);
        renderCustomerDropdown(customers);
    } catch (error) {
        dropdown.innerHTML = `<div class="customer-dropdown-empty">${error.message}</div>`;
        dropdown.classList.remove("hidden");
    }
}


/* =========================
   RECEIPT RENDER
========================= */
function renderReceipt(data, manualRef = "") {
    const receipt = document.getElementById("receipt-data");

    let html = `
        <div class="receipt">
            <div class="receipt-header">
                <h3 style="text-transform: uppercase;">CHICK-EN KIOSK</h3>
                <p>Lopez Jaena St., San Isidro, <br> Jaro, Iloilo City</p>
                <p>Tel. No.: (0948) 161-6894</p>
            </div>
            <div class="receipt-divider"></div>
            
            <div class="receipt-row"><span>Order ID:</span> <span>${data.receipt_id}</span></div>
            <div class="receipt-row"><span>Customer:</span> <span>${data.customer_name?.trim() || "Guest"}</span></div>
            <div class="receipt-row"><span>Date:</span> <span>${new Date().toLocaleString()}</span></div>
            
            <div class="receipt-divider"></div>
            
            <div class="receipt-row" style="font-weight:bold">
                <span>PRODUCT NAME</span>
                <span>QTY/PRICE</span>
            </div>
    `;

    // Items
    data.items.forEach(i => {
        const qtyLabel = i.type === "wholesale" ? (parseFloat(i.weight) + "g") : ("x" + i.qty);
        const lineTotal = parseFloat(i.price) * (i.type === "wholesale" ? (parseFloat(i.weight) / 1000) : i.qty);

        html += `
            <div class="receipt-row">
                <span style="flex: 2;">${i.name}</span>
                <span style="flex: 1;">${qtyLabel}</span>
                <span style="flex: 1; text-align: right;">₱${lineTotal.toFixed(2)}</span>
            </div>
        `;
    });

    html += `<div class="receipt-divider"></div>`;

    // Totals
    html += `
        <div class="receipt-row"><span>SUBTOTAL</span> <span>₱${parseFloat(data.subtotal || 0).toFixed(2)}</span></div>
    `;
    if (parseFloat(data.discount || 0) > 0) {
        html += `<div class="receipt-row"><span>DISCOUNT</span> <span>-₱${parseFloat(data.discount || 0).toFixed(2)}</span></div>`;
    }
    html += `
        <div class="receipt-row" style="font-weight:bold; font-size: 13px;"><span>TOTAL AMOUNT</span> <span>₱${parseFloat(data.total || 0).toFixed(2)}</span></div>
        <div class="receipt-row"><span>PAYMENT</span> <span>${paymentMode.toUpperCase()}</span></div>
        <div class="receipt-row"><span>RECEIVED</span> <span>₱${parseFloat(data.amount_received || 0).toFixed(2)}</span></div>
        <div class="receipt-row"><span>CHANGE</span> <span>₱${parseFloat(data.change || 0).toFixed(2)}</span></div>
    `;

    // Remarks (Full width block)
    if (remarksText && remarksText.trim() !== "") {
        html += `
            <div class="receipt-divider"></div>
            <div style="margin-top: 5px;">
                <strong>REMARKS:</strong><br>
                <div style="word-wrap: break-word;">${remarksText}</div>
            </div>
        `;
    }

    html += `
        <div class="receipt-divider"></div>
        <p style="text-align:center">THANK YOU AND COME AGAIN!</p>
        </div>
    `;

    receipt.innerHTML = html;
}


/* =========================
   MODALS
========================= */
function openCheckoutModal() {

    gcashConfirmed = false;

    const total = getCartTotal();

    document.getElementById("discount-input").value = "";
    document.getElementById("amount-input").value = "";
    document.getElementById("remarks-input").value = remarksText;
    const customerInput = document.getElementById("customer-name");
    if (customerInput) {
        customerInput.value = "";
    }
    hideCustomerDropdown();

    document.getElementById("grand-total-checkout").innerText =
        `₱${total.toFixed(2)}`;

    document.getElementById("change-amount-display").innerText =
        "₱0.00";

    document.getElementById("checkout-modal").style.display = "flex";

    document.body.classList.add("modal-open");

    updatePaymentUI();
}

function closeCheckoutModal() {

    document.getElementById("checkout-modal").style.display = "none";
    hideCustomerDropdown();

    document.body.classList.remove("modal-open");
}

function openReceiptModal() {
    const modal = document.getElementById("receipt-modal");
    if (modal) {
        modal.style.display = "flex";
        document.body.classList.add("modal-open");
    }
}

function closeReceiptModal() {
    const modal = document.getElementById("receipt-modal");
    if (modal) {
        modal.style.display = "none";
    }
    if (!document.getElementById("checkout-modal")?.style.display || document.getElementById("checkout-modal").style.display === "none") {
        document.body.classList.remove("modal-open");
    }
}


/* =========================
   PRINT RECEIPT
========================= */
function print_receipt() {

    const receipt = document.getElementById("receipt-data");

    if (!receipt || !receipt.innerHTML.trim()) return;

    const iframeId = "receipt-print-frame";
    let iframe = document.getElementById(iframeId);

    if (!iframe) {
        iframe = document.createElement("iframe");
        iframe.id = iframeId;
        iframe.name = iframeId;
        iframe.style.display = "none";
        document.body.appendChild(iframe);
    }

    const form = document.createElement("form");

    form.method = "POST";
    form.action = "actions/print_receipt.php";
    form.target = iframeId;

    const input = document.createElement("input");

    input.type = "hidden";
    input.name = "receipt_html";
    input.value = receipt.innerHTML;

    form.appendChild(input);

    document.body.appendChild(form);

    form.submit();

    form.remove();
}


/* =========================
   RESET SYSTEM
========================= */
function resetAfterTransaction() {

    cart = [];
    discountAmount = 0;
    remarksText = "";

    [
        "discount-input",
        "remarks-input",
        "amount-input",
        "customer-name",
        "gcash-ref"
    ].forEach(id => {

        const el = document.getElementById(id);

        if (el) {
            el.value = "";
        }
    });

    const gcashError = document.getElementById("gcash-error");

    if (gcashError) {

        gcashError.innerText = "";
        gcashError.style.color = "";
    }

    const gcashForm = document.getElementById("gcash-form");

    if (gcashForm) {
        gcashForm.style.display = "none";
    }

    paymentMode = "cash";

    const cashRadio = document.querySelector(
        "input[name='payment-mode'][value='cash']"
    );

    if (cashRadio) {
        cashRadio.checked = true;
    }

    const btn = document.getElementById("confirm-ref-btn");

    if (btn) {

        btn.classList.remove("confirmed");

        btn.innerText = "Confirm Reference";

        btn.disabled = true;
    }

    gcashConfirmed = false;

    renderProducts();

    updateUI();

    closeCheckoutModal();
}
