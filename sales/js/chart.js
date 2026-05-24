/*********************************
 * CHART
 *********************************/

let chart;

const pesoFormatter = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

function initChart(data = salesData, context = {}) {
    const canvas = document.getElementById("salesChart");
    if (!canvas) return;

    if (chart) chart.destroy();

    const chartData = buildChartData(data || [], context);

    chart = new Chart(canvas, {
        type: "line",
        data: {
            labels: chartData.labels,
            datasets: [{
                data: chartData.dataPoints,
                borderColor: "#b60320",
                backgroundColor: "rgba(217,4,41,0.1)",
                fill: true,
                tension: 0.35,
                pointRadius: chartData.labels.length <= 12 ? 4 : 2,
                pointHoverRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: "index"
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: ctx => pesoFormatter.format(ctx.parsed.y || 0)
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        autoSkip: true,
                        maxRotation: 0
                    },
                    grid: {
                        display: false
                    }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: value => formatCompactPeso(value)
                    }
                }
            }
        }
    });
}

function buildChartData(data, context) {
    const filterType = context.filterType || "all";

    if (filterType === "daily") {
        return buildDailyChart(data, context.targetDate);
    }

    if (filterType === "weekly") {
        return buildWeeklyChart(data, context.targetDate);
    }

    if (filterType === "monthly") {
        return buildMonthlyChart(data, context.targetDate);
    }

    if (filterType === "yearly") {
        return buildYearlyChart(data, context.targetDate);
    }

    if (context.startDate || context.endDate) {
        return buildRangeChart(data, context.startDate, context.endDate);
    }

    return buildAllChart(data);
}

function buildDailyChart(data, targetDate = getTodayKey()) {
    const labels = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);
    const dataPoints = Array(24).fill(0);

    data.forEach(s => {
        if (s.date !== targetDate) return;
        const hour = getSaleHour(s);
        dataPoints[hour] += s.total_amount;
    });

    return { labels, dataPoints };
}

function buildWeeklyChart(data, targetDate = getTodayKey()) {
    const start = getStartOfWeek(parseLocalDate(targetDate));
    const labels = [];
    const dataPoints = [];

    for (let i = 0; i < 7; i++) {
        const date = addDays(start, i);
        const key = formatDateKey(date);
        labels.push(date.toLocaleDateString("en-US", { weekday: "short" }));
        dataPoints.push(sumSalesByDate(data, key));
    }

    return { labels, dataPoints };
}

function buildMonthlyChart(data, targetDate = getTodayKey()) {
    const date = parseLocalDate(targetDate);
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const labels = [];
    const dataPoints = [];

    for (let day = 1; day <= daysInMonth; day++) {
        const key = formatDateKey(new Date(year, month, day));
        labels.push(String(day));
        dataPoints.push(sumSalesByDate(data, key));
    }

    return { labels, dataPoints };
}

function buildYearlyChart(data, targetDate = getTodayKey()) {
    const year = parseLocalDate(targetDate).getFullYear();
    const labels = [];
    const dataPoints = [];

    for (let month = 0; month < 12; month++) {
        labels.push(new Date(year, month, 1).toLocaleDateString("en-US", { month: "short" }));
        dataPoints.push(data.reduce((sum, s) => {
            const saleDate = parseLocalDate(s.date);
            return saleDate.getFullYear() === year && saleDate.getMonth() === month
                ? sum + s.total_amount
                : sum;
        }, 0));
    }

    return { labels, dataPoints };
}

function buildRangeChart(data, startDate, endDate) {
    if (!data.length) {
        return { labels: ["No Data"], dataPoints: [0] };
    }

    const sortedDates = data.map(s => s.date).sort();
    const first = parseLocalDate(startDate || sortedDates[0]);
    const last = parseLocalDate(endDate || sortedDates[sortedDates.length - 1]);
    const daySpan = Math.max(1, Math.round((last - first) / 86400000) + 1);

    if (daySpan <= 45) {
        const labels = [];
        const dataPoints = [];
        for (let i = 0; i < daySpan; i++) {
            const date = addDays(first, i);
            const key = formatDateKey(date);
            labels.push(date.toLocaleDateString("en-US", { month: "short", day: "numeric" }));
            dataPoints.push(sumSalesByDate(data, key));
        }
        return { labels, dataPoints };
    }

    return buildMonthlyTotals(data);
}

function buildAllChart(data) {
    if (!data.length) {
        return { labels: ["No Data"], dataPoints: [0] };
    }

    return buildMonthlyTotals(data);
}

function buildMonthlyTotals(data) {
    const totals = data.reduce((acc, s) => {
        const date = parseLocalDate(s.date);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        acc[key] = (acc[key] || 0) + s.total_amount;
        return acc;
    }, {});

    const keys = Object.keys(totals).sort();
    return {
        labels: keys.map(key => {
            const [year, month] = key.split("-").map(Number);
            return new Date(year, month - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
        }),
        dataPoints: keys.map(key => totals[key])
    };
}

function sumSalesByDate(data, dateKey) {
    return data
        .filter(s => s.date === dateKey)
        .reduce((sum, s) => sum + s.total_amount, 0);
}

function getSaleHour(sale) {
    const match = String(sale.transaction_date || "").match(/\s(\d{2}):/);
    return match ? Number(match[1]) : 0;
}

function parseLocalDate(dateKey) {
    const [year, month, day] = String(dateKey).split("-").map(Number);
    return new Date(year, month - 1, day);
}

function formatDateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getTodayKey() {
    return formatDateKey(new Date());
}

function addDays(date, days) {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

function getStartOfWeek(date) {
    const start = new Date(date);
    const day = start.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    start.setDate(start.getDate() + diff);
    return start;
}

function formatCompactPeso(value) {
    const amount = Number(value) || 0;
    if (Math.abs(amount) >= 1000000) return `\u20b1${(amount / 1000000).toFixed(1)}M`;
    if (Math.abs(amount) >= 1000) return `\u20b1${(amount / 1000).toFixed(1)}K`;
    return `\u20b1${amount.toFixed(0)}`;
}
