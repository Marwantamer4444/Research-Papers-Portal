# Research Papers Portal

Static research-publication website for organizing Bibliotheca Alexandrina-related research papers.

## View Online

Repository:

```text
https://github.com/Marwantamer4444/Research-Papers-Portal
```

After GitHub Pages is enabled, open:

```text
https://marwantamer4444.github.io/Research-Papers-Portal/
```

GitHub Pages setup:

1. Open the repository on GitHub.
2. Go to **Settings** > **Pages**.
3. Set **Source** to **Deploy from a branch**.
4. Select branch **main** and folder **/**, then click **Save**.
5. Wait for the deployment to finish, then open the link above.

## Run Locally

Open the `research-papers-portal` folder in VS Code, right-click `index.html`, and choose **Open with Live Server**.

The site uses `fetch()` to read `data/papers.json`, so it should be run through Live Server or another local web server instead of opening the HTML file directly.

You can also run:

```powershell
python -m http.server 5500
```

Then open:

```text
http://localhost:5500/
```

## Data

The website reads paper records from:

```text
data/papers.json
```

The combined master Excel workbook is kept at:

```text
data/BA_Research_Papers_2010_2026.xlsx
```

It merges the earlier 2010-2017 records with the newer 2018-2026 supercomputer papers workbook. Repeated publication records are represented once in `papers.json` so the portal statistics describe unique papers.

The current website dataset contains 26 unique paper records from 2010 through 2026. Paper ID 4 has a corrected BA PDF URL; the older source URL returned 404, while the official BA publication listing points to the working PDF without `(1)` in the filename.

## Add a New Paper

Add a new object to `data/papers.json` using the same fields:

```json
{
  "id": 27,
  "year": "2021",
  "title": "Paper Title",
  "authors": "Author 1; Author 2",
  "publicationDate": "2021-05-12",
  "affiliations": "Main affiliation",
  "publisher": "Journal / Publisher",
  "doi": "10.xxxx/example",
  "baAcknowledgement": "Acknowledgement text",
  "pdfUrl": "papers/2021/example-paper.pdf"
}
```

Use a new unique `id`. If metadata is missing, write `Not Available`.

## Add a PDF

Place the PDF in the matching year folder, for example:

```text
papers/2021/example-paper.pdf
```

Then update that paper's `pdfUrl` in `data/papers.json` to the same relative path.
