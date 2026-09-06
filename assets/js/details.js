document.addEventListener("DOMContentLoaded", async () => {
  try {
    const papers = await PaperPortal.loadPapers();
    const params = new URLSearchParams(window.location.search);
    const paper = PaperPortal.getPaperById(papers, params.get("id"));
    if (!paper) {
      renderNotFound();
      return;
    }
    renderPaperDetails(paper);
    bindBackButton();
  } catch (error) {
    PaperPortal.renderLoadError("paperDetails", error);
  }
});

function renderNotFound() {
  const target = document.getElementById("paperDetails");
  target.innerHTML = `
    <section class="empty-panel text-center" aria-labelledby="not-found-title">
      <i class="bi bi-exclamation-circle display-5 text-warning" aria-hidden="true"></i>
      <h1 id="not-found-title" class="h3 mt-3">Paper Not Found</h1>
      <p class="text-muted mb-4">The requested paper ID does not exist in the current dataset.</p>
      <a class="btn btn-primary" href="papers.html">
        <i class="bi bi-arrow-left" aria-hidden="true"></i> Return to Papers
      </a>
    </section>
  `;
}

function renderPaperDetails(paper) {
  const target = document.getElementById("paperDetails");
  const doiValue = PaperPortal.hasValue(paper.doi)
    ? `<a href="${PaperPortal.buildDoiUrl(paper.doi)}" target="_blank" rel="noopener noreferrer">${PaperPortal.escapeHtml(paper.doi)}</a>`
    : PaperPortal.NOT_AVAILABLE;
  const paperButton = PaperPortal.isUsablePaperUrl(paper.pdfUrl)
    ? `<a class="btn btn-primary btn-lg" href="${PaperPortal.escapeHtml(paper.pdfUrl)}" target="_blank" rel="noopener noreferrer">
        <i class="bi bi-download" aria-hidden="true"></i> Open / Download Paper
      </a>`
    : `<button class="btn btn-secondary btn-lg" type="button" disabled>
        <i class="bi bi-file-earmark-x" aria-hidden="true"></i> Paper Link Not Available
      </button>`;
  target.innerHTML = `
    <section class="details-hero" aria-labelledby="paper-title">
      <span class="badge text-bg-primary year-badge mb-3">${PaperPortal.escapeHtml(paper.year)}</span>
      <h1 id="paper-title" class="display-title">${PaperPortal.escapeHtml(paper.title)}</h1>
      <p class="lead mb-0">
        <i class="bi bi-people" aria-hidden="true"></i>
        ${PaperPortal.escapeHtml(paper.authors)}
      </p>
    </section>

    <div class="row g-4 align-items-start">
      <div class="col-lg-8">
        <section class="card details-card" aria-labelledby="metadata-heading">
          <div class="card-body">
            <h2 id="metadata-heading" class="h4 mb-4">Publication Metadata</h2>
            <dl class="details-list">
              ${metadataRow("Paper Title", paper.title)}
              ${metadataRow("Authors", paper.authors)}
              ${metadataRow("Publication Year", paper.year)}
              ${metadataRow("Exact Publication Date", paper.publicationDate)}
              ${metadataRow("Journal / Conference / Publisher", paper.publisher)}
              ${metadataRow("Main Affiliation(s)", paper.affiliations)}
              <dt>DOI</dt>
              <dd>${doiValue}</dd>
              ${metadataRow("BA Acknowledgement", paper.baAcknowledgement)}
              <dt>PDF / Download Link</dt>
              <dd>${renderPaperUrl(paper.pdfUrl)}</dd>
            </dl>
          </div>
        </section>
      </div>
      <aside class="col-lg-4">
        <section class="card action-card" aria-labelledby="actions-heading">
          <div class="card-body">
            <h2 id="actions-heading" class="h5">Paper Actions</h2>
            <p class="text-muted">Open the source publication page or return to the browsable collection.</p>
            <div class="d-grid gap-2">
              ${paperButton}
              <button id="backButton" class="btn btn-outline-primary" type="button">
                <i class="bi bi-arrow-left" aria-hidden="true"></i> Back to Papers
              </button>
            </div>
          </div>
        </section>
      </aside>
    </div>
  `;
}

function metadataRow(label, value) {
  return `
    <dt>${PaperPortal.escapeHtml(label)}</dt>
    <dd>${PaperPortal.escapeHtml(value)}</dd>
  `;
}

function renderPaperUrl(url) {
  if (!PaperPortal.isUsablePaperUrl(url)) {
    return PaperPortal.NOT_AVAILABLE;
  }
  return `<a href="${PaperPortal.escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${PaperPortal.escapeHtml(url)}</a>`;
}

function bindBackButton() {
  const button = document.getElementById("backButton");
  if (!button) return;
  button.addEventListener("click", () => {
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    window.location.href = "papers.html";
  });
}
