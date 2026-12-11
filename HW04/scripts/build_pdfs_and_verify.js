/**
 * Renders Vietnamese-safe PDFs from HW04 Markdown reports via headless Chrome,
 * runs exhaustive cross-checks (AI Critique 200-300 words, >= 8 .spec.ts Git commits,
 * 9+1+skill HTML report attribution "Run by: 23120233" + ISO timestamp, Static Quality Gate,
 * unmodified SUT verification), exports git_commit_log.txt,
 * and builds the Moodle submission ZIP (23120233_HW04_AI_Automation_<Grade>.zip).
 *
 * Usage:
 *   node HW04/scripts/build_pdfs_and_verify.js
 *   node HW04/scripts/build_pdfs_and_verify.js --zip 085
 */
const fs = require('fs');
const path = require('path');
const { spawnSync, execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const HW04_DIR = path.join(ROOT, 'HW04');
const TMP_PDF_DIR = path.join(HW04_DIR, '_tmp', 'pdf-html');
fs.mkdirSync(TMP_PDF_DIR, { recursive: true });

const STUDENT_ID = '23120233';
const BASE_COMMIT = '85af3ba';

const CHROME = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => fs.existsSync(p));
if (!CHROME) throw new Error('Chrome or Edge executable not found.');

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inlineMd(text, baseDir) {
  let s = text;
  const codes = [];
  const rawCodes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => {
    const idx = codes.length;
    codes.push(`<code>${esc(c)}</code>`);
    rawCodes.push(c);
    return `\u0000CODE${idx}\u0000`;
  });
  s = s.replace(/<br\s*\/?>/gi, '\u0000BR\u0000');

  const embeds = [];
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
    let resolved = src.replace(/\u0000CODE(\d+)\u0000/g, (__, ci) => rawCodes[Number(ci)]);
    if (!/^https?:\/\//i.test(resolved) && !/^file:\/\//i.test(resolved)) {
      const abs = path.resolve(baseDir, resolved);
      resolved = 'file:///' + abs.replace(/\\/g, '/');
    }
    const altPlain = alt.replace(/\u0000CODE(\d+)\u0000/g, (__, ci) => rawCodes[Number(ci)]);
    const captionHtml = esc(alt).replace(/\u0000CODE(\d+)\u0000/g, (__, ci) => codes[Number(ci)]);
    const idx = embeds.length;
    embeds.push(
      `<figure><img src="${resolved}" alt="${esc(altPlain).replace(/"/g, '&quot;')}"/><figcaption>${captionHtml}</figcaption></figure>`
    );
    return `\u0000EMB${idx}\u0000`;
  });

  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const cleanUrl = url.replace(/\u0000CODE(\d+)\u0000/g, (__, ci) => rawCodes[Number(ci)]);
    const idx = embeds.length;
    embeds.push(
      `<a href="${esc(cleanUrl).replace(/"/g, '&quot;')}">${esc(label).replace(/\u0000CODE(\d+)\u0000/g, (__, ci) => codes[Number(ci)])}</a>`
    );
    return `\u0000EMB${idx}\u0000`;
  });

  s = esc(s);
  s = s.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[\s(>])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  s = s.replace(/\u0000BR\u0000/g, '<br/>');
  s = s.replace(/\u0000EMB(\d+)\u0000/g, (_, i) => embeds[Number(i)]);
  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codes[Number(i)]);
  return s;
}

