const searchTimers = new WeakMap();
const searchControllers = new WeakMap();
let branchesCache = [];

document.addEventListener("DOMContentLoaded", async () => {
    document.getElementById("sales-date").valueAsDate = new Date();

    await loadSalesId();
    await loadBranches();

    addRow();
    const selectAll = document.getElementById('select-all-items');
    if (selectAll) {
        selectAll.addEventListener('change', () => {
            document.querySelectorAll('.row-select').forEach(cb => cb.checked = selectAll.checked);
        });
    }
});

function formatDateYYYYMMDD(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");

    return `${y}${m}${d}`;
}

async function loadSalesId() {
    const salesInput = document.getElementById("sales-id");

    try {
        const res = await fetch("../actions/fetch_next_sale_id.php");
        const result = await res.json();

        if (!res.ok || !result.success) {
            throw new Error(result.error || "Failed");
        }

        const today = formatDateYYYYMMDD();

        salesInput.value =
            `CEK-${today}-${String(result.sales_id).padStart(4, "0")}`;

    } catch (e) {
        console.error(e);

        const today = formatDateYYYYMMDD();

        salesInput.value =
            `CEK-${today}-0001`;
    }
}

async function loadBranches(selectedBranchId = "") {
    const select = document.getElementById("branch-name");
    try {
        const res = await fetch("../actions/fetch_branches.php");
        const result = await res.json();
        if (!res.ok || !result.success) throw new Error(result.error || 'Failed to fetch branches');
        const branches = Array.isArray(result.branches) ? result.branches : [];
        branchesCache = branches;
        select.innerHTML = branches.map(b => `<option value="${escapeAttr(b.branch_id)}">${escapeHTML(b.location)}</option>`).join('');
        if (selectedBranchId) select.value = String(selectedBranchId);
        renderBranchList();
    } catch (e) {
        console.error(e);
        branchesCache = [];
        select.innerHTML = '<option value="Jaro">Jaro</option><option value="Main">Main</option><option value="Molo">Molo</option>';
    }
}

function escapeHTML(value) {
    const div = document.createElement('div');
    div.textContent = value ?? '';
    return div.innerHTML;
}

