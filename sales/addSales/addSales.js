const searchTimers = new WeakMap();
const searchControllers = new WeakMap();

document.addEventListener("DOMContentLoaded", async () => {
    document.getElementById('sales-date').valueAsDate = new Date();
    addRow();
});

function addRow() {
    const tbody = document.getElementById("sales-tbody");
    const row = document.createElement("tr");
    row.innerHTML = `
        <td><input type="text" class="cell-input pid" readonly placeholder="-"></td>
        <td>
            <input type="text" placeholder="Search product..." class="cell-input p-search">
            <div class="search-results"></div>
        </td>
        <td><input type="number" placeholder="0.00" min="0" step="0.01" oninput="calculateRow(this)" class="cell-input qty" placeholder="0"></td>
        <td><input type="number" placeholder="0.00" oninput="calculateRow(this)" class="cell-input price"></td>
        <td class="row-total">₱ 0.00</td>
    `;
    tbody.appendChild(row);

    const searchInput = row.querySelector(".p-search");
    const list = row.querySelector(".search-results");

    searchInput.addEventListener("input", () => handleSearch(searchInput));
    searchInput.addEventListener("focus", () => {
        if (!searchInput.value.trim()) {
            runSearch(searchInput, "", list, true);
        }
    });

    searchInput.focus();
}

function handleSearch(input) {
    const query = input.value.trim();
    const list = input.nextElementSibling;

    if (!query) {
        list.innerHTML = "";
        list.style.display = "none";
        return;
    }

    const existingTimer = searchTimers.get(input);
    if (existingTimer) {
        clearTimeout(existingTimer);
    }

    searchTimers.set(input, setTimeout(() => {
        runSearch(input, query, list, false);
    }, 250));
}

async function runSearch(input, query, list, allowEmpty) {
    const existingController = searchControllers.get(input);
    if (existingController) {
        existingController.abort();
    }

    const controller = new AbortController();
    searchControllers.set(input, controller);

    if (!allowEmpty && !query.trim()) {
        list.innerHTML = "";
        list.style.display = "none";
        return;
    }

    list.innerHTML = "<div class=\"search-item\">Searching...</div>";
    list.style.display = "block";

    try {
        const res = await fetch(`../actions/search_products.php?q=${encodeURIComponent(query)}`, {
            signal: controller.signal
        });
        const result = await res.json();

        if (!res.ok || !result.success) {
            throw new Error(result.error || "Search failed");
        }

        const products = Array.isArray(result.products) ? result.products : [];

        list.innerHTML = "";
        if (!products.length) {
            list.innerHTML = "<div class=\"search-item\">No products found</div>";
            return;
        }

        products.forEach(p => {
            const item = document.createElement("div");
            item.className = "search-item";
            item.innerText = `${p.product_id} | ${p.product_name}`;
            item.onclick = () => {
                const row = input.closest('tr');
                row.querySelector('.pid').value = p.product_id;
                row.querySelector('.p-search').value = p.product_name;
                row.querySelector('.price').value = p.price;
                list.style.display = "none";
                calculateRow(input);
            };
            list.appendChild(item);
        });
    } catch (e) {
        if (e.name === "AbortError") return;
        list.innerHTML = "<div class=\"search-item\">Search failed</div>";
    }
}

function calculateRow(el) {
    const row = el.closest('tr');
    const grams = parseFloat(row.querySelector('.qty').value) || 0;
    const pricePerKg = parseFloat(row.querySelector('.price').value) || 0;
    const total = (grams / 1000) * pricePerKg;
    
    // Ensure there is a non-breaking space or a clear gap
    row.querySelector('.row-total').innerHTML = `<span>₱</span> ${total.toFixed(2)}`;
    updateGrandTotal();
}

function updateGrandTotal() {
    let grand = 0;
    document.querySelectorAll('.row-total').forEach(td => {
        // Use regex to remove everything except numbers and dots
        const cleanValue = td.innerText.replace(/[^0-9.]/g, '');
        grand += parseFloat(cleanValue) || 0;
    });
    
    // Update the grand total display
    document.getElementById('grand-total').innerText = `₱ ${grand.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function deleteLastRow() {
    const tbody = document.getElementById("sales-tbody");
    if (tbody.rows.length > 1) { tbody.deleteRow(-1); updateGrandTotal(); }
}

function getGrandTotalValue() {
    const raw = document.getElementById("grand-total").innerText || "";
    return parseFloat(raw.replace(/[^0-9.]/g, "")) || 0;
}

async function saveSales() {
    const amount = getGrandTotalValue();
    const branch = document.getElementById("branch-name").value;

    if (amount <= 0) {
        alert("Please add at least one item.");
        return;
    }

    try {
        const res = await fetch("../actions/add_sale.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                customer_name: "",
                branch,
                amount,
                source_type: ""
            })
        });

        const result = await res.json();

        if (!res.ok || !result.success) {
            throw new Error(result.error || "Failed to save sale");
        }

        // Notify other open pages (sales report) that a sale was added
        try {
            if (typeof BroadcastChannel !== 'undefined') {
                const bc = new BroadcastChannel('sales-updates');
                bc.postMessage({ type: 'sale-added', id: result?.sale?.sales_id ?? null });
            }
        } catch (e) {
            console.warn('BroadcastChannel not available', e);
        }

        window.location.href = "../sales.html";
    } catch (e) {
        alert(e.message || "Failed to save sale.");
    }
}