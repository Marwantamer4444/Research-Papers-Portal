const papersState = {
  allPapers: [],
  filteredPapers: [],
  currentPage: 1,
  pageSize: 9,
  view: "cards",
};

document.addEventListener("DOMContentLoaded", async () => {
  try {
    papersState.allPapers = await PaperPortal.loadPapers();
    papersState.filteredPapers = PaperPortal.sortPapers(papersState.allPapers, "newest");
    populateFilterOptions();
    bindPaperPageEvents();
    renderPapers();
  } catch (error) {
    PaperPortal.renderLoadError("papersGrid", error);
  }
});

function getElement(id) {
  return document.getElementById(id);
}

function populateFilterOptions() {
  const yearFilter = getElement("yearFilter");
  const publisherFilter = getElement("publisherFilter");
  const years = PaperPortal.sortYearLabels(PaperPortal.uniqueSorted(papersState.allPapers.map((paper) => paper.year)));
  const publishers = PaperPortal.uniqueSorted(papersState.allPapers.map((paper) => paper.publisher));

  yearFilter.innerHTML = `<option value="">All Years</option>${years
    .map((year) => `<option value="${PaperPortal.escapeHtml(year)}">${PaperPortal.escapeHtml(year)}</option>`)
    .join("")}`;

  publisherFilter.innerHTML = `<option value="">All Journals / Publishers</option>${publishers
    .map((publisher) => `<option value="${PaperPortal.escapeHtml(publisher)}">${PaperPortal.escapeHtml(publisher)}</option>`)
    .join("")}`;
}

function bindPaperPageEvents() {
  getElement("searchInput").addEventListener("input", () => applyFilters({ resetPage: true }));
  getElement("yearFilter").addEventListener("change", () => applyFilters({ resetPage: true }));
  getElement("publisherFilter").addEventListener("change", () => applyFilters({ resetPage: true }));
  getElement("sortSelect").addEventListener("change", () => applyFilters({ resetPage: true }));
  getElement("clearFilters").addEventListener("click", clearFilters);
  getElement("cardViewButton").addEventListener("click", () => setView("cards"));
  getElement("tableViewButton").addEventListener("click", () => setView("table"));
  getElement("exportCsvButton").addEventListener("click", exportCurrentResults);
}

function applyFilters({ resetPage = false } = {}) {
  const searchTerm = getElement("searchInput").value.trim().toLowerCase();
  const selectedYear = getElement("yearFilter").value;
  const selectedPublisher = getElement("publisherFilter").value;
  const sortBy = getElement("sortSelect").value;

  const filtered = papersState.allPapers.filter((paper) => {
    const searchableText = [
      paper.title,
      paper.authors,
      paper.publisher,
      paper.affiliations,
      paper.doi,
    ].join(" ").toLowerCase();

    const matchesSearch = !searchTerm || searchableText.includes(searchTerm);
    const matchesYear = !selectedYear || paper.year === selectedYear;
    const matchesPublisher = !selectedPublisher || paper.publisher === selectedPublisher;
    return matchesSearch && matchesYear && matchesPublisher;
  });

  papersState.filteredPapers = PaperPortal.sortPapers(filtered, sortBy);
  if (resetPage) papersState.currentPage = 1;
  renderPapers();
}

function clearFilters() {
  getElement("searchInput").value = "";
  getElement("yearFilter").value = "";
  getElement("publisherFilter").value = "";
  getElement("sortSelect").value = "newest";
  papersState.currentPage = 1;
  applyFilters();
}

function setView(view) {
  papersState.view = view;
  getElement("cardViewButton").classList.toggle("active", view === "cards");
  getElement("tableViewButton").classList.toggle("active", view === "table");
  getElement("cardViewButton").setAttribute("aria-pressed", String(view === "cards"));
  getElement("tableViewButton").setAttribute("aria-pressed", String(view === "table"));
  renderPapers();
}

function getPaginatedPapers() {
  const start = (papersState.currentPage - 1) * papersState.pageSize;
  return papersState.filteredPapers.slice(start, start + papersState.pageSize);
}

