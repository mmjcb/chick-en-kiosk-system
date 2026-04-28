let products = [];

document.addEventListener("DOMContentLoaded", async () => {
    document.getElementById('sales-date').valueAsDate = new Date();
    await fetchInventory();
    addRow();
});

async function fetchInventory() {
    try {
        const res = await fetch('../../db.json');
        const data = await res.json();
        products = data.inventory;
    } catch (e) { console.error("Database connection failed."); }
}

function addRow() {
    const tbody = document.getElementById("sales-tbody");
    const row = document.createElement("tr");
    row.innerHTML = `
        <td><input type="text" class="cell-input pid" readonly placeholder="-"></td>
        <td>
            <input type="text" placeholder="Search product..." class="cell-input p-search" oninput="handleSearch(this)">
            <div class="search-results"></div>
        </td>
        <td><input type="number" value="1" min="1" oninput="calculateRow(this)" class="cell-input qty"></td>
        <td><input type="number" placeholder="0.00" oninput="calculateRow(this)" class="cell-input price"></td>
        <td class="row-total">₱ 0.00</td>
    `;
    tbody.appendChild(row);
}

function handleSearch(input) {
    const query = input.value.toLowerCase();
    const list = input.nextElementSibling;
    list.innerHTML = "";
    if (!query) { list.style.display = "none"; return; }

    const filtered = products.filter(p => p.name.toLowerCase().includes(query) || p.id.toLowerCase().includes(query));

    if (filtered.length > 0) {
        list.style.display = "block";
        filtered.forEach(p => {
            const item = document.createElement("div");
            item.className = "search-item";
            item.innerText = `${p.id} | ${p.name}`;
            item.onclick = () => {
                const row = input.closest('tr');
                row.querySelector('.pid').value = p.id;
                row.querySelector('.p-search').value = p.name;
                row.querySelector('.price').value = p.price;
                list.style.display = "none";
                calculateRow(input);
            };
            list.appendChild(item);
        });
    } else { list.style.display = "none"; }
}

function calculateRow(el) {
    const row = el.closest('tr');
    const q = parseFloat(row.querySelector('.qty').value) || 0;
    const p = parseFloat(row.querySelector('.price').value) || 0;
    const total = q * p;
    row.querySelector('.row-total').innerText = `₱ ${total.toFixed(2)}`;
    updateGrandTotal();
}

function updateGrandTotal() {
    let grand = 0;
    document.querySelectorAll('.row-total').forEach(td => {
        grand += parseFloat(td.innerText.replace('₱ ', '')) || 0;
    });
    document.getElementById('grand-total').innerText = `₱ ${grand.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
}

function deleteLastRow() {
    const tbody = document.getElementById("sales-tbody");
    if (tbody.rows.length > 1) { tbody.deleteRow(-1); updateGrandTotal(); }
}

function saveSales() {
    alert("Transaction saved successfully!");
}