function escapeAttr(value) {
    return String(value ?? '').replace(/"/g, '&quot;');
}

function addRow() {
    const tbody = document.getElementById("sales-tbody");
    const row = document.createElement("tr");
    row.innerHTML = `
        <td class="row-select-cell"><input type="checkbox" class="row-select"></td>
        <td><input type="text" class="cell-input pid" readonly placeholder="-"></td>
        <td>
            <input type="text" placeholder="Search product..." class="cell-input p-search">
            <div class="search-results"></div>
        </td>
        <td><input type="number" placeholder="0.00" min="0" step="0.01" oninput="calculateRow(this)" class="cell-input qty" placeholder="0"></td>
        <td><input
            type="number"
            placeholder="0.00"
            min="0"
            step="0.01"
            oninput="calculateRow(this)"
            class="cell-input price">
        </td>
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
            item.innerText = `CEK - ${String(p.product_id).padStart(4, '0')} | ${p.product_name}`;
            item.onclick = () => {
                const row = input.closest('tr');

                row.querySelector('.pid').value =
                    `CEK-${String(p.product_id).padStart(4, '0')}`;

                row.querySelector('.p-search').value = p.product_name;

                row.querySelector('.price').value = p.price;

                // SAVE UNIT TYPE TO ROW
                row.dataset.unitType = (p.unit_type || "piece").toLowerCase();

                // CHANGE QTY PLACEHOLDER
                const qtyInput = row.querySelector('.qty');

                if (row.dataset.unitType === "kg") {
                    qtyInput.placeholder = "Qty (g)";
                } else {
                    qtyInput.placeholder = "Qty (pcs)";
                }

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

    const qty =
        parseFloat(row.querySelector('.qty').value) || 0;

    const price =
        parseFloat(row.querySelector('.price').value) || 0;

    const unitType =
        (row.dataset.unitType || "piece").toLowerCase();

    let total = 0;

    // KG = quantity entered in grams
    if (unitType === "kg") {
        total = (qty / 1000) * price;
    }

    // PCS = quantity × price
    else {
        total = qty * price;
    }

    row.querySelector('.row-total').innerHTML =
        `<span>₱</span> ${total.toFixed(2)}`;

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

function deleteSelectedRows() {
    const tbody = document.getElementById("sales-tbody");
    const selectedRows = [...tbody.querySelectorAll('tr')].filter(row => row.querySelector('.row-select')?.checked);
    if (!selectedRows.length) {
        alert('Please select at least one item to delete.');
        return;
    }
    selectedRows.forEach(row => row.remove());
    updateGrandTotal();
}

function getGrandTotalValue() {
    const raw = document.getElementById("grand-total").innerText || "";
    return parseFloat(raw.replace(/[^0-9.]/g, "")) || 0;
}

function openBranchModal() {
    renderBranchList();
    document.getElementById('branch-modal').classList.add('show');
}

function closeBranchModal() {
    document.getElementById('branch-modal').classList.remove('show');
    resetBranchForm();
}

function renderBranchList() {
    const list = document.getElementById('branch-list');
    if (!list) return;

    if (!branchesCache.length) {
        list.innerHTML = '<div class="branch-empty">No branches found.</div>';
        return;
    }

    list.innerHTML = branchesCache.map(branch => `
        <div class="branch-row">
            <div class="branch-row-info">
                <strong>${escapeHTML(branch.location)}</strong>
                <span>${escapeHTML(branch.branch_name)}</span>
            </div>
            <div class="branch-row-actions">
                <button type="button" class="branch-action-btn" onclick="editBranch(${Number(branch.branch_id)})">Edit</button>
                <button type="button" class="branch-action-btn danger" onclick="deleteBranch(${Number(branch.branch_id)})">Remove</button>
            </div>
        </div>
    `).join('');
}

function editBranch(branchId) {
    const branch = branchesCache.find(b => Number(b.branch_id) === Number(branchId));
    if (!branch) return;
    document.getElementById('editing-branch-id').value = branch.branch_id;
    document.getElementById('new-branch-name').value = branch.branch_name;
    document.getElementById('new-branch-location').value = branch.location;
    document.getElementById('branch-form-title').innerText = 'Edit Branch';
}

function resetBranchForm() {
    document.getElementById('editing-branch-id').value = '';
    document.getElementById('new-branch-name').value = '';
    document.getElementById('new-branch-location').value = '';
    document.getElementById('branch-form-title').innerText = 'Add Branch';
}

async function saveBranch() {
    const branch_id = document.getElementById('editing-branch-id').value;
    const branch_name = document.getElementById('new-branch-name').value.trim();
    const location = document.getElementById('new-branch-location').value.trim();
    if (!branch_name || !location) {
        alert('Please fill in both branch name and location.');
        return;
    }
    try {
        const url = branch_id ? '../actions/update_branch.php' : '../actions/add_branch.php';
        const payload = branch_id ? { branch_id, branch_name, location } : { branch_name, location };
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (!res.ok || !result.success) throw new Error(result.error || 'Failed to save branch');
        await loadBranches(branch_id || result.branch_id || '');
        resetBranchForm();
    } catch (e) {
        alert(e.message || 'Failed to save branch');
    }
}

async function deleteBranch(branchId) {
    const branch = branchesCache.find(b => Number(b.branch_id) === Number(branchId));
    if (!branch) return;

    if (!confirm(`Remove ${branch.location}? Branches with existing sales records cannot be deleted.`)) {
        return;
    }

    try {
        const res = await fetch('../actions/delete_branch.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ branch_id: branchId })
        });
        const result = await res.json();
        if (!res.ok || !result.success) throw new Error(result.error || 'Failed to remove branch');
        await loadBranches();
        resetBranchForm();
    } catch (e) {
        alert(e.message || 'Failed to remove branch');
    }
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
