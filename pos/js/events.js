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
        updateChangeDisplay();
        validatePayment();
    });

    document.querySelectorAll("input[name='payment-mode']").forEach(radio => {
        radio.addEventListener("change", (e) => {
            paymentMode = e.target.value;
            const gcashForm = document.getElementById("gcash-form");
            const gcashRef = document.getElementById("gcash-ref");
            const gcashError = document.getElementById("gcash-error");
            const confirmRefBtn = document.getElementById("confirm-ref-btn");

            if (paymentMode === "gcash" || paymentMode === "grab") {
                gcashForm.style.display = "block";
                gcashRef.value = "";
                gcashError.innerText = "";
                gcashError.style.color = "";
                confirmRefBtn.classList.remove("confirmed");
                confirmRefBtn.innerText = "Confirm Reference";
                confirmRefBtn.disabled = true;
                gcashConfirmed = false;
            } else {
                gcashForm.style.display = "none";
                gcashRef.value = "";
                gcashError.innerText = "";
                gcashError.style.color = "";
                confirmRefBtn.classList.remove("confirmed");
                confirmRefBtn.innerText = "Confirm Reference";
                confirmRefBtn.disabled = true;
                gcashConfirmed = false;
            }
            validatePayment();
        });
    });

    document.getElementById("gcash-ref").addEventListener("input", () => {
        const confirmRefBtn = document.getElementById("confirm-ref-btn");
        gcashConfirmed = false;
        confirmRefBtn.classList.remove("confirmed");
        confirmRefBtn.innerText = "Confirm Reference";
        validateGCashReference();
        validatePayment();
    });
    document.getElementById("confirm-ref-btn").addEventListener("click", confirmGCashReference);
    document.getElementById("proceed-checkout-btn").addEventListener("click", openCheckoutModal);
    document.getElementById("cancel-checkout-btn").addEventListener("click", closeCheckoutModal);
    document.getElementById("complete-checkout-btn").addEventListener("click", completeTransaction);
    document.getElementById("void-order").addEventListener("click", clearCurrentOrder);

    document.getElementById("discount-input").addEventListener("input", () => {
        updateChangeDisplay();
        validatePayment();
    });

    document.getElementById("remarks-input").addEventListener("input", (e) => {
        remarksText = e.target.value.trim();
    });
}