function parseGfmTableRow(row) {
  let s = row.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells = [];
  let cur = '';
  let inCode = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\\' && i + 1 < s.length && s[i + 1] === '|') {
      cur += '|';
      i++;
      continue;
    }
    if (ch === '`') {
      inCode = !inCode;
      cur += ch;
      continue;
    }
    if (ch === '|' && !inCode) {
      cells.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function markdownToHtml(mdText, baseDir, docTitle) {
  const lines = mdText.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (/^\s*<!--.*-->\s*$/.test(line)) {
      i++;
      continue;
    }
    if (line.trim() === '') {
      i++;
      continue;
    }
    if (/^\s*---+\s*$/.test(line)) {
      out.push('<hr/>');
      i++;
      continue;
    }
    const fence = line.match(/^\s*```(\w*)/);
    if (fence) {
      const codeLines = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      out.push(`<pre><code>${esc(codeLines.join('\n'))}</code></pre>`);
      continue;
    }
    const h = line.match(/^(#{1,4})\s+(.+)$/);
    if (h) {
      const lvl = h[1].length;
      out.push(`<h${lvl}>${inlineMd(h[2].trim(), baseDir)}</h${lvl}>`);
      i++;
      continue;
    }
    if (line.startsWith('>')) {
      const bqLines = [];
      while (i < lines.length && lines[i].startsWith('>')) {
        bqLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      out.push(`<blockquote>${bqLines.map((l) => inlineMd(l, baseDir)).join('<br/>')}</blockquote>`);
      continue;
    }
    if (
      line.trim().startsWith('|') &&
      i + 1 < lines.length &&
      /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])
    ) {
      const headers = parseGfmTableRow(line);
      const aligns = parseGfmTableRow(lines[i + 1]).map((a) =>
        a.startsWith(':') && a.endsWith(':') ? 'center' : a.endsWith(':') ? 'right' : 'left'
      );
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(parseGfmTableRow(lines[i]));
        i++;
      }
      const wideCls = headers.length >= 8 ? ' class="wide-table"' : '';
      let tbl = `<table${wideCls}><thead><tr>`;
      headers.forEach((hd, idx) => {
        tbl += `<th style="text-align:${aligns[idx] || 'left'}">${inlineMd(hd, baseDir)}</th>`;
      });
      tbl += '</tr></thead><tbody>';
      for (const r of bodyRows) {
        tbl += '<tr>';
        r.forEach((cell, idx) => {
          const trimmed = cell.trim();
          const isShortBadge =
            /^(VALID|INCOMPLETE|INVALID|Critical|High|Medium|Low|PASS|FAIL|\*\*?(VALID|INCOMPLETE|INVALID|Critical|High|Medium|PASS|FAIL|BUG-HW04-[A-Z0-9-]+)\*\*?|`BUG-HW04-[A-Z0-9-]+`|\[#\d+\]\([^)]+\)|`[a-f0-9]{7}`)$/.test(
              trimmed
            );
          const nowrap = isShortBadge ? 'white-space:nowrap;' : '';
          tbl += `<td style="text-align:${aligns[idx] || 'left'};${nowrap}">${inlineMd(cell, baseDir)}</td>`;
        });
        tbl += '</tr>';
      }
      tbl += '</tbody></table>';
      out.push(tbl);
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      out.push('<ul>' + items.map((it) => `<li>${inlineMd(it, baseDir)}</li>`).join('') + '</ul>');
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const startNum = Number(line.match(/^\s*(\d+)\.\s+/)[1]);
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      const startAttr = startNum > 1 ? ` start="${startNum}"` : '';
      out.push(`<ol${startAttr}>` + items.map((it) => `<li>${inlineMd(it, baseDir)}</li>`).join('') + '</ol>');
      continue;
    }
    if (/^!\[[^\]]*\]\([^)]+\)\s*$/.test(line.trim())) {
      out.push(inlineMd(line.trim(), baseDir));
      i++;
      continue;
    }
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4}\s|>|\s*[-*]\s+|\s*\d+\.\s+|\s*```|\s*---+\s*$|<!--)/.test(lines[i]) &&
      !lines[i].trim().startsWith('|')
    ) {
      pLines.push(lines[i]);
      i++;
    }
    out.push(`<p>${inlineMd(pLines.join(' '), baseDir)}</p>`);
  }

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8"/>
<title>${esc(docTitle)}</title>
<style>
  @page { size: A4; margin: 14mm 14mm 16mm 14mm; }
  body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 10pt; line-height: 1.5; color: #1e293b; margin: 0; }
  h1 { font-size: 17.5pt; color: #1e3a8a; border-bottom: 2.5px solid #1e3a8a; padding-bottom: 6px; margin-top: 0; }
  h2 { font-size: 13pt; color: #1e40af; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 18px; page-break-after: avoid; }
  h3 { font-size: 11.2pt; color: #0f172a; margin-top: 13px; page-break-after: avoid; }
  h4 { font-size: 10.2pt; color: #334155; margin-top: 10px; page-break-after: avoid; }
  p { margin: 6px 0 9px; text-align: justify; }
  ul, ol { margin: 6px 0 10px; padding-left: 22px; }
  li { margin: 3px 0; }
  blockquote { margin: 10px 0; padding: 10px 14px; background: #eff6ff; border-left: 4px solid #2563eb; color: #1e293b; border-radius: 0 6px 6px 0; }
  code { font-family: Consolas, 'Courier New', monospace; font-size: 8.5pt; background: #f1f5f9; padding: 1px 4px; border-radius: 3px; color: #0f172a; word-break: normal; overflow-wrap: break-word; }
  pre { background: #0f172a; color: #e2e8f0; padding: 10px 12px; border-radius: 6px; font-size: 7.6pt; line-height: 1.4; white-space: pre-wrap; overflow-wrap: anywhere; overflow: visible; page-break-inside: auto; }
  pre code { background: transparent; color: inherit; padding: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; font-size: 8.2pt; table-layout: auto; }
  table.wide-table { font-size: 7.4pt; }
  table.wide-table th, table.wide-table td { padding: 4px 4.5px; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; }
  th { background: #1e3a8a; color: #ffffff; padding: 5.5px 6px; border: 1px solid #1e3a8a; font-weight: 600; }
  th code { background: rgba(255,255,255,0.18); color: #ffffff; }
  td { padding: 5px 6px; border: 1px solid #cbd5e1; vertical-align: top; overflow-wrap: break-word; }
  tbody tr:nth-child(even) { background: #f8fafc; }
  a { color: #1d4ed8; text-decoration: none; overflow-wrap: anywhere; }
  hr { border: none; border-top: 1px solid #cbd5e1; margin: 14px 0; }
  figure { margin: 12px 0; text-align: center; page-break-inside: avoid; }
  figure img { max-width: 100%; max-height: 200mm; border: 1px solid #cbd5e1; border-radius: 6px; box-shadow: 0 2px 8px rgba(15,23,42,0.1); }
  figcaption { font-size: 8.6pt; color: #475569; margin-top: 4px; font-style: italic; }
</style>
</head>
<body>
${out.join('\n')}
</body>
</html>`;
}

function renderPdf(mdRelPath) {
  const absMd = path.join(ROOT, mdRelPath);
  const absPdf = absMd.replace(/\.md$/i, '.pdf');
  const mdText = fs.readFileSync(absMd, 'utf8');
  const html = markdownToHtml(mdText, path.dirname(absMd), path.basename(absMd, '.md'));
  const tmpHtml = path.join(TMP_PDF_DIR, path.basename(absMd, '.md') + '.html');
  fs.writeFileSync(tmpHtml, html, 'utf8');
  const r = spawnSync(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      `--print-to-pdf=${absPdf}`,
      'file:///' + tmpHtml.replace(/\\/g, '/'),
    ],
    { encoding: 'utf8', timeout: 60000 }
  );
  if (!fs.existsSync(absPdf) || fs.statSync(absPdf).size < 1000) {
    throw new Error(`Failed rendering PDF ${absPdf}: ${r.stderr}`);
  }
  const head = fs.readFileSync(absPdf).subarray(0, 5).toString('ascii');
  if (head !== '%PDF-') throw new Error(`Invalid PDF header in ${absPdf}`);
  return { pdf: path.relative(ROOT, absPdf), bytes: fs.statSync(absPdf).size };
}

function exportGitLog() {
  const specCommits = execSync(`git log ${BASE_COMMIT}..HEAD --oneline -- "*.spec.ts"`, {
    cwd: ROOT,
    encoding: 'utf8',
  })
    .trim()
    .split(/\r?\n/)
    .filter(Boolean);

  const fullLog = execSync(
    `git log ${BASE_COMMIT}..HEAD --stat --date=iso --pretty=format:"================================================================================%nCommit: %H%nAuthor: %an <%ae>%nDate:   %ad%nTitle:  %s%n"`,
    { cwd: ROOT, encoding: 'utf8' }
  );

  const header = [
    `HW04 – Automation Testing (${STUDENT_ID}) — Git Commit Log`,
    `Repository : https://github.com/denny188/CSC13003-eshop`,
    `Branch     : hw04-23120233`,
    `Base Commit: ${BASE_COMMIT}`,
    `Generated  : ${new Date().toISOString()}`,
    `Commits modifying test scripts (*.spec.ts): ${specCommits.length} (minimum required by §12: 8)`,
    ``,
    `--- Summary of *.spec.ts Commits ---`,
    ...specCommits.map((l, idx) => `${String(idx + 1).padStart(2, '0')}. ${l}`),
    ``,
    `--- Full Detailed Commit History ---`,
    ``,
  ].join('\n');

  fs.writeFileSync(path.join(HW04_DIR, 'git_commit_log.txt'), header + fullLog + '\n', 'utf8');
  return specCommits.length;
}

function verifyAll() {
  const failures = [];
  const check = (cond, msg) => {
    if (!cond) {
      failures.push(msg);
      console.error('  [FAIL]', msg);
    } else {
      console.log('  [PASS]', msg);
    }
  };

  console.log('\n=== HW04 Automated Verification & Cross-Checks ===');

  // 1. Export & check Git commits
  const specCommitCount = exportGitLog();
  check(specCommitCount >= 8, `Git commits modifying *.spec.ts = ${specCommitCount} (>= 8 required)`);

  // 2. Unmodified SUT check (ignore runtime sqlite lock/mod if backend running, warn separately)
  const sutCodeDiff = execSync(
    `git diff ${BASE_COMMIT} -- backend/server.js backend/database.js backend/package.json frontend-web frontend-admin`,
    { cwd: ROOT, encoding: 'utf8' }
  ).trim();
  check(sutCodeDiff === '', 'SUT source code (backend, frontend-web, frontend-admin) is 100% unmodified');

  // 3. AI Critique word count (200-300 words)
  const critPath = path.join(HW04_DIR, 'AI_Critique.md');
  const critRaw = fs.readFileSync(critPath, 'utf8');
  const match = critRaw.match(/<!-- CRITIQUE_BODY_START -->([\s\S]*?)<!-- CRITIQUE_BODY_END -->/);
  const critBody = (match ? match[1] : critRaw).replace(/[#>*`[\]()]/g, ' ').trim();
  const wordCount = critBody.split(/\s+/).filter(Boolean).length;
  check(wordCount >= 200 && wordCount <= 300, `AI Critique word count = ${wordCount} words (strictly within 200-300)`);

  // 4. AI Audit mandatory declaration
  const auditRaw = fs.readFileSync(path.join(HW04_DIR, 'ai-audit', 'AI_Audit_Report.md'), 'utf8');
  check(
    auditRaw.includes('I use AI tools for the following tasks,'),
    'AI Audit Report contains mandatory §9 declaration'
  );

  // 5. All 9+1+skill HTML reports exist with Run by: 23120233 + ISO timestamp
  const requiredRuns = [
    'fr03-chromium', 'fr03-firefox', 'fr03-webkit',
    'fr10-chromium', 'fr10-firefox', 'fr10-webkit',
    'fr15-chromium', 'fr15-firefox', 'fr15-webkit',
    'full-suite',
    'fr14-chromium', 'fr14-firefox', 'fr14-webkit', 'fr14-skill-demo',
  ];
  const isoRegex = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z/;
  for (const runId of requiredRuns) {
    const idxPath = path.join(HW04_DIR, 'reports', 'html', runId, 'index.html');
    const exists = fs.existsSync(idxPath);
    const content = exists ? fs.readFileSync(idxPath, 'utf8') : '';
    check(
      exists && content.includes(`Run by: ${STUDENT_ID}`) && isoRegex.test(content),
      `HTML report '${runId}' exists with 'Run by: ${STUDENT_ID}' + ISO timestamp`
    );
  }

  // 6. Agent Skill Static Quality Gate
  const qgRes = spawnSync(
    'node',
    [
      path.join(ROOT, '.agent', 'skills', 'hw04-web-automation-generator', 'scripts', 'generate_web_suite.mjs'),
      '--audit-dir',
      path.join(HW04_DIR, 'automation'),
      '--student-id',
      STUDENT_ID,
    ],
    { encoding: 'utf8' }
  );
  check(qgRes.status === 0, 'Agent Skill Static Quality Gate (QG-01..QG-06) passed for all 4 suites');

  // 7. Cross-browser consistency check
  const matrixPath = path.join(HW04_DIR, 'reports', 'json', 'matrix-summary.json');
  if (fs.existsSync(matrixPath)) {
    const matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));
    for (const prefix of ['fr03', 'fr10', 'fr15']) {
      const runs = ['chromium', 'firefox', 'webkit'].map((b) =>
        matrix.runs.find((r) => r.id === `${prefix}-${b}`)
      );
      const consistent =
        runs.every(Boolean) &&
        runs.every((r) => r.total === runs[0].total && r.passed === runs[0].passed && r.failed === runs[0].failed);
      check(
        consistent,
        `${prefix.toUpperCase()} cross-browser consistency: Chromium/Firefox/WebKit = ${runs[0]?.passed}/${runs[0]?.total} passed, ${runs[0]?.failed} failed`
      );
    }
  } else {
    check(false, 'matrix-summary.json exists');
  }

  if (failures.length > 0) {
    throw new Error(`Verification failed with ${failures.length} error(s):\n- ${failures.join('\n- ')}`);
  }
}

function buildSubmissionZip(gradeStr) {
  const padded = String(gradeStr).padStart(3, '0');
  const zipName = `${STUDENT_ID}_HW04_AI_Automation_${padded}.zip`;
  const zipPath = path.join(ROOT, zipName);
  const stageDir = path.join(HW04_DIR, '_tmp', `stage_${padded}`);
  fs.rmSync(stageDir, { recursive: true, force: true });
  fs.rmSync(zipPath, { force: true });
  fs.mkdirSync(stageDir, { recursive: true });

  const copyFiltered = (src, dest) => {
    const stat = fs.statSync(src);
    if (stat.isDirectory()) {
      const base = path.basename(src);
      if (['node_modules', 'test-results', 'blob-report', '_tmp'].includes(base)) return;
      fs.mkdirSync(dest, { recursive: true });
      for (const entry of fs.readdirSync(src)) {
        copyFiltered(path.join(src, entry), path.join(dest, entry));
      }
    } else {
      if (src.endsWith('.zip')) return;
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
    }
  };

  // Copy HW04 contents into root of ZIP + include Agent Skill directory
  copyFiltered(HW04_DIR, stageDir);
  copyFiltered(
    path.join(ROOT, '.agent', 'skills', 'hw04-web-automation-generator'),
    path.join(stageDir, 'agent-skill', 'hw04-web-automation-generator')
  );

  // Use PowerShell Compress-Archive cleanly
  const psCmd = `Compress-Archive -Path "${stageDir}\\*" -DestinationPath "${zipPath}" -Force`;
  const res = spawnSync('powershell', ['-NoProfile', '-Command', psCmd], { encoding: 'utf8' });
  if (res.status !== 0 || !fs.existsSync(zipPath)) {
    throw new Error(`ZIP creation failed: ${res.stderr}`);
  }
  const sizeMb = (fs.statSync(zipPath).size / (1024 * 1024)).toFixed(2);
  console.log(`\n[ZIP] Created ${zipName} (${sizeMb} MB)`);
  fs.rmSync(stageDir, { recursive: true, force: true });
  return { zipName, sizeMb };
}

function main() {
  const mdDocs = [
    'HW04/README.md',
    'HW04/HW04_Main_Report.md',
    'HW04/ai-audit/AI_Audit_Report.md',
    'HW04/AI_Critique.md',
    'HW04/bugs/BUG_SUMMARY.md',
    'HW04/agent-skill/design.md',
  ];

  console.log('=== Rendering Vietnamese-Safe PDFs via Headless Chrome ===');
  for (const rel of mdDocs) {
    if (fs.existsSync(path.join(ROOT, rel))) {
      const info = renderPdf(rel);
      console.log(`  [PDF] ${info.pdf} (${(info.bytes / 1024).toFixed(1)} KB)`);
    } else {
      console.warn(`  [SKIP] Missing ${rel}`);
    }
  }

  verifyAll();

  const zipIdx = process.argv.indexOf('--zip');
  if (zipIdx !== -1 && process.argv[zipIdx + 1]) {
    buildSubmissionZip(process.argv[zipIdx + 1]);
  }
  console.log('\n[DONE] All HW04 PDFs rendered and verification checks passed!');
}

main();
