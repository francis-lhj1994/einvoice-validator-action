# EN 16931 E-Invoice & PDF/A-3b Validator GitHub Action

[![EN 16931 Verified by LevelPDF.com](https://levelpdf.com/api/v1/badge/en16931.svg)](https://levelpdf.com)
[![Zero Data Retention](https://img.shields.io/badge/GDPR-Zero_Data_Retention-059669)](https://levelpdf.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Zero-dependency **GitHub Action** by **[LevelPDF.com](https://levelpdf.com)** that validates **European `EN 16931` electronic invoices** (**German `XRechnung 3.0`**, **French `Factur-X 1.07 ISO 19005-3 PDF/A-3b`**, **`ZUGFeRD 2.3 / 2.4`**, **Belgian `Peppol BIS Billing 3.0 UBL`**, **Polish `KSeF FA(3)`**, **Italian `FatturaPA 1.2.2 (SdI)`**, and **Spanish `Facturae 3.2.2 (FACe / VeriFactu)`**) on every pull request — posting inline GitHub annotations and a rich Markdown Job Summary table with **zero data retention** and **no API key required**.

---

## Quickstart Workflow (`.github/workflows/einvoice-ci.yml`)

```yaml
name: Validate EN 16931 E-Invoices

on: [push, pull_request]

jobs:
  einvoice-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Validate XRechnung, Factur-X PDF/A-3b & Peppol Fixtures
        uses: francis-lhj1994/einvoice-validator-action@v1
        with:
          files: test/fixtures/invoices
          fail-on-error: 'true'
```

---

## Inputs & Outputs

| Input | Default | Description |
| :--- | :---: | :--- |
| `files` | `fixtures` | Comma- or newline-separated `.xml` / `.pdf` file paths or directory paths to scan recursively. |
| `auto-fix` | `false` | Deterministically recalculate `BR-CO-10..16` cent summations and missing CII `currencyID` attributes. |
| `fail-on-error` | `true` | Fail the CI job when any invoice violates `EN 16931`, `KoSIT XRechnung 3.0`, or `Peppol BIS 3.0` rules. |
| `api-url` | `https://levelpdf.com` | Stateless zero-retention LevelPDF Edge API origin. |

| Output | Description |
| :--- | :--- |
| `valid` | `"true"` when every matched file is 100% compliant, otherwise `"false"`. |
| `checked-count` | Number of `.xml` and `.pdf` invoice files audited. |
| `error-count` | Total rule violations across all audited files. |
| `badge-markdown` | Ready-to-paste `EN 16931 Verified` Markdown badge snippet. |

---

## Add the `EN 16931` Compliance Badge to Your README

```markdown
[![EN 16931 Verified by LevelPDF.com](https://levelpdf.com/api/v1/badge/en16931.svg)](https://levelpdf.com)
```

---

## Related Zero-Upload Browser Tools & Remote MCP Server

- **[LevelPDF.com Global Studio (26 Free Zero-Upload Tools · 708 Localized Pages)](https://levelpdf.com)**
- **[Free E-Invoice Generator (No Login)](https://levelpdf.com/en/free-e-invoice-generator)** · **[E-Rechnung erstellen kostenlos (DE)](https://levelpdf.com/de/e-rechnung-erstellen-kostenlos)** · **[Générateur Factur-X Gratuit (FR)](https://levelpdf.com/fr/generateur-factur-x-gratuit)**
- **[SAP S/4HANA & Dynamics 365 EN 16931 Test Fixture Generator](https://levelpdf.com/en/sap-dynamics-365-en16931-xrechnung-peppol-test-file-generator)**
- **[EN 16931 Schematron Validator & SHA-256 PDF Audit Certificate](https://levelpdf.com/en/en16931-schematron-validator)**
- **[Zero-Install Streamable-HTTP Remote MCP Endpoint (`https://levelpdf.com/mcp`)](https://levelpdf.com/mcp)**
- **[Official Stdio / Docker MCP Server (`francis-lhj1994/levelpdf-mcp`)](https://github.com/francis-lhj1994/levelpdf-mcp)**

## License

MIT © [LevelPDF.com](https://levelpdf.com)
