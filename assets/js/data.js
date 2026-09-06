const PaperPortal = (() => {
  const NOT_AVAILABLE = "Not Available";
  const DATA_URL = "./data/papers.json";

  function hasValue(value) {
    return Boolean(value && String(value).trim() && String(value).trim() !== NOT_AVAILABLE);
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function normalizePaper(paper) {
    return {
      id: Number(paper.id),
      year: paper.year || NOT_AVAILABLE,
      title: paper.title || NOT_AVAILABLE,
      authors: paper.authors || NOT_AVAILABLE,
      publicationDate: paper.publicationDate || NOT_AVAILABLE,
      affiliations: paper.affiliations || NOT_AVAILABLE,
      publisher: paper.publisher || NOT_AVAILABLE,
      doi: paper.doi || NOT_AVAILABLE,
      baAcknowledgement: paper.baAcknowledgement || NOT_AVAILABLE,
      pdfUrl: paper.pdfUrl || NOT_AVAILABLE,
    };
  }

  async function loadPapers() {
    const response = await fetch(DATA_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Unable to load papers.json (${response.status})`);
    }
    const papers = await response.json();
    return papers.map(normalizePaper);
  }

  function getPaperById(papers, id) {
    const numericId = Number(id);
    return papers.find((paper) => paper.id === numericId);
  }

  function getYearSortValue(year) {
    const matches = String(year || "").match(/\d{4}/g);
    if (!matches) return 0;
    return Math.max(...matches.map(Number));
  }

  function getPublicationSortValue(paper) {
    const parsedDate = Date.parse(paper.publicationDate);
    if (Number.isFinite(parsedDate)) {
      return parsedDate;
    }
    const year = getYearSortValue(paper.year);
    return year ? Date.UTC(year, 11, 31) : 0;
  }

  function uniqueSorted(values, sorter = undefined) {
    return [...new Set(values.filter(hasValue))].sort(sorter);
  }

  function sortYearLabels(labels) {
    return [...labels].sort((a, b) => {
      const yearCompare = getYearSortValue(a) - getYearSortValue(b);
      return yearCompare || String(a).localeCompare(String(b));
    });
  }

  function sortPapers(papers, sortBy = "newest") {
    const sorted = [...papers];
    const byText = (field, direction = 1) => (a, b) =>
      direction * String(a[field]).localeCompare(String(b[field]), undefined, { sensitivity: "base" });

    switch (sortBy) {
      case "oldest":
        sorted.sort((a, b) => getPublicationSortValue(a) - getPublicationSortValue(b));
        break;
      case "title-az":
        sorted.sort(byText("title"));
        break;
      case "title-za":
        sorted.sort(byText("title", -1));
        break;
      case "author-az":
        sorted.sort(byText("authors"));
        break;
      case "newest":
      default:
        sorted.sort((a, b) => getPublicationSortValue(b) - getPublicationSortValue(a));
        break;
    }
    return sorted;
  }

  function isUsablePaperUrl(value) {
    if (!hasValue(value)) return false;
    const text = String(value).trim();
    try {
      const url = new URL(text, window.location.href);
      return ["http:", "https:"].includes(url.protocol) || url.pathname.toLowerCase().endsWith(".pdf");
    } catch {
      return false;
    }
  }

  function buildDoiUrl(doi) {
    if (!hasValue(doi)) return "";
    const value = String(doi).trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
    return `https://doi.org/${encodeURIComponent(value).replaceAll("%2F", "/")}`;
  }

  function createSnippet(value, maxLength = 150) {
    const text = String(value || NOT_AVAILABLE);
    if (text.length <= maxLength) return text;
    return `${text.slice(0, maxLength).trim()}...`;
  }

  function countBy(values) {
    return values.reduce((counts, value) => {
      if (!hasValue(value)) return counts;
      counts[value] = (counts[value] || 0) + 1;
      return counts;
    }, {});
  }

  function splitAuthors(authors) {
    if (!hasValue(authors)) return [];
    return String(authors)
      .split(";")
      .map((author) => author.trim())
      .filter(Boolean);
  }

  function calculateStatistics(papers) {
    const yearLabels = sortYearLabels(uniqueSorted(papers.map((paper) => paper.year)));
    const publishers = uniqueSorted(papers.map((paper) => paper.publisher));
    const yearCountsMap = countBy(papers.map((paper) => paper.year));
    const publisherCountsMap = countBy(papers.map((paper) => paper.publisher));
    const yearCounts = yearLabels.map((label) => ({ label, count: yearCountsMap[label] || 0 }));
    const publisherCounts = Object.entries(publisherCountsMap)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

    const mostProductiveYear = yearCounts.reduce(
      (best, item) => (item.count > best.count ? item : best),
      { label: NOT_AVAILABLE, count: 0 },
    );

    const allAuthors = papers.flatMap((paper) => splitAuthors(paper.authors));
    const uniqueAuthors = uniqueSorted(allAuthors, (a, b) => a.localeCompare(b));
    const validDoiCount = papers.filter((paper) => hasValue(paper.doi)).length;
    const validPdfCount = papers.filter((paper) => isUsablePaperUrl(paper.pdfUrl)).length;
    const earliest = yearLabels[0] || NOT_AVAILABLE;
    const latest = yearLabels[yearLabels.length - 1] || NOT_AVAILABLE;

    return {
      totalPapers: papers.length,
      yearLabels,
      publishers,
      yearCounts,
      publisherCounts,
      uniqueAuthors,
      validDoiCount,
      validPdfCount,
      earliestYear: earliest,
      latestYear: latest,
      mostProductiveYear,
      mostCommonPublisher: publisherCounts[0] || { label: NOT_AVAILABLE, count: 0 },
    };
  }

  function renderPaperCard(paper, options = {}) {
    const titleClass = options.compact ? "h6" : "h5";
    const doiMarkup = hasValue(paper.doi)
      ? `<a href="${buildDoiUrl(paper.doi)}" target="_blank" rel="noopener noreferrer">${escapeHtml(paper.doi)}</a>`
      : `<span>${NOT_AVAILABLE}</span>`;
    const paperLinkMarkup = isUsablePaperUrl(paper.pdfUrl)
      ? `<a class="btn btn-outline-primary btn-sm" href="${escapeHtml(paper.pdfUrl)}" target="_blank" rel="noopener noreferrer">
          <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i> Open Paper
        </a>`
      : `<button class="btn btn-outline-secondary btn-sm" type="button" disabled>
          <i class="bi bi-file-earmark-text" aria-hidden="true"></i> Open Paper
        </button>`;

    return `
      <article class="paper-card card h-100">
        <div class="card-body d-flex flex-column">
          <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
            <span class="badge text-bg-primary year-badge">${escapeHtml(paper.year)}</span>
            <span class="small text-muted">ID ${paper.id}</span>
          </div>
          <h3 class="${titleClass} card-title">${escapeHtml(paper.title)}</h3>
          <p class="paper-meta mb-2">
            <i class="bi bi-people" aria-hidden="true"></i>
            <span>${escapeHtml(createSnippet(paper.authors, options.compact ? 95 : 135))}</span>
          </p>
          <p class="paper-meta mb-2">
            <i class="bi bi-journal-text" aria-hidden="true"></i>
            <span>${escapeHtml(createSnippet(paper.publisher, options.compact ? 90 : 120))}</span>
          </p>
          <p class="paper-meta mb-2">
            <i class="bi bi-calendar-event" aria-hidden="true"></i>
            <span>${escapeHtml(paper.publicationDate)}</span>
          </p>
          <p class="paper-meta small mb-4">
            <i class="bi bi-link-45deg" aria-hidden="true"></i>
            <span>DOI: ${doiMarkup}</span>
          </p>
          <div class="mt-auto d-flex flex-wrap gap-2">
            <a class="btn btn-primary btn-sm" href="paper-details.html?id=${paper.id}">
              <i class="bi bi-file-earmark-text" aria-hidden="true"></i> View Details
            </a>
            ${paperLinkMarkup}
          </div>
        </div>
      </article>
    `;
  }

  function renderLoadError(targetId, error) {
    const target = document.getElementById(targetId);
    if (!target) return;
    target.innerHTML = `
      <div class="alert alert-danger" role="alert">
        <strong>Data could not be loaded.</strong>
        Start the project with VS Code Live Server or another local web server so the browser can read
        <code>data/papers.json</code>.
        <div class="small mt-2">${escapeHtml(error.message)}</div>
      </div>
    `;
  }

  return {
    NOT_AVAILABLE,
    loadPapers,
    getPaperById,
    hasValue,
    escapeHtml,
    getYearSortValue,
    getPublicationSortValue,
    uniqueSorted,
    sortYearLabels,
    sortPapers,
    isUsablePaperUrl,
    buildDoiUrl,
    createSnippet,
    calculateStatistics,
    renderPaperCard,
    renderLoadError,
  };
})();
