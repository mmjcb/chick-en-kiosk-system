/* =========================
   COMPLETE TRANSACTION
========================= */
async function completeTransaction() {

    const state = getPaymentState();

    // Reference number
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

    // Require confirmation for digital payments
    if (
        (paymentMode === "gcash" || paymentMode === "grab") &&
        !gcashConfirmed
    ) {
        return alert("Please confirm reference number first");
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

        // Auto print immediately
        print_receipt();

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


/* =========================
   RECEIPT RENDER
========================= */
function renderReceipt(data, manualRef = "") {

    const receipt = document.getElementById("receipt-data");

    let html = `
        <div class="receipt">

            <div class="receipt-header">
                <h3>CHICK-EN KIOSK</h3>
                <p>Lopez Jaena St., San Isidro, Jaro, Iloilo City</p>
                <p>Tel. No.: (0948) 161-6894)</p>

                <p>Order ID: ${data.receipt_id}</p>

                <p>
                    Customer:
                    ${
                        data.customer_name &&
                        data.customer_name.trim()
                        ? data.customer_name
                        : "Guest"
                    }
                </p>

                <p>${new Date().toLocaleString()}</p>
            </div>

            <div class="receipt-divider"></div>
    `;

    // Receipt Items
    data.items.forEach(i => {

        const qty =
            i.type === "wholesale"
                ? (parseFloat(i.weight) / 1000)
                : i.qty;

        const lineTotal = parseFloat(i.price) * qty;

        html += `
            <div class="receipt-row">
                <span>
                    ${i.name}
                    ${
            i.type === "wholesale"
                ? "(" + i.weight + "g)"
                : "x" + i.qty
        }
                </span>

                <span>
                    ₱${lineTotal.toFixed(2)}
                </span>
            </div>
        `;
    });

    html += `
        <div class="receipt-divider"></div>

        <div class="receipt-row">
            <span>SUBTOTAL</span>
            <span>₱${parseFloat(data.subtotal || 0).toFixed(2)}</span>
        </div>
    `;

    // Optional Discount
    if (parseFloat(data.discount || 0) > 0) {

        html += `
            <div class="receipt-row">
                <span>DISCOUNT</span>

                <span>
                    -₱${parseFloat(data.discount || 0).toFixed(2)}
                </span>
            </div>
        `;
    }

    html += `
        <div class="receipt-row" style="font-weight:bold">
            <span>TOTAL DUE</span>

            <span>
                ₱${parseFloat(data.total || 0).toFixed(2)}
            </span>
        </div>

        <div class="receipt-row">
            <span>PAYMENT METHOD</span>

            <span>${paymentMode.toUpperCase()}</span>
        </div>
    `;

    // Reference Number for Digital Payments
    if (paymentMode === "gcash" || paymentMode === "grab") {

        const refToShow = data.gcash_ref || manualRef;

        html += `
            <div class="receipt-row">
                <span>REF NUMBER</span>

                <span style="font-family: monospace;">
                    ${refToShow}
                </span>
            </div>
        `;
    }

    // Amount Received
    html += `
        <div class="receipt-row">
            <span>AMOUNT RECEIVED</span>

            <span>
                ₱${parseFloat(data.amount_received || 0).toFixed(2)}
            </span>
        </div>

        <div class="receipt-row">
            <span>CHANGE</span>

            <span>
                ₱${parseFloat(data.change || 0).toFixed(2)}
            </span>
        </div>
    `;

    // Optional Remarks
    if (remarksText && remarksText.trim() !== "") {

        html += `
            <div class="receipt-row" style="margin-top: 5px;">
                <span>REMARKS: ${remarksText}</span>
            </div>
        `;
    }

    html += `
        <div class="receipt-divider"></div>

        <p style="text-align:center">
            THANK YOU AND COME AGAIN!
        </p>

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

    document.body.classList.remove("modal-open");
}


/* =========================
   PRINT RECEIPT
========================= */
function print_receipt() {

    const receipt = document.getElementById("receipt-data");

    if (!receipt || !receipt.innerHTML.trim()) return;

    const form = document.createElement("form");

    form.method = "POST";
    form.action = "actions/print_receipt.php";
    form.target = "_blank";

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