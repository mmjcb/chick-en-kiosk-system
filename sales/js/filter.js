/*********************************
 * DATE FILTER
 *********************************/
function setupDateFilters() {

    const start = document.getElementById("start-date");
    const end = document.getElementById("end-date");
    const type = document.getElementById("filter-type");

    function filter() {

        const s = start.value;
        const e = end.value;
        const filterType = type.value;

        if (s && e && parseFilterDate(s) > parseFilterDate(e)) {
            showAlert("Start date cannot be after end date", "error");
            end.value = "";
            return;
        }

        const today = new Date();
        const todayKey = toDateKey(today);

        const filtered = salesData.filter(item => {

            const itemDate = parseFilterDate(item.date);

            /* =====================
               CUSTOM DATE FILTER
            ===================== */
            if (s || e) {

                if (s && e) {
                    return item.date >= s && item.date <= e;
                }

                if (s) {
                    return item.date >= s;
                }

                if (e) {
                    return item.date <= e;
                }
            }

            /* =====================
               DAILY
            ===================== */
            if (filterType === "daily") {
                return item.date === todayKey;
            }

            /* =====================
               WEEKLY
            ===================== */
            if (filterType === "weekly") {

                const firstDay = getFilterWeekStart(today);
                const lastDay = new Date(firstDay);
                lastDay.setDate(firstDay.getDate() + 6);

                return itemDate >= firstDay && itemDate <= lastDay;
            }

            /* =====================
               MONTHLY
            ===================== */
            if (filterType === "monthly") {

                return (
                    itemDate.getMonth() === today.getMonth() &&
                    itemDate.getFullYear() === today.getFullYear()
                );
            }

            /* =====================
               YEARLY
            ===================== */
            if (filterType === "yearly") {

                return (
                    itemDate.getFullYear() === today.getFullYear()
                );
            }

            return true;
        });

        filteredSalesData = filtered;
        currentChartContext = {
            filterType: (s || e) ? "range" : filterType,
            startDate: s,
            endDate: e,
            targetDate: todayKey
        };
        renderTable(filteredSalesData);
        if (typeof initChart === 'function') initChart(filteredSalesData, currentChartContext);
    }

    start.addEventListener("change", filter);
    end.addEventListener("change", filter);
    type.addEventListener("change", filter);
}

function parseFilterDate(dateKey) {
    const [year, month, day] = String(dateKey).split("-").map(Number);
    return new Date(year, month - 1, day);
}

function toDateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getFilterWeekStart(date) {
    const firstDay = new Date(date);
    const day = firstDay.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    firstDay.setDate(firstDay.getDate() + diff);
    firstDay.setHours(0, 0, 0, 0);
    return firstDay;
}

/*********************************
 * KPI
 *********************************/
function updateKPIs() {
    const now = new Date();
    const today = toDateKey(now);

    const daily = salesData
        .filter(s => s.date === today)
        .reduce((sum, s) => sum + s.total_amount, 0);

    const monthly = salesData
        .filter(s => {
            const d = parseFilterDate(s.date);
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        })
        .reduce((sum, s) => sum + s.total_amount, 0);

    document.getElementById("daily-revenue").textContent = formatSalesCurrency(daily);
    document.getElementById("total-monthly-sales").textContent = formatSalesCurrency(monthly);

    if (typeof initChart === 'function') initChart(filteredSalesData, currentChartContext);
}
