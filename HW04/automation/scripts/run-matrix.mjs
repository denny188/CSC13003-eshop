import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AUTO_DIR = path.resolve(__dirname, '..');
const HW04_DIR = path.resolve(AUTO_DIR, '..');
const REPORTS_HTML_DIR = path.join(HW04_DIR, 'reports', 'html');
const REPORTS_JSON_DIR = path.join(HW04_DIR, 'reports', 'json');
const STUDENT_ID = '23120233';

fs.mkdirSync(REPORTS_HTML_DIR, { recursive: true });
fs.mkdirSync(REPORTS_JSON_DIR, { recursive: true });

const skillOnly = process.argv.includes('--skill-only');
const fullOnly = process.argv.includes('--full-only');
const onlyIdx = process.argv.indexOf('--only');
const onlyIds = onlyIdx !== -1 && process.argv[onlyIdx + 1]
  ? new Set(process.argv[onlyIdx + 1].split(',').map((s) => s.trim()))
  : null;

const BROWSERS = ['chromium', 'firefox', 'webkit'];
const MAIN_FEATURES = [
  { key: 'fr03', label: 'FR-03 Forgot Password', spec: 'tests/fr03-forgot-password.spec.ts' },
  { key: 'fr10', label: 'FR-10 Order State Machine', spec: 'tests/fr10-order-state-machine.spec.ts' },
  { key: 'fr15', label: 'FR-15 Product CRUD', spec: 'tests/fr15-product-crud.spec.ts' },
];
const SKILL_FEATURE = {
  key: 'fr14',
  label: 'FR-14 Category CRUD (Agent Skill Demo)',
  spec: 'tests/fr14-category-crud.spec.ts',
};

function summarizeJsonReport(jsonPath) {
  if (!fs.existsSync(jsonPath)) {
    return { total: 0, passed: 0, failed: 0, skipped: 0, durationMs: 0 };
  }
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const stats = data.stats || {};
  const passed = stats.expected || 0;
  const failed = stats.unexpected || 0;
  const skipped = stats.skipped || 0;
  const flaky = stats.flaky || 0;
  return {
    total: passed + failed + skipped + flaky,
    passed,
    failed,
    skipped,
    flaky,
    durationMs: Math.round(stats.duration || 0),
  };
}