function renderPapers() {
  const paginatedPapers = getPaginatedPapers();
  const totalFiltered = papersState.filteredPapers.length;
  const totalPapers = papersState.allPapers.length;
  const cardsGrid = getElement("papersGrid");
  const tableWrapper = getElement("papersTableWrapper");
  const emptyState = getElement("emptyState");
  const showingCount = paginatedPapers.length;

  getElement("resultCounter").textContent =
    totalFiltered === totalPapers
      ? `Showing ${showingCount} of ${totalPapers} papers`
      : `Showing ${showingCount} of ${totalFiltered} papers (filtered from ${totalPapers})`;

  emptyState.classList.toggle("d-none", totalFiltered > 0);
  cardsGrid.classList.toggle("d-none", papersState.view !== "cards" || totalFiltered === 0);
  tableWrapper.classList.toggle("d-none", papersState.view !== "table" || totalFiltered === 0);

  if (totalFiltered === 0) {
    cardsGrid.innerHTML = "";
    getElement("papersTableBody").innerHTML = "";
    renderPagination();
    return;
  }

  if (papersState.view === "cards") {
    cardsGrid.innerHTML = paginatedPapers
      .map((paper) => `<div class="col">${PaperPortal.renderPaperCard(paper)}</div>`)
      .join("");
  } else {
    getElement("papersTableBody").innerHTML = paginatedPapers.map(renderPaperTableRow).join("");
  }

  renderPagination();
}

function renderPaperTableRow(paper) {
  const doiMarkup = PaperPortal.hasValue(paper.doi)
    ? `<a href="${PaperPortal.buildDoiUrl(paper.doi)}" target="_blank" rel="noopener noreferrer">${PaperPortal.escapeHtml(paper.doi)}</a>`
    : PaperPortal.NOT_AVAILABLE;
  const paperLinkMarkup = PaperPortal.isUsablePaperUrl(paper.pdfUrl)
    ? `<a class="btn btn-outline-primary btn-sm" href="${PaperPortal.escapeHtml(paper.pdfUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Open paper ${paper.id}">
        <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
      </a>`
    : `<button class="btn btn-outline-secondary btn-sm" type="button" disabled aria-label="Paper link not available">
        <i class="bi bi-file-earmark-x" aria-hidden="true"></i>
      </button>`;

  return `
    <tr>
      <td><span class="badge text-bg-primary">${PaperPortal.escapeHtml(paper.year)}</span></td>
      <td class="table-title">${PaperPortal.escapeHtml(paper.title)}</td>
      <td>${PaperPortal.escapeHtml(PaperPortal.createSnippet(paper.authors, 110))}</td>
      <td>${PaperPortal.escapeHtml(PaperPortal.createSnippet(paper.publisher, 95))}</td>
      <td>${PaperPortal.escapeHtml(paper.publicationDate)}</td>
      <td>${doiMarkup}</td>
      <td>
        <div class="d-flex gap-2">
          <a class="btn btn-primary btn-sm" href="paper-details.html?id=${paper.id}" aria-label="View details for paper ${paper.id}">
            <i class="bi bi-file-earmark-text" aria-hidden="true"></i>
          </a>
          ${paperLinkMarkup}
        </div>
      </td>
    </tr>
  `;
}

function renderPagination() {
  const pagination = getElement("pagination");
  const totalPages = Math.ceil(papersState.filteredPapers.length / papersState.pageSize);

  if (totalPages <= 1) {
    pagination.innerHTML = "";
    return;
  }

  const pageButtons = Array.from({ length: totalPages }, (_, index) => {
    const page = index + 1;
    const active = page === papersState.currentPage;
    return `
      <li class="page-item ${active ? "active" : ""}">
        <button class="page-link" type="button" data-page="${page}" ${active ? 'aria-current="page"' : ""}>${page}</button>
      </li>
    `;
  }).join("");

  pagination.innerHTML = `
    <li class="page-item ${papersState.currentPage === 1 ? "disabled" : ""}">
      <button class="page-link" type="button" data-page="${papersState.currentPage - 1}" aria-label="Previous page">Previous</button>
    </li>
    ${pageButtons}
    <li class="page-item ${papersState.currentPage === totalPages ? "disabled" : ""}">
      <button class="page-link" type="button" data-page="${papersState.currentPage + 1}" aria-label="Next page">Next</button>
    </li>
  `;

  pagination.querySelectorAll("button[data-page]").forEach((button) => {
    button.addEventListener("click", () => {
      const requestedPage = Number(button.dataset.page);
      if (requestedPage < 1 || requestedPage > totalPages || requestedPage === papersState.currentPage) return;
      papersState.currentPage = requestedPage;
      renderPapers();
      document.getElementById("papersListStart").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function exportCurrentResults() {
  const columns = [
    ["Year", "year"],
    ["Title", "title"],
    ["Authors", "authors"],
    ["Publication Date", "publicationDate"],
    ["Journal / Publisher", "publisher"],
    ["DOI", "doi"],
    ["PDF Link", "pdfUrl"],
  ];
  const rows = papersState.filteredPapers.map((paper) =>
    columns.map(([, field]) => csvEscape(paper[field])).join(","),
  );
  const csvContent = [columns.map(([label]) => csvEscape(label)).join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "filtered-research-papers.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function csvEscape(value) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}
