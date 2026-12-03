/**
 * Renders Vietnamese-safe PDFs from HW06 Markdown reports via headless Chrome,
 * runs exhaustive cross-checks (word counts, 100% numeric consistency across Newman/Excel/MD,
 * X-Student-Id attribution, unpatched SUT check), exports git_commit_log.txt,
 * and optionally builds the Moodle submission ZIP (< 20 MB).
 *
 * Usage:
 *   node HW06/scripts/build_pdfs_and_verify.js
 *   node HW06/scripts/build_pdfs_and_verify.js --zip 096
 */
const fs = require("fs");
const path = require("path");
const { spawnSync, execSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const HW06_DIR = path.join(ROOT, "HW06");
const TMP_PDF_DIR = path.join(HW06_DIR, "_tmp", "pdf-html");
fs.mkdirSync(TMP_PDF_DIR, { recursive: true });

const CHROME = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => fs.existsSync(p));
if (!CHROME) throw new Error("Chrome or Edge executable not found.");

// 1. Auto-inject Postman Desktop screenshots into HW06_Main_Report.md if user placed them
function syncPostmanDesktopScreenshots() {
  const postmanEvDir = path.join(HW06_DIR, "evidence", "postman");
  if (!fs.existsSync(postmanEvDir)) return [];
  const expected = [
    { file: "postman-console-x-student-id.png", label: "Postman Console hiển thị header `X-Student-Id: 23120233` từ Pre-request Script (`GET http://localhost:3000/api/products`)" },
    { file: "postman-workspace.png", label: "Postman Workspace `HW06-EShop-API-23120233`, Collections (`135 TCs` + `DataDriven`) và Environment `EShop_Local`" },
    { file: "postman-mock-server.png", label: "Postman Mock Server (`https://55337d59-3132-4ec6-9bc0-b7a0245acbae.mock.pstmn.io/api/products` → `200 OK`)" },
    { file: "postman-monitor.png", label: "Postman Monitor `EShop-HW06-Monitor-23120233` chạy trên Cloud US (East) kèm cảnh báo Unhealthy cho các bước stateful trên Mock tĩnh" },
  ];
  const found = expected.filter((e) => fs.existsSync(path.join(postmanEvDir, e.file)));
  if (found.length === 0) return [];
  const mainReportPath = path.join(HW06_DIR, "HW06_Main_Report.md");
  let md = fs.readFileSync(mainReportPath, "utf8");
  const block = found
    .map((f) => `#### ${f.label}\n\n![${f.label}](evidence/postman/${f.file})`)
    .join("\n\n");
  md = md.replace(
    /<!-- POSTMAN_DESKTOP_EVIDENCE_START -->[\s\S]*?<!-- POSTMAN_DESKTOP_EVIDENCE_END -->/,
    `<!-- POSTMAN_DESKTOP_EVIDENCE_START -->\n${block}\n<!-- POSTMAN_DESKTOP_EVIDENCE_END -->`
  );
  fs.writeFileSync(mainReportPath, md, "utf8");
  return found.map((f) => f.file);
}

// 2. Clean Markdown -> HTML converter (supports GFM tables, images, code fences, blockquotes, lists)
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function inlineMd(text, baseDir) {
  let s = text;
  // Extract inline code first so markdown chars inside backticks aren't mangled
  const codes = [];
  const rawCodes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => {
    const idx = codes.length;
    codes.push(`<code>${esc(c)}</code>`);
    rawCodes.push(c);
    return `\u0000CODE${idx}\u0000`;
  });
  // Preserve explicit <br> / <br/> tags, then HTML-escape everything else so literals like <script> or <img onerror> never parse as HTML!
  s = s.replace(/<br\s*\/?>/gi, "\u0000BR\u0000");
  // Extract images & links before escaping so URLs stay clean
  const embeds = [];
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
    let resolved = src.replace(/\u0000CODE(\d+)\u0000/g, (__, ci) => rawCodes[Number(ci)]);
    if (!/^https?:\/\//i.test(resolved) && !/^file:\/\//i.test(resolved)) {
      const abs = path.resolve(baseDir, resolved);
      resolved = "file:///" + abs.replace(/\\/g, "/");
    }
    const altPlain = alt.replace(/\u0000CODE(\d+)\u0000/g, (__, ci) => rawCodes[Number(ci)]);
    const captionHtml = esc(alt).replace(/\u0000CODE(\d+)\u0000/g, (__, ci) => codes[Number(ci)]);
    const idx = embeds.length;
    embeds.push(
      `<figure><img src="${resolved}" alt="${esc(altPlain).replace(/"/g, "&quot;")}"/><figcaption>${captionHtml}</figcaption></figure>`
    );
    return `\u0000EMB${idx}\u0000`;
  });
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const cleanUrl = url.replace(/\u0000CODE(\d+)\u0000/g, (__, ci) => rawCodes[Number(ci)]);
    const idx = embeds.length;
    embeds.push(
      `<a href="${esc(cleanUrl).replace(/"/g, "&quot;")}">${esc(label).replace(/\u0000CODE(\d+)\u0000/g, (__, ci) => codes[Number(ci)])}</a>`
    );
    return `\u0000EMB${idx}\u0000`;
  });
  s = esc(s);
  // Bold + italic
  s = s.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[\s(>])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  // Restore line breaks, embeds, and inline code
  s = s.replace(/\u0000BR\u0000/g, "<br/>");
  s = s.replace(/\u0000EMB(\d+)\u0000/g, (_, i) => embeds[Number(i)]);
  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codes[Number(i)]);
  return s;
}

