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

        if (s && e && new Date(s) > new Date(e)) {
            showAlert("Start date cannot be after end date", "error");
            end.value = "";
            return;
        }

        const today = new Date();

        const filtered = salesData.filter(item => {

            const itemDate = new Date(item.date);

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

                return itemDate.toDateString() === today.toDateString();
            }

            /* =====================
               WEEKLY
            ===================== */
            if (filterType === "weekly") {

                const firstDay = new Date(today);
                firstDay.setDate(today.getDate() - today.getDay());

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

        renderTable(filtered);
    }

    start.addEventListener("change", filter);
    end.addEventListener("change", filter);
    type.addEventListener("change", filter);
}

/*********************************
 * KPI
 *********************************/
function updateKPIs() {
    // Use local date (YYYY-MM-DD) to match server-side stored dates
    const t = new Date();
    const today = `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;

    const daily = salesData
        .filter(s => s.date === today)
        .reduce((sum, s) => sum + s.total_amount, 0);

    // compute totals for current month
    const now = new Date();
    const monthly = salesData
        .filter(s => {
            const d = new Date(s.date);
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        })
        .reduce((sum, s) => sum + s.total_amount, 0);

    document.getElementById("daily-revenue").textContent =
        "₱" + daily.toLocaleString(undefined, {minimumFractionDigits: 2});

    document.getElementById("total-monthly-sales").textContent =
        "₱" + monthly.toLocaleString(undefined, {minimumFractionDigits: 2});

    // refresh chart to reflect latest salesData
    if (typeof initChart === 'function') initChart();
}
