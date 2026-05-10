/*********************************
 * CHART
 *********************************/

let chart;

function initChart() {
    const canvas = document.getElementById("salesChart");
    if (!canvas) return;

    if (chart) chart.destroy();

    chart = new Chart(canvas, {
        type: "line",
        data: {
            labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
            datasets: [{
                data: [3000, 4500, 3200, 6000, 4800, 7000, 5500],
                borderColor: "#b60320",
                backgroundColor: "rgba(217,4,41,0.1)",
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } }
        }
    });
}