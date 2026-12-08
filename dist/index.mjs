#!/usr/bin/env node
/**
 * LevelPDF.com — Official EN 16931 E-Invoice & ISO 19005-3 PDF/A-3b GitHub Action Runner
 * Zero dependencies (pure Node.js 20+ built-ins). Stateless & zero data retention.
 */
import fs from 'node:fs';
import path from 'node:path';

const rawFilesInput = process.env.INPUT_FILES || 'fixtures';
const autoFix = String(process.env['INPUT_AUTO-FIX'] || 'false').toLowerCase() === 'true';
const failOnError = String(process.env['INPUT_FAIL-ON-ERROR'] || 'true').toLowerCase() !== 'false';
const apiUrl = (process.env['INPUT_API-URL'] || 'https://levelpdf.com').replace(/\/+$/, '');

function collectInvoiceFiles(targetPath, acc) {
  if (!fs.existsSync(targetPath)) return;
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    const ext = path.extname(targetPath).toLowerCase();
    if (ext === '.xml' || ext === '.pdf') acc.push(targetPath);
    return;
  }
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.git')) continue;
      collectInvoiceFiles(path.join(targetPath, entry.name), acc);
    }
  }
}

function writeOutput(key, value) {
  const outPath = process.env.GITHUB_OUTPUT;
  const safe = String(value).replace(/\r?\n/g, ' ');
  if (outPath) {
    fs.appendFileSync(outPath, `${key}=${safe}\n`, 'utf8');
  }
}

async function run() {
  const specs = rawFilesInput
    .split(/[\r\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const files = [];
  for (const s of specs) {
    collectInvoiceFiles(path.resolve(process.cwd(), s), files);
  }

  if (files.length === 0) {
    console.log(`::warning::No .xml or .pdf invoice files matched input "${rawFilesInput}".`);
    writeOutput('valid', 'true');
    writeOutput('checked-count', '0');
    writeOutput('error-count', '0');
    writeOutput(
      'badge-markdown',
      '[![EN 16931 Verified by LevelPDF.com](https://levelpdf.com/api/v1/badge/en16931.svg)](https://levelpdf.com)',
    );
    return;
  }

  let totalErrors = 0;
  let allValid = true;
  const rows = [];

  for (const absFile of files) {
    const relFile = path.relative(process.cwd(), absFile).replace(/\\/g, '/');
    const ext = path.extname(absFile).toLowerCase();
    const payload =
      ext === '.pdf'
        ? { pdfBase64: fs.readFileSync(absFile).toString('base64'), autoFix }
        : { xml: fs.readFileSync(absFile, 'utf8'), autoFix };

    const res = await fetch(`${apiUrl}/api/v1/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'levelpdf-einvoice-validator-action/1.0.0',
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok || !data.validation) {
      allValid = false;
      totalErrors += 1;
      const errMsg = data.error || `HTTP ${res.status}`;
      console.log(`::error file=${relFile}::LevelPDF validation failed: ${errMsg}`);
      rows.push({
        file: relFile,
        profile: 'UNREADABLE',
        score: 0,
        errors: 1,
        status: 'FAIL',
        details: errMsg,
      });
      continue;
    }

    const report = data.validation;
    const isFileValid = Boolean(report.valid);
    if (!isFileValid) {
      allValid = false;
      totalErrors += Number(report.errorCount || 1);
      for (const issue of report.issues || []) {
        if (issue.severity === 'ERROR') {
          console.log(
            `::error file=${relFile},title=${issue.code} (${issue.btId || 'EN 16931'})::${issue.title} — ${issue.fixHint || issue.explanation}`,
          );
        }
      }
    } else {
      console.log(
        `✓ ${relFile} — ${report.detectedProfile} (${report.complianceScore}/100, 0 errors)`,
      );
    }

    rows.push({
      file: relFile,
      profile: report.detectedProfile || 'EN16931',
      score: report.complianceScore ?? (isFileValid ? 100 : 0),
      errors: report.errorCount ?? 0,
      status: isFileValid ? 'PASS' : 'FAIL',
      details:
        (report.issues || [])
          .filter((i) => i.severity === 'ERROR')
          .map((i) => `${i.code}`)
          .join(', ') || '100% Compliant',
    });
  }

  const badgeMd =
    '[![EN 16931 Verified by LevelPDF.com](https://levelpdf.com/api/v1/badge/en16931.svg)](https://levelpdf.com)';
  writeOutput('valid', String(allValid));
  writeOutput('checked-count', String(files.length));
  writeOutput('error-count', String(totalErrors));
  writeOutput('badge-markdown', badgeMd);

  if (process.env.GITHUB_STEP_SUMMARY) {
    const tableLines = rows
      .map(
        (r) =>
          `| \`${r.file}\` | \`${r.profile}\` | **${r.score}/100** | ${r.status === 'PASS' ? 'PASS' : 'FAIL'} | ${r.details} |`,
      )
      .join('\n');
    const summaryMd = `## EN 16931 E-Invoice & PDF/A-3b Compliance Report

${badgeMd}

| File | Profile | Score | Status | Rule Audit |
| :--- | :--- | :---: | :---: | :--- |
${tableLines}

> Audited statelessly with **0 bytes retained** by **[LevelPDF.com](https://levelpdf.com)** ([Interactive Viewer & Auto-Fix](https://levelpdf.com/en/en16931-schematron-validator) · [Remote MCP](https://levelpdf.com/mcp)).
`;
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryMd, 'utf8');
  }

  if (!allValid && failOnError) {
    process.exitCode = 1;
  }
}

run().catch((err) => {
  console.log(`::error::Unexpected validator failure: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
