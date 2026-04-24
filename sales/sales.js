/**
 * Chick-en Kiosk | Sales Management Logic
 * Includes Fake Transaction History for Demo
 */

// 1. Sidebar Template
const sidebarHTML = `
<aside class="sidebar">
    <div class="logo-section">
        <img src="../assets/logo.png" alt="Logo" class="brand-logo">
        <div class="brand-names">
            <span class="name-top">Chick en</span>
            <span class="name-bottom">Kiosk</span>
        </div>
    </div>

    <nav class="nav-menu">
        <ul>
            <li class="nav-item" data-page="../index.html">
                <i class='bx bxs-grid-alt'></i> <span>Dashboard</span>
            </li>
            <li class="nav-item" data-page="../pos/pos.html">
                <i class='bx bxs-cart-add'></i> <span>POS</span>
            </li>
            <li class="nav-item" data-page="../inventory/inventory.html">
                <i class='bx bxs-package'></i> <span>Inventory</span>
            </li>
            <li class="nav-item active" data-page="../sales/sales.html">
                <i class='bx bxs-bar-chart-alt-2'></i> <span>Sales</span>
            </li>
        </ul>
    </nav>

    <div class="sidebar-footer">
        <div class="user-profile">
            <img src="https://ui-avatars.com/api/?name=Admin&background=fdda50&color=4b3b10" alt="User">
            <div class="user-info">
                <span class="user-name">Manager</span>
                <span class="user-role">Administrator</span>
            </div>
        </div>
    </div>
</aside>
`;

// 2. Global State & Fake Data Records
let sales = [];
let inventory = [];
let reportType = 'all';
let reportMonth = new Date().toISOString().slice(0, 7);
let reportYear = new Date().getFullYear();

// Large set of fake transaction records
const mockSales = [
    { id: "ORD-1001", date: "2026-04-24 10:15", items: [{name: "Fried Chicken Drumstick", qty: 2}, {name: "Rice", qty: 2}], total: 185.00, paymentMethod: "cash", status: "Completed" },
    { id: "ORD-1002", date: "2026-04-24 11:30", items: [{name: "Chicken Inasal", qty: 1}, {name: "Iced Tea", qty: 1}], total: 145.00, paymentMethod: "gcash", platform: "G-Cash", status: "Completed" },
    { id: "ORD-1003", date: "2026-04-24 12:45", items: [{name: "Whole Chicken", qty: 1}, {name: "Coke 1.5L", qty: 1}], total: 550.00, paymentMethod: "cash", status: "Completed" },
    { id: "ORD-1004", date: "2026-04-23 18:20", items: [{name: "Crispy Isaw", qty: 10}, {name: "Rice", qty: 3}], total: 325.00, paymentMethod: "gcash", platform: "G-Cash", status: "Completed" },
    { id: "ORD-1005", date: "2026-04-23 14:10", items: [{name: "Chicken Wings (6pcs)", qty: 2}], total: 598.00, paymentMethod: "cash", status: "Completed" },
    { id: "ORD-1006", date: "2026-04-22 09:15", items: [{name: "Breakfast Chicken", qty: 1}, {name: "Coffee", qty: 1}], total: 120.00, paymentMethod: "cash", status: "Completed" },
    { id: "ORD-1007", date: "2026-04-22 13:00", items: [{name: "Pares Chicken", qty: 2}], total: 240.00, paymentMethod: "gcash", platform: "G-Cash", status: "Completed" },
    { id: "ORD-1008", date: "2026-04-21 19:45", items: [{name: "Bucket Meal A", qty: 1}], total: 899.00, paymentMethod: "cash", status: "Completed" },
    { id: "ORD-1009", date: "2026-04-20 12:05", items: [{name: "Chicken Burger", qty: 3}, {name: "Fries", qty: 3}], total: 450.00, paymentMethod: "cash", status: "Completed" },
    { id: "ORD-1010", date: "2026-04-19 15:30", items: [{name: "Halo-Halo", qty: 4}], total: 320.00, paymentMethod: "gcash", platform: "G-Cash", status: "Completed" },
    { id: "ORD-1011", date: "2026-03-15 11:00", items: [{name: "Chicken Skin Bag", qty: 2}], total: 150.00, paymentMethod: "cash", status: "Completed" },
    { id: "ORD-1012", date: "2026-03-10 17:20", items: [{name: "Whole Chicken", qty: 2}], total: 900.00, paymentMethod: "cash", status: "Completed" }
];

// 3. Initialization
document.addEventListener('DOMContentLoaded', async () => {
    // Inject Sidebar
    const container = document.getElementById('sidebar-container');
    if (container) {
        container.innerHTML = sidebarHTML;
        setupNavigation();
    }

    await loadData();
    setupReportControls();
    renderAll();
});

// 4. Data Loading Logic
async function loadData() {
    try {
        // Load sales: Priority LocalStorage -> then Fetch -> then Mock Data
        const storedSales = localStorage.getItem('sales');
        if (storedSales) {
            sales = JSON.parse(storedSales);
        } else {
            try {
                const res = await fetch('../db.json');
                const data = await res.json();
                // Combine real storage with mock if mock isn't in DB
                sales = data.recent_sales && data.recent_sales.length > 0 ? data.recent_sales : mockSales;
            } catch (e) {
                sales = mockSales; 
            }
        }

        // Load inventory for summary cards
        const storedInv = localStorage.getItem('inventory');
        if (storedInv) {
            inventory = JSON.parse(storedInv);
        } else {
            try {
                const res = await fetch('../db.json');
                const data = await res.json();
                inventory = data.inventory || [];
            } catch (e) {
                inventory = [];
            }
        }
    } catch (err) {
        console.error("Critical error loading analytics:", err);
    }
}

