document.addEventListener("DOMContentLoaded", async () => {
    initSidebar();
    await loadProducts();
    setupEventListeners();
    renderProducts();
    updateUI();
});

function setupEventListeners() {
    let searchTimer;

    document.getElementById("product-search").addEventListener("input", (e) => {
        currentSearch = e.target.value.toLowerCase();

        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
            searchProducts(currentSearch);
        }, 250);
    });

    document.getElementById("type-filter").addEventListener("change", (e) => {
        currentType = e.target.value;
        renderProducts();
    });

    document.querySelectorAll("#category-filters .filter-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll("#category-filters .filter-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            currentCategory = btn.dataset.category;
            renderProducts();
        });
    });

    document.getElementById("amount-input").addEventListener("input", () => {
        updatePaymentUI();
    });

    function syncPaymentModeUI() {
        const gcashForm = document.getElementById("gcash-form");
        const gcashRef = document.getElementById("gcash-ref");
        const gcashError = document.getElementById("gcash-error");
        const confirmRefBtn = document.getElementById("confirm-ref-btn");
        const amountInput = document.getElementById("amount-input");

        // Reset reference-confirmation state whenever payment mode changes
        if (gcashRef) {
            gcashRef.value = "";
            gcashRef.readOnly = false;
        }
        if (gcashError) {
            gcashError.innerText = "";
            gcashError.style.color = "";
        }
        if (confirmRefBtn) {
            confirmRefBtn.classList.remove("confirmed");
            confirmRefBtn.innerText = "Confirm Reference";
            confirmRefBtn.disabled = true;
        }
        gcashConfirmed = false;

        const isDigital = (paymentMode === "gcash" || paymentMode === "grab");
        if (gcashForm) gcashForm.style.display = isDigital ? "block" : "none";

        // Use the same amount entry behavior for all modes; digital modes still require
        // confirming the reference before completing the transaction.
        if (amountInput) {
            amountInput.disabled = false;
        }

        updatePaymentUI();
    }

    document.querySelectorAll("input[name='payment-mode']").forEach(radio => {
        radio.addEventListener("change", (e) => {
            paymentMode = e.target.value;
            syncPaymentModeUI();
        });
    });

    document.getElementById("gcash-ref").addEventListener("input", () => {
        const confirmRefBtn = document.getElementById("confirm-ref-btn");
        gcashConfirmed = false;
        confirmRefBtn.classList.remove("confirmed");
        confirmRefBtn.innerText = "Confirm Reference";
        validateGCashReference();
        updatePaymentUI();
    });
    document.getElementById("confirm-ref-btn").addEventListener("click", confirmGCashReference);
    document.getElementById("proceed-checkout-btn").addEventListener("click", openCheckoutModal);
    document.getElementById("cancel-checkout-btn").addEventListener("click", closeCheckoutModal);
    document.getElementById("complete-checkout-btn").addEventListener("click", completeTransaction);
    document.getElementById("void-order").addEventListener("click", clearCurrentOrder);

    document.getElementById("discount-input").addEventListener("input", () => {
        updatePaymentUI();
    });

    document.getElementById("remarks-input").addEventListener("input", (e) => {
        remarksText = e.target.value.trim();
    });

    // Ensure initial state is consistent (cash default)
    syncPaymentModeUI();
}
