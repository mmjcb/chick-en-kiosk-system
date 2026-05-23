async function loadProducts() {
    try {
        const res = await fetch("actions/fetch_products.php");
        if (!res.ok) throw new Error("Fetch failed");

        const data = await res.json();

        products = data.map(p => ({
            id: parseInt(p.product_id),
            name: p.product_name,
            price: parseFloat(p.price),
            stock: parseFloat(p.stock_quantity),
            category: p.category_name || "Uncategorized",
            type: (p.unit_type || "").toLowerCase() === "kg" ? "wholesale" : "processed",
            image: p.product_image || "",
        }));

        renderProducts();
        console.log("Database synced to POS");

    } catch (err) {
        console.error("Database Error:", err);
        const stored = localStorage.getItem("inventory");
        if (stored) products = JSON.parse(stored);
    }
}

async function searchProducts(query) {
    try {
        const res = await fetch(`actions/search_products.php?q=${encodeURIComponent(query)}`);
        const result = await res.json();

        if (!res.ok || !result.success) {
            throw new Error(result.error || "Search failed");
        }

        products = result.products.map(p => ({
            id: parseInt(p.product_id),
            name: p.product_name,
            price: parseFloat(p.price),
            stock: parseFloat(p.stock_quantity),
            category: p.category_name || "Uncategorized",
            type: (p.unit_type || "").toLowerCase() === "kg" ? "wholesale" : "processed",
            image: p.product_image || "",
        }));

        renderProducts();
    } catch (err) {
        console.error("Search Error:", err);
    }
}

function renderProducts() {
    const grid = document.getElementById("product-grid");
    const sortValue = document.getElementById("sort-filter").value;

    let filtered = products.filter(p => {
        const category = (p.category || "").toLowerCase().trim();
        const type = (p.type || "processed").toLowerCase().trim();
        const search = (p.name || "").toLowerCase();

        return (
            (currentCategory === "all" || category.includes(currentCategory.toLowerCase())) &&
            (currentType === "all" || type === currentType.toLowerCase()) &&
            search.includes(currentSearch || "")
        );
    });

    filtered.sort((a, b) => {
        switch (sortValue) {
            case "name-asc": return a.name.localeCompare(b.name);
            case "name-desc": return b.name.localeCompare(a.name);
            case "price-low": return a.price - b.price;
            case "price-high": return b.price - a.price;
            case "stock-low": return a.stock - b.stock;
            case "id-asc": return a.id - b.id;
            default: return 0;
        }
    });

    grid.innerHTML = filtered.map(p => {
        const disabled = p.stock <= 0;
        const stockLabel = p.type === "wholesale"
            ? `${p.stock.toFixed(3).replace(/\.?0+$/, "")}kg`
            : Math.floor(p.stock);
        const rawImg = String(p.image || "").trim();
        const imgSrc = rawImg
            ? (/^https?:\/\//i.test(rawImg) || rawImg.startsWith("/"))
                ? rawImg
                : `../${rawImg.replace(/^\.?\//, "")}`
            : "";

        return `
        <div class="product-card ${disabled ? "disabled" : ""}" data-id="${p.id}">
            <div class="product-img">
                ${imgSrc ? `<img src="${imgSrc}" alt="${p.name}">` : `<i class='bx bx-package'></i>`}
            </div>

            <div class="product-info">
                <span class="product-name">${p.name}</span>
                <span class="product-price">₱${p.price.toFixed(2)}</span>
                <span class="product-category">${p.category}</span>
                <span class="product-stock ${p.stock < 10 ? "low-stock" : ""}">
                    ${p.stock <= 0 ? "Out of Stock" : `Stock: ${stockLabel}`}
                </span>
            </div>
        </div>
        `;
    }).join("");

    grid.onclick = (e) => {
        const card = e.target.closest(".product-card");
        if (!card || card.classList.contains("disabled")) return;

        addToCart(parseInt(card.dataset.id));
    };
}
