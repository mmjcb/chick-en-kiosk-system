/*********************************
 * CHART
 *********************************/

let chart;

function initChart() {
    const canvas = document.getElementById("salesChart");
    if (!canvas) return;

    if (chart) chart.destroy();
    // Build week labels (Mon-Sun) based on current week (Monday as first day)
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    const now = new Date();
    const day = now.getDay();
    // compute Monday of current week
    const monday = new Date(now);
    const diffToMonday = (day + 6) % 7; // 0->Mon
    monday.setDate(now.getDate() - diffToMonday);

    // For each day Mon..Sun compute YYYY-MM-DD string and sum sales
    const dataPoints = [];
    for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dateStr = `${yyyy}-${mm}-${dd}`;

        const sum = (salesData || []).reduce((acc, s) => {
            return acc + (s.date === dateStr ? s.total_amount : 0);
        }, 0);

        dataPoints.push(sum);
    }

    chart = new Chart(canvas, {
        type: "line",
        data: {
            labels,
            datasets: [{
                data: dataPoints,
                borderColor: "#b60320",
                backgroundColor: "rgba(217,4,41,0.1)",
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    ticks: {
                        callback: function(value) { return '₱' + value; }
                    }
                }
            }
        }
    });
}