document.addEventListener("DOMContentLoaded", async () => {
  try {
    const papers = await PaperPortal.loadPapers();
    renderHomeStatistics(papers);
    renderRecentPapers(papers);
  } catch (error) {
    PaperPortal.renderLoadError("recentPapers", error);
  }
});

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function renderHomeStatistics(papers) {
  const stats = PaperPortal.calculateStatistics(papers);
  setText("totalPapers", stats.totalPapers);
  setText("yearsCovered", stats.yearLabels.length);
  setText("totalPublishers", stats.publishers.length);
  setText("latestYear", stats.latestYear);
}

function renderRecentPapers(papers) {
  const target = document.getElementById("recentPapers");
  if (!target) return;
  const recent = PaperPortal.sortPapers(papers, "newest").slice(0, 6);
  target.innerHTML = recent.map((paper) => `<div class="col">${PaperPortal.renderPaperCard(paper, { compact: true })}</div>`).join("");
}