function parseGfmTableRow(row) {
  let s = row.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells = [];
  let cur = "";
  let inCode = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "\\" && i + 1 < s.length && s[i + 1] === "|") {
      cur += "|";
      i++;
      continue;
    }
    if (ch === "`") {
      inCode = !inCode;
      cur += ch;
      continue;
    }
    if (ch === "|" && !inCode) {
      cells.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function markdownToHtml(mdText, baseDir, docTitle) {
  const lines = mdText.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Strip HTML comments
    if (/^\s*<!--.*-->\s*$/.test(line)) {
      i++;
      continue;
    }

    // Blank line
    if (line.trim() === "") {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^\s*---+\s*$/.test(line)) {
      out.push("<hr/>");
      i++;
      continue;
    }

    // Fenced code block
    const fence = line.match(/^\s*```(\w*)/);
    if (fence) {
      const codeLines = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      out.push(`<pre><code>${esc(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    // Headings
    const h = line.match(/^(#{1,4})\s+(.+)$/);
    if (h) {
      const lvl = h[1].length;
      out.push(`<h${lvl}>${inlineMd(h[2].trim(), baseDir)}</h${lvl}>`);
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith(">")) {
      const bqLines = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        bqLines.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${bqLines.map((l) => inlineMd(l, baseDir)).join("<br/>")}</blockquote>`);
      continue;
    }

    // GFM Table
    if (line.trim().startsWith("|") && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const headers = parseGfmTableRow(line);
      const aligns = parseGfmTableRow(lines[i + 1]).map((a) =>
        a.startsWith(":") && a.endsWith(":") ? "center" : a.endsWith(":") ? "right" : "left"
      );
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        bodyRows.push(parseGfmTableRow(lines[i]));
        i++;
      }
      const wideCls = headers.length >= 9 ? ' class="wide-table"' : "";
      let tbl = `<table${wideCls}><thead><tr>`;
      headers.forEach((hd, idx) => {
        tbl += `<th style="text-align:${aligns[idx] || "left"}">${inlineMd(hd, baseDir)}</th>`;
      });
      tbl += "</tr></thead><tbody>";
      for (const r of bodyRows) {
        tbl += "<tr>";
        r.forEach((cell, idx) => {
          const trimmed = cell.trim();
          const isShortBadge =
            /^(VALID|INCOMPLETE|INVALID|Critical|High|Medium|PASS|FAIL|\*\*?(VALID|INCOMPLETE|INVALID|Critical|High|Medium|BUG-API-\d+)\*\*?|`BUG-API-\d+`|\[#\d+\]\([^)]+\)|\[BUG-API-\d+\.md\]\([^)]+\)|\[Run #\d+\]\([^)]+\)|\[Commit [a-f0-9]+\]\([^)]+\)|`[a-f0-9]{7}`)$/.test(
              trimmed
            );
          const nowrap = isShortBadge ? "white-space:nowrap;" : "";
          tbl += `<td style="text-align:${aligns[idx] || "left"};${nowrap}">${inlineMd(cell, baseDir)}</td>`;
        });
        tbl += "</tr>";
      }
      tbl += "</tbody></table>";
      out.push(tbl);
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      out.push("<ul>" + items.map((it) => `<li>${inlineMd(it, baseDir)}</li>`).join("") + "</ul>");
      continue;
    }

    // Ordered list (preserving start number across interrupted nested bullets)
    if (/^\s*\d+\.\s+/.test(line)) {
      const startNum = Number(line.match(/^\s*(\d+)\.\s+/)[1]);
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      const startAttr = startNum > 1 ? ` start="${startNum}"` : "";
      out.push(`<ol${startAttr}>` + items.map((it) => `<li>${inlineMd(it, baseDir)}</li>`).join("") + "</ol>");
      continue;
    }

    // Standalone image line
    if (/^!\[[^\]]*\]\([^)]+\)\s*$/.test(line.trim())) {
      out.push(inlineMd(line.trim(), baseDir));
      i++;
      continue;
    }

    // Paragraph
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,4}\s|>|\s*[-*]\s+|\s*\d+\.\s+|\s*```|\s*---+\s*$|<!--)/.test(lines[i]) &&
      !lines[i].trim().startsWith("|")
    ) {
      pLines.push(lines[i]);
      i++;
    }
    out.push(`<p>${inlineMd(pLines.join(" "), baseDir)}</p>`);
  }

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8"/>
<title>${esc(docTitle)}</title>
<style>
  @page { size: A4; margin: 14mm 14mm 16mm 14mm; }
  body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 10.2pt; line-height: 1.5; color: #1e293b; margin: 0; }
  h1 { font-size: 18pt; color: #1e3a8a; border-bottom: 2.5px solid #1e3a8a; padding-bottom: 6px; margin-top: 0; }
  h2 { font-size: 13.5pt; color: #1e40af; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 18px; page-break-after: avoid; }
  h3 { font-size: 11.5pt; color: #0f172a; margin-top: 13px; page-break-after: avoid; }
  h4 { font-size: 10.5pt; color: #334155; margin-top: 10px; page-break-after: avoid; }
  p { margin: 6px 0 9px; text-align: justify; }
  ul, ol { margin: 6px 0 10px; padding-left: 22px; }
  li { margin: 3px 0; }
  blockquote { margin: 10px 0; padding: 10px 14px; background: #eff6ff; border-left: 4px solid #2563eb; color: #1e293b; border-radius: 0 6px 6px 0; }
  code { font-family: Consolas, 'Courier New', monospace; font-size: 8.6pt; background: #f1f5f9; padding: 1px 4px; border-radius: 3px; color: #0f172a; word-break: normal; overflow-wrap: break-word; }
  pre { background: #0f172a; color: #e2e8f0; padding: 10px 12px; border-radius: 6px; font-size: 7.7pt; line-height: 1.4; white-space: pre-wrap; overflow-wrap: anywhere; overflow: visible; page-break-inside: auto; }
  pre code { background: transparent; color: inherit; padding: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; font-size: 8.2pt; table-layout: auto; }
  table.wide-table { font-size: 7.4pt; }
  table.wide-table th, table.wide-table td { padding: 4px 4.5px; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; }
  th { background: #1e3a8a; color: #ffffff; padding: 5.5px 6px; border: 1px solid #1e3a8a; font-weight: 600; word-break: normal; overflow-wrap: break-word; }
  th code { background: rgba(255,255,255,0.18); color: #ffffff; }
  td { padding: 5px 6px; border: 1px solid #cbd5e1; vertical-align: top; word-break: normal; overflow-wrap: break-word; }
  tbody tr:nth-child(even) { background: #f8fafc; }
  a { color: #1d4ed8; text-decoration: none; word-break: normal; overflow-wrap: anywhere; }
  hr { border: none; border-top: 1px solid #cbd5e1; margin: 14px 0; }
  figure { margin: 12px 0; text-align: center; page-break-inside: avoid; }
  figure img { max-width: 100%; max-height: 215mm; border: 1px solid #cbd5e1; border-radius: 6px; box-shadow: 0 2px 8px rgba(15,23,42,0.1); }
  figcaption { font-size: 8.8pt; color: #475569; margin-top: 4px; font-style: italic; }
</style>
</head>
<body>
${out.join("\n")}
</body>
</html>`;
}

function renderPdf(mdRelPath) {
  const absMd = path.join(ROOT, mdRelPath);
  const absPdf = absMd.replace(/\.md$/i, ".pdf");
  const mdText = fs.readFileSync(absMd, "utf8");
  const html = markdownToHtml(mdText, path.dirname(absMd), path.basename(absMd, ".md"));
  const tmpHtml = path.join(TMP_PDF_DIR, path.basename(absMd, ".md") + ".html");
  fs.writeFileSync(tmpHtml, html, "utf8");
  const r = spawnSync(
    CHROME,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--no-pdf-header-footer",
      `--print-to-pdf=${absPdf}`,
      "file:///" + tmpHtml.replace(/\\/g, "/"),
    ],
    { encoding: "utf8", timeout: 60000 }
  );
  if (!fs.existsSync(absPdf) || fs.statSync(absPdf).size < 1000) {
    throw new Error(`Failed rendering PDF ${absPdf}: ${r.stderr}`);
  }
  const head = fs.readFileSync(absPdf).subarray(0, 5).toString("ascii");
  if (head !== "%PDF-") throw new Error(`Invalid PDF header in ${absPdf}`);
  return { pdf: path.relative(ROOT, absPdf), bytes: fs.statSync(absPdf).size };
}

// 3. Run verification checks
function verifyAll() {
  const failures = [];
  const check = (cond, msg) => {
    if (!cond) failures.push(msg);
    else console.log("  [PASS]", msg);
  };

  console.log("\n=== Running Automated Cross-Checks ===");
  // A. Word counts
  const critRaw = fs.readFileSync(path.join(HW06_DIR, "AI_Critique.md"), "utf8");
  const critBody = critRaw.match(/<!-- CRITIQUE_BODY_START -->([\s\S]*?)<!-- CRITIQUE_BODY_END -->/)[1].trim();
  const critWords = critBody.split(/\s+/).length;
  check(critWords >= 200 && critWords <= 300, `AI_Critique word count = ${critWords} (strictly in [200, 300])`);

  const audRaw = fs.readFileSync(path.join(HW06_DIR, "ai-audit", "AI_Audit_Report.md"), "utf8");
  const concBody = audRaw.match(/<!-- WORD_COUNT_TARGET: 80-150 -->([\s\S]*?)<!-- END_CONCLUSION -->/)[1].trim();
  const concWords = concBody.split(/\s+/).length;
  check(concWords >= 80 && concWords <= 150, `AI-02 Conclusion word count = ${concWords} (strictly in [80, 150])`);

  // B. Newman compact stats & 100% X-Student-Id
  const compact = JSON.parse(fs.readFileSync(path.join(HW06_DIR, "newman", "newman-results-compact.json"), "utf8"));
  const missingStu = compact.executions.filter(
    (e) => !(e.request.headers || []).some((h) => h.key.toLowerCase() === "x-student-id" && h.value === "23120233")
  );
  check(missingStu.length === 0, `X-Student-Id: 23120233 present on ${compact.executions.length}/${compact.executions.length} Newman requests`);

  const byTc = new Map();
  for (const e of compact.executions) {
    if (e.item.name.startsWith("[SETUP]")) continue;
    const tcId = e.item.name.split(" | ")[0];
    if (!byTc.has(tcId)) byTc.set(tcId, []);
    byTc.get(tcId).push(e);
  }
  let passCnt = 0;
  let failCnt = 0;
  for (const execs of byTc.values()) {
    if (execs.some((e) => (e.assertions || []).some((a) => !a.passed))) failCnt++;
    else passCnt++;
  }
  check(byTc.size === 135 && passCnt === 77 && failCnt === 58, `Newman unique TC counts exact: Total=${byTc.size}, Pass=${passCnt}, Fail=${failCnt}`);

  // C. Cross-check Excel Summary cells via .venv Python
  const venvPy = path.join(ROOT, ".venv", "Scripts", "python.exe");
  if (fs.existsSync(venvPy)) {
    const pyOut = execSync(
      `"${venvPy}" -c "import openpyxl; wb=openpyxl.load_workbook('HW06/HW06_API_TestCases_23120233.xlsx'); ws=wb['Summary']; r=[ws.cell(8,c).value for c in range(4,14)]; print(','.join(map(str,r)))"`,
      { cwd: ROOT, encoding: "utf8" }
    ).trim();
    const nums = pyOut.split(",").map(Number);
    const expectedNums = [114, 82, 25, 7, 21, 135, 77, 58, 57, 14];
    const okExcel = nums.length === expectedNums.length && nums.every((n, idx) => n === expectedNums[idx]);
    check(okExcel, `Excel Summary TOTAL row matches 100%: [${pyOut}]`);
  }

  // D. Cross-check Main Report & README contain exact synchronized totals
  const mainMd = fs.readFileSync(path.join(HW06_DIR, "HW06_Main_Report.md"), "utf8");
  const readmeMd = fs.readFileSync(path.join(HW06_DIR, "README.md"), "utf8");
  for (const [label, txt] of [["HW06_Main_Report.md", mainMd], ["HW06/README.md", readmeMd]]) {
    const ok = ["114", "21", "135", "77", "58", "14", "23120233", "505218c", "2778cfa"].every((tok) => txt.includes(tok));
    check(ok, `${label} contains all synchronized figures & CI commit SHAs`);
  }

  // E. Original SUT untouched & BUG_SUMMARY integrity
  const sutDiff = execSync("git diff 85af3ba -- backend/server.js", { cwd: ROOT, encoding: "utf8" }).trim();
  check(sutDiff === "", "backend/server.js is 100% identical to original unpatched SUT (85af3ba)");

  const bugSummaryMd = fs.readFileSync(path.join(HW06_DIR, "bugs", "BUG_SUMMARY.md"), "utf8");
  check(!bugSummaryMd.includes("undefined"), "BUG_SUMMARY.md has zero 'undefined' GitHub issue placeholders");
  check(["#41", "#42", "#43", "#44", "#45", "#46", "#47", "#48", "#49", "#50", "#51", "#52", "#53", "#54"].every((n) => bugSummaryMd.includes(`[${n}]`)), "BUG_SUMMARY.md links all 14 GitHub Issues [#41]..[#54]");

  // F. Exact AI_Critique sync with Main Report
  check(mainMd.includes(critBody), "HW06_Main_Report.md embeds the exact verbatim AI_Critique body");

  // G. Check generated HTMLs have zero raw placeholder leaks
  for (const hf of fs.readdirSync(TMP_PDF_DIR)) {
    if (!hf.endsWith(".html")) continue;
    const htxt = fs.readFileSync(path.join(TMP_PDF_DIR, hf), "utf8");
    check(!htxt.includes("\u0000CODE") && !htxt.includes("\u0000EMB") && !htxt.includes("\u0000BR"), `Rendered HTML ${hf} has zero leaked placeholder tokens`);
  }

  // H. OpenAPI 3.0.3 strict exclusiveMinimum boolean check & Agent Skill demo skeleton integrity
  const oaTxt = fs.readFileSync(path.join(HW06_DIR, "openapi", "eshop-openapi.yaml"), "utf8");
  check(!/exclusiveMinimum:\s*\d/.test(oaTxt) && !/exclusiveMaximum:\s*\d/.test(oaTxt), "eshop-openapi.yaml uses strict OpenAPI 3.0.3 boolean exclusiveMinimum/exclusiveMaximum");
  const demoSk = JSON.parse(fs.readFileSync(path.join(HW06_DIR, "agent-skill", "demo_output", "postman_skeleton.json"), "utf8"));
  const badDemo = demoSk.item.filter((it) => {
    const hdrs = (it.request.header || []).map((h) => h.key.toLowerCase());
    return !it.request.body || !hdrs.includes("content-type");
  });
  check(badDemo.length === 0, `Agent Skill demo postman_skeleton.json has 0 missing Content-Type/body issues (${demoSk.item.length}/${demoSk.item.length} clean)`);

  if (failures.length > 0) {
    console.error("\nVERIFICATION FAILED:\n - " + failures.join("\n - "));
    process.exit(1);
  }
  console.log("=== ALL AUTOMATED VERIFICATION CHECKS PASSED ===\n");
}

// 4. Optional Moodle ZIP builder (< 20 MB)
function buildMoodleZip(gradeArg) {
  const grade = String(gradeArg).padStart(3, "0");
  if (!/^\d{3}$/.test(grade) || Number(grade) > 100) {
    throw new Error(`SelfAssessedGrade must be a 3-digit number in [000, 100], got: ${gradeArg}`);
  }
  const zipName = `23120233_HW06_AI_API_${grade}.zip`;
  const zipPath = path.join(ROOT, zipName);
  const stageDir = path.join(HW06_DIR, "_tmp", "zip-stage");
  fs.rmSync(stageDir, { recursive: true, force: true });
  fs.mkdirSync(stageDir, { recursive: true });

  // Copy required deliverables cleanly (excluding _tmp, vendor dirs, __pycache__, *.pyc)
  const copyDir = (src, dst) => {
    fs.mkdirSync(dst, { recursive: true });
    for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
      if (ent.name === "_tmp" || ent.name === "node_modules" || ent.name === ".venv" || ent.name === "__pycache__" || ent.name.endsWith(".pyc")) continue;
      const s = path.join(src, ent.name);
      const d = path.join(dst, ent.name);
      if (ent.isDirectory()) copyDir(s, d);
      else fs.copyFileSync(s, d);
    }
  };

  copyDir(HW06_DIR, path.join(stageDir, "HW06"));
  // Also place README.md at ZIP root per §14
  fs.copyFileSync(path.join(HW06_DIR, "README.md"), path.join(stageDir, "README.md"));
  fs.copyFileSync(path.join(HW06_DIR, "README.pdf"), path.join(stageDir, "README.pdf"));
  // Include CI workflow & reusable Agent Skill
  fs.mkdirSync(path.join(stageDir, ".github", "workflows"), { recursive: true });
  fs.copyFileSync(
    path.join(ROOT, ".github", "workflows", "api-tests.yml"),
    path.join(stageDir, ".github", "workflows", "api-tests.yml")
  );
  copyDir(
    path.join(ROOT, ".agent", "skills", "hw06-api-test-generator"),
    path.join(stageDir, ".agent", "skills", "hw06-api-test-generator")
  );
  fs.copyFileSync(
    path.join(ROOT, ".agent", "hw06-config.json"),
    path.join(stageDir, ".agent", "hw06-config.json")
  );

  // Create ZIP with Python zipfile (deflate level 9 for compact size)
  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
  const venvPy = path.join(ROOT, ".venv", "Scripts", "python.exe");
  const pyBin = fs.existsSync(venvPy) ? `"${venvPy}"` : "python";
  execSync(
    `${pyBin} -c "import zipfile, pathlib; root=pathlib.Path(r'${stageDir}'); z=zipfile.ZipFile(r'${zipPath}','w',zipfile.ZIP_DEFLATED,compresslevel=9); [z.write(p, p.relative_to(root).as_posix()) for p in sorted(root.rglob('*')) if p.is_file()]; z.close()"`,
    { cwd: ROOT }
  );
  const szBytes = fs.statSync(zipPath).size;
  const szMb = (szBytes / (1024 * 1024)).toFixed(2);
  fs.rmSync(stageDir, { recursive: true, force: true });
  console.log(`Built Moodle ZIP: ${zipName} (${szMb} MB / 20.00 MB limit)`);
  if (szBytes >= 20 * 1024 * 1024) {
    throw new Error(`ZIP exceeds 20 MB Moodle limit: ${szMb} MB`);
  }
}

// MAIN
const injectedPostman = syncPostmanDesktopScreenshots();
console.log("Postman Desktop screenshots detected:", injectedPostman.length ? injectedPostman.join(", ") : "None yet (awaiting manual Postman Desktop checkpoint)");

const docs = [
  "HW06/HW06_Main_Report.md",
  "HW06/ai-audit/AI_Audit_Report.md",
  "HW06/AI_Critique.md",
  "HW06/cicd/CI_CD_Report.md",
  "HW06/bugs/BUG_SUMMARY.md",
  "HW06/README.md",
];
console.log("=== Rendering PDFs ===");
for (const d of docs) {
  const res = renderPdf(d);
  console.log(`  [PDF] ${res.pdf} (${(res.bytes / 1024).toFixed(1)} KB)`);
}

// Export git commit log
const gitLog = execSync("git log --stat --decorate", { cwd: ROOT, encoding: "utf8" });
fs.writeFileSync(path.join(HW06_DIR, "git_commit_log.txt"), gitLog, "utf8");
console.log("Exported HW06/git_commit_log.txt");

verifyAll();

const zipIdx = process.argv.indexOf("--zip");
if (zipIdx !== -1 && process.argv[zipIdx + 1]) {
  buildMoodleZip(process.argv[zipIdx + 1]);
}

// Clean up temporary render artifacts so workspace stays spotless
fs.rmSync(path.join(HW06_DIR, "_tmp"), { recursive: true, force: true });
