document.addEventListener("DOMContentLoaded", async () => {
  try {
    const papers = await PaperPortal.loadPapers();
    const stats = PaperPortal.calculateStatistics(papers);
    renderKpis(stats);
    renderSummary(stats);
    renderCharts(stats);
  } catch (error) {
    PaperPortal.renderLoadError("dashboardStatus", error);
  }
});

const chartColors = [
  "#0D6EFD",
  "#20C997",
  "#FFC107",
  "#198754",
  "#6F42C1",
  "#DC3545",
  "#0B1F33",
  "#FD7E14",
  "#0AA2C0",
  "#6C757D",
];

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function renderKpis(stats) {
  setText("kpiTotalPapers", stats.totalPapers);
  setText("kpiYearsCovered", stats.yearLabels.length);
  setText("kpiPublishers", stats.publishers.length);
  setText("kpiProductiveYear", stats.mostProductiveYear.label);
  setText(
    "kpiProductiveYearSubtext",
    `${stats.mostProductiveYear.count} ${stats.mostProductiveYear.count === 1 ? "Paper" : "Papers"}`,
  );
}

function renderSummary(stats) {
  const summary = document.getElementById("journeySummary");
  summary.innerHTML = `
    ${summaryItem("Total papers found", stats.totalPapers)}
    ${summaryItem("Earliest publication year", stats.earliestYear)}
    ${summaryItem("Latest publication year", stats.latestYear)}
    ${summaryItem("Most productive year", `${stats.mostProductiveYear.label} (${stats.mostProductiveYear.count} papers)`)}
    ${summaryItem("Most common publisher", `${stats.mostCommonPublisher.label} (${stats.mostCommonPublisher.count} papers)`)}
    ${summaryItem("Unique authors", stats.uniqueAuthors.length)}
    ${summaryItem("Publications with DOI", stats.validDoiCount)}
    ${summaryItem("Publications with available paper links", stats.validPdfCount)}
  `;
}

function summaryItem(label, value) {
  return `
    <div class="summary-item">
      <span>${PaperPortal.escapeHtml(label)}</span>
      <strong>${PaperPortal.escapeHtml(value)}</strong>
    </div>
  `;
}

function renderCharts(stats) {
  if (typeof Chart === "undefined") {
    document.getElementById("dashboardStatus").innerHTML = `
      <div class="alert alert-warning" role="alert">
        Chart.js could not be loaded. The dashboard KPIs are still available, but charts need an internet connection for the CDN script.
      </div>
    `;
    return;
  }

  Chart.defaults.font.family = "'Inter', 'Segoe UI', Arial, sans-serif";
  Chart.defaults.color = "#3d4d5d";

  renderYearBarChart(stats);
  renderTopPublisherChart(stats);
  renderDistributionChart(stats);
  renderCumulativeChart(stats);
}

function renderYearBarChart(stats) {
  new Chart(document.getElementById("papersByYearChart"), {
    type: "bar",
    data: {
      labels: stats.yearCounts.map((item) => item.label),
      datasets: [{
        label: "Papers",
        data: stats.yearCounts.map((item) => item.count),
        backgroundColor: "#0D6EFD",
        borderRadius: 6,
      }],
    },
    options: baseChartOptions("Number of Papers"),
  });
}

function renderTopPublisherChart(stats) {
  const topPublishers = stats.publisherCounts.slice(0, 10);
  new Chart(document.getElementById("topPublishersChart"), {
    type: "bar",
    data: {
      labels: topPublishers.map((item) => shortenChartLabel(item.label, 42)),
      datasets: [{
        label: "Papers",
        data: topPublishers.map((item) => item.count),
        backgroundColor: chartColors.slice(0, topPublishers.length),
        borderRadius: 6,
      }],
    },
    options: {
      maintainAspectRatio: false,
      responsive: true,
      indexAxis: "y",
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => topPublishers[items[0].dataIndex].label,
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { precision: 0 },
          title: { display: true, text: "Number of Papers" },
        },
        y: {
          grid: { display: false },
          ticks: { font: { size: 11 } },
        },
      },
    },
  });
}

function renderDistributionChart(stats) {
  const top = stats.publisherCounts.slice(0, 5);
  const rest = stats.publisherCounts.slice(5);
  const otherCount = rest.reduce((total, item) => total + item.count, 0);
  const distribution = otherCount > 0 ? [...top, { label: "Other", count: otherCount }] : top;

  new Chart(document.getElementById("distributionChart"), {
    type: "doughnut",
    data: {
      labels: distribution.map((item) => shortenChartLabel(item.label, 34)),
      datasets: [{
        data: distribution.map((item) => item.count),
        backgroundColor: chartColors.slice(0, distribution.length),
        borderColor: "#FFFFFF",
        borderWidth: 2,
      }],
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: { boxWidth: 14 },
        },
        tooltip: {
          callbacks: {
            title: (items) => distribution[items[0].dataIndex].label,
          },
        },
      },
      cutout: "58%",
    },
  });
}

function shortenChartLabel(label, maxLength) {
  const text = String(label);
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 3).trim()}...`;
}

function renderCumulativeChart(stats) {
  let runningTotal = 0;
  const cumulative = stats.yearCounts.map((item) => {
    runningTotal += item.count;
    return runningTotal;
  });

  new Chart(document.getElementById("cumulativeChart"), {
    type: "line",
    data: {
      labels: stats.yearCounts.map((item) => item.label),
      datasets: [{
        label: "Cumulative Papers",
        data: cumulative,
        borderColor: "#198754",
        backgroundColor: "rgba(25, 135, 84, 0.14)",
        fill: true,
        tension: 0.25,
        pointRadius: 4,
        pointBackgroundColor: "#198754",
      }],
    },
    options: baseChartOptions("Cumulative Papers"),
  });
}

function baseChartOptions(yTitle) {
  return {
    maintainAspectRatio: false,
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: { mode: "index", intersect: false },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { maxRotation: 0, autoSkip: false },
      },
      y: {
        beginAtZero: true,
        ticks: { precision: 0 },
        title: { display: true, text: yTitle },
      },
    },
  };
}