function stampHtmlReportAttribution(indexPath, { studentId, label, timestamp, projects, summary }) {
  if (!fs.existsSync(indexPath)) return false;
  let html = fs.readFileSync(indexPath, 'utf8');
  const titleText = `Run by: ${studentId} | ${label} | ${timestamp}`;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${titleText}</title>`);

  const bannerHtml = `
<div id="hw04-run-attribution" style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0f172a;color:#f8fafc;padding:10px 18px;font-size:13px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;border-bottom:3px solid #2563eb;">
  <div><strong style="color:#60a5fa;">Run by: ${studentId}</strong> &nbsp;|&nbsp; <span>${label}</span></div>
  <div style="font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px;color:#cbd5e1;">Timestamp (ISO): <strong>${timestamp}</strong> &nbsp;|&nbsp; Browsers: ${projects.join(', ')} &nbsp;|&nbsp; Total: ${summary.total} (Pass: ${summary.passed}, Fail: ${summary.failed})</div>
</div>`;

  if (!html.includes('id="hw04-run-attribution"')) {
    html = html.replace(/<body([^>]*)>/i, `<body$1>${bannerHtml}`);
  }
  fs.writeFileSync(indexPath, html, 'utf8');
  return html.includes(`Run by: ${studentId}`) && html.includes(timestamp);
}

function runPlaywrightJob({ id, label, specs, projects }) {
  const timestamp = new Date().toISOString();
  const reportDir = path.join(REPORTS_HTML_DIR, id);
  const jsonOut = path.join(REPORTS_JSON_DIR, `${id}.json`);

  fs.rmSync(reportDir, { recursive: true, force: true });
  fs.mkdirSync(reportDir, { recursive: true });

  const args = ['playwright', 'test', ...specs];
  for (const project of projects) {
    args.push('--project', project);
  }

  console.log(`\n================================================================`);
  console.log(`[HW04] Starting run: ${id} (${label})`);
  console.log(`[HW04] Attribution : Run by: ${STUDENT_ID} | ${timestamp}`);
  console.log(`[HW04] Command     : npx ${args.join(' ')}`);
  console.log(`================================================================`);

  const env = {
    ...process.env,
    NO_PROXY: process.env.NO_PROXY || 'localhost,127.0.0.1,::1',
    no_proxy: process.env.no_proxy || 'localhost,127.0.0.1,::1',
    HW04_STUDENT_ID: STUDENT_ID,
    HW04_RUN_TIMESTAMP: timestamp,
    HW04_RUN_LABEL: label,
    HW04_REPORT_DIR: reportDir,
    HW04_JSON_OUT: jsonOut,
    CI: '1',
  };

  const result = spawnSync('npx', args, {
    cwd: AUTO_DIR,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  const summary = summarizeJsonReport(jsonOut);
  const indexPath = path.join(reportDir, 'index.html');
  const htmlExists = fs.existsSync(indexPath);
  const hasAttribution = htmlExists
    ? stampHtmlReportAttribution(indexPath, {
        studentId: STUDENT_ID,
        label,
        timestamp,
        projects,
        summary,
      })
    : false;

  console.log(
    `[HW04] Completed ${id}: total=${summary.total}, passed=${summary.passed}, failed=${summary.failed}, exit=${result.status}, html=${htmlExists}, attributionVerified=${hasAttribution}`
  );

  return {
    id,
    label,
    specs,
    projects,
    timestamp,
    exitCode: result.status,
    htmlReport: path.relative(HW04_DIR, indexPath).replace(/\\/g, '/'),
    jsonReport: path.relative(HW04_DIR, jsonOut).replace(/\\/g, '/'),
    attributionVerified: hasAttribution,
    ...summary,
  };
}

const jobs = [];

if (skillOnly) {
  for (const browser of BROWSERS) {
    jobs.push({
      id: `${SKILL_FEATURE.key}-${browser}`,
      label: `${SKILL_FEATURE.label} [${browser}]`,
      specs: [SKILL_FEATURE.spec],
      projects: [browser],
    });
  }
  jobs.push({
    id: 'fr14-skill-demo',
    label: `${SKILL_FEATURE.label} [All 3 Browsers]`,
    specs: [SKILL_FEATURE.spec],
    projects: BROWSERS,
  });
} else {
  if (!fullOnly) {
    for (const feature of MAIN_FEATURES) {
      for (const browser of BROWSERS) {
        jobs.push({
          id: `${feature.key}-${browser}`,
          label: `${feature.label} [${browser}]`,
          specs: [feature.spec],
          projects: [browser],
        });
      }
    }
  }
  jobs.push({
    id: 'full-suite',
    label: 'EShop HW04 Full Suite (FR-03 + FR-10 + FR-15 | 3 Browsers)',
    specs: MAIN_FEATURES.map((f) => f.spec),
    projects: BROWSERS,
  });
}

const jobsToRun = onlyIds ? jobs.filter((j) => onlyIds.has(j.id)) : jobs;
const freshResults = jobsToRun.map(runPlaywrightJob);
const manifestFile = path.join(
  REPORTS_JSON_DIR,
  skillOnly ? 'skill-matrix-summary.json' : 'matrix-summary.json'
);
let mergedResults = freshResults;
if (onlyIds && fs.existsSync(manifestFile)) {
  const prev = JSON.parse(fs.readFileSync(manifestFile, 'utf8')).runs || [];
  const byId = new Map(prev.map((r) => [r.id, r]));
  for (const r of freshResults) {
    byId.set(r.id, r);
  }
  mergedResults = jobs.map((j) => byId.get(j.id)).filter(Boolean);
}
fs.writeFileSync(
  manifestFile,
  JSON.stringify(
    {
      studentId: STUDENT_ID,
      runBy: `Run by: ${STUDENT_ID}`,
      generatedAt: new Date().toISOString(),
      mode: skillOnly ? 'skill-demo' : fullOnly ? 'full-only' : 'matrix-9-plus-full',
      runs: mergedResults,
    },
    null,
    2
  ),
  'utf8'
);

console.log('\n=== EXECUTION MATRIX SUMMARY ===');
console.table(
  mergedResults.map((r) => ({
    Run: r.id,
    Total: r.total,
    Passed: r.passed,
    Failed: r.failed,
    DurationMs: r.durationMs,
    AttributionOK: r.attributionVerified,
  }))
);
