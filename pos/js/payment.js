/* =========================
   SINGLE PAYMENT STATE
========================= */
function getPaymentState() {
    const subtotal = getCartTotal(); // Ensure this function handles (Price * Weight / 1000)
    const discount = Math.min(discountAmount || 0, subtotal);
    const total = subtotal - discount;

    // Use the same amount-received logic for all payment modes.
    // For GCash/Grab we still require reference confirmation elsewhere, but
    // change/validation should behave like cash (based on entered amount).
    const amount = parseFloat(document.getElementById("amount-input")?.value) || 0;

    const change = amount - total;

    return { subtotal, discount, total, amount, change };
}

/* =========================
   MASTER UI UPDATE
========================= */
function updatePaymentUI() {
    const state = getPaymentState();

    const changeEl = document.getElementById("change-amount-display");
    if (changeEl) {
        changeEl.innerText = `₱${Math.max(0, state.change).toFixed(2)}`;
    }

    const totalEl = document.getElementById("grand-total-checkout");
    if (totalEl) {
        totalEl.innerText = `₱${state.total.toFixed(2)}`;
    }

    validatePayment(state);
    return state;
}

/* =========================
   GCASH REF VALIDATION
========================= */
function validateGCashReference() {
    const ref = document.getElementById("gcash-ref");
    const error = document.getElementById("gcash-error");
    const btn = document.getElementById("confirm-ref-btn");

    if (!ref) return false;
    const value = ref.value.trim();
    const mode = (typeof paymentMode === "string" ? paymentMode : "gcash");

    if (!value) {
        error.innerText = "";
        btn.disabled = true;
        return false;
    }

    const isGrab = mode === "grab";
    const re = isGrab ? /^[A-Za-z0-9]+$/ : /^\d+$/;
    const maxLen = isGrab ? 30 : 13;

    if (!re.test(value)) {
        error.innerText = isGrab ? "Letters and digits only" : "Digits only";
        btn.disabled = true;
        return false;
    }

    if (value.length > maxLen) {
        error.innerText = `Max ${maxLen} characters`;
        btn.disabled = true;
        return false;
    }

    error.innerText = "";
    btn.disabled = false;
    return true;
}

/* =========================
   CONFIRM GCASH REF
========================= */
async function confirmGCashReference() {
    const btn = document.getElementById("confirm-ref-btn");
    const ref = document.getElementById("gcash-ref");
    const error = document.getElementById("gcash-error");

    if (!validateGCashReference()) {
        gcashConfirmed = false;
        return;
    }

    btn.disabled = true;
    btn.innerText = "Checking...";

    try {
        const res = await fetch("actions/validate_ref.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                payment_mode: paymentMode,
                reference_number: ref.value.trim()
            })
        });

        const result = await res.json();
        if (!result.success) throw new Error(result.error);

        gcashConfirmed = true;
        error.innerText = "Confirmed";
        error.style.color = "#16a34a";
        ref.readOnly = true; // Lock after confirmation

    } catch (e) {
        gcashConfirmed = false;
        error.innerText = e.message;
        error.style.color = "#b60320";
    } finally {
        btn.disabled = false;
        btn.innerText = "Confirm Reference";
        updatePaymentUI();
    }
}

/* =========================
   PAYMENT VALIDATION
========================= */
function validatePayment(state) {
    const btn = document.getElementById("complete-checkout-btn");
    if (!btn) return;

    const s = state || getPaymentState();
    const hasItems = cart.length > 0;
    const hasEnough = s.amount >= (s.total - 0.01);

    let valid;
    if (paymentMode === "gcash" || paymentMode === "grab") {
        valid = hasItems && hasEnough && gcashConfirmed;
    } else {
        valid = hasItems && hasEnough;
    }

    btn.disabled = !valid;
}

// Bindings
document.getElementById("discount-input")?.addEventListener("input", (e) => {
    discountAmount = parseFloat(e.target.value) || 0;
    updatePaymentUI();
});

document.getElementById("amount-input")?.addEventListener("input", updatePaymentUI);