// 5. Navigation State
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const page = item.getAttribute('data-page');
            if (page) window.location.href = page;
        });
    });
}

// 6. UI Controls & Event Listeners
function setupReportControls() {
    const typeEl = document.getElementById('report-type');
    const monthEl = document.getElementById('report-month');
    const downloadBtn = document.getElementById('download-report-btn');

    if (typeEl) {
        typeEl.addEventListener('change', (e) => {
            reportType = e.target.value;
            const monthContainer = document.getElementById('month-control');
            if (monthContainer) {
                monthContainer.classList.toggle('hidden', reportType !== 'monthly');
            }
            renderSales();
        });
    }

    if (monthEl) {
        monthEl.value = reportMonth;
        monthEl.addEventListener('change', (e) => {
            reportMonth = e.target.value;
            renderSales();
        });
    }

    if (downloadBtn) {
        downloadBtn.addEventListener('click', downloadReport);
    }
}

// 7. Filtering Logic for Reports
function getFilteredSales() {
    if (reportType === 'all') return sales;

    return sales.filter(sale => {
        const saleDate = new Date(sale.date);
        if (reportType === 'monthly') {
            const [year, month] = reportMonth.split('-').map(Number);
            return saleDate.getFullYear() === year && (saleDate.getMonth() + 1) === month;
        }
        if (reportType === 'annual') {
            return saleDate.getFullYear() === Number(reportYear);
        }
        return true;
    });
}

// 8. Main Render Functions
function renderAll() {
    renderSummary();
    renderSales();
}

function renderSummary() {
    // Calculate totals from ALL sales (not just filtered)
    const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);
    const lowStockCount = inventory.filter(p => p.stock <= 10).length;

    const revEl = document.getElementById('daily-revenue');
    const ordEl = document.getElementById('total-orders');
    const stockEl = document.getElementById('low-stock');

    if (revEl) revEl.innerText = `₱${totalRevenue.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    if (ordEl) ordEl.innerText = sales.length;
    if (stockEl) stockEl.innerText = lowStockCount;
}

function renderSales() {
    const tbody = document.getElementById('sales-body');
    if (!tbody) return;

    const filtered = getFilteredSales();

    if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 40px; color: #94a3b8;">No transaction records found for this period.</td></tr>`;
        return;
    }

    // Sort: Newest transactions at the top
    const sorted = [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date));

    tbody.innerHTML = sorted.map(s => `
        <tr>
            <td style="font-weight: 600; color: var(--brand-red);">#${s.id}</td>
            <td>${s.date}</td>
            <td style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                ${s.items.map(i => `${i.qty}x ${i.name}`).join(', ')}
            </td>
            <td style="font-weight: 700;">₱${s.total.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
            <td>
                <span style="text-transform: capitalize; display: flex; align-items: center; gap: 5px;">
                    ${s.paymentMethod === 'cash' 
                        ? '<i class="bx bx-money" style="color:#16a34a"></i> Cash' 
                        : '<i class="bx bx-mobile-alt" style="color:#3b82f6"></i> ' + (s.platform || 'Digital')}
                </span>
            </td>
            <td><span class="status-badge completed">Completed</span></td>
        </tr>
    `).join('');
}

// 9. PDF Report Generation (Using jsPDF)
async function downloadReport() {
    const { jsPDF } = window.jspdf;
    if (!jsPDF) {
        alert("PDF library not loaded. Please ensure jsPDF is included in your HTML.");
        return;
    }

    const doc = new jsPDF('p', 'mm', 'a4');
    const filtered = getFilteredSales();
    const timestamp = new Date().toLocaleString();

    // -- PDF Header --
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(184, 8, 2); // Brand Red
    doc.text("CHICK-EN KIOSK", 15, 20);
    
    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text("SALES PERFORMANCE REPORT", 15, 28);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`Filter Mode: ${reportType.toUpperCase()}`, 15, 35);
    doc.text(`Generated On: ${timestamp}`, 15, 40);
    doc.line(15, 45, 195, 45);

    // -- Summary Stats --
    const totalRev = filtered.reduce((sum, s) => sum + s.total, 0);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 41, 59);
    doc.text(`Total Period Revenue: PHP ${totalRev.toLocaleString(undefined, {minimumFractionDigits: 2})}`, 15, 55);
    doc.text(`Transactions Count: ${filtered.length}`, 15, 62);

    // -- Table Drawing --
    let y = 80;
    doc.setFillColor(241, 245, 249);
    doc.rect(15, y - 6, 180, 9, 'F');
    
    doc.setFontSize(10);
    doc.text("Order ID", 17, y);
    doc.text("Date/Time", 45, y);
    doc.text("Payment Method", 100, y);
    doc.text("Total Amount", 160, y);

    y += 10;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    
    filtered.forEach((s, index) => {
        // Page break logic
        if (y > 275) {
            doc.addPage();
            y = 20;
        }

        doc.text(s.id, 17, y);
        doc.text(s.date, 45, y);
        doc.text(s.paymentMethod.toUpperCase(), 100, y);
        doc.text(`PHP ${s.total.toFixed(2)}`, 160, y);
        
        // Horizontal line separator
        doc.setDrawColor(241, 245, 249);
        doc.line(15, y + 2, 195, y + 2);
        
        y += 10;
    });

    const fileName = `ChickEn_Sales_${reportType}_${new Date().toISOString().slice(0,10)}.pdf`;
    doc.save(fileName);
}