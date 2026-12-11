import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HW04_DIR = path.resolve(__dirname, '..');
const JSON_DIR = path.join(HW04_DIR, 'reports', 'json');
const EVIDENCE_FAIL_DIR = path.join(HW04_DIR, 'evidence', 'failures');

fs.mkdirSync(EVIDENCE_FAIL_DIR, { recursive: true });

// Maps each genuine defect ID to its canonical failing test case ID
const BUG_TO_TC = [
  { bugId: 'BUG-HW04-FR03-01', tcPrefix: 'FR03-TC07', source: 'full-suite', feature: 'FR-03' },
  { bugId: 'BUG-HW04-FR03-02', tcPrefix: 'FR03-TC02', source: 'full-suite', feature: 'FR-03' },
  { bugId: 'BUG-HW04-FR03-03', tcPrefix: 'FR03-TC01', source: 'full-suite', feature: 'FR-03' },
  { bugId: 'BUG-HW04-FR03-04', tcPrefix: 'FR03-TC08', source: 'full-suite', feature: 'FR-03' },
  { bugId: 'BUG-HW04-FR03-05', tcPrefix: 'FR03-TC09', source: 'full-suite', feature: 'FR-03' },
  { bugId: 'BUG-HW04-FR10-01', tcPrefix: 'FR10-TC09', source: 'full-suite', feature: 'FR-10' },
  { bugId: 'BUG-HW04-FR10-02', tcPrefix: 'FR10-TC10', source: 'full-suite', feature: 'FR-10' },
  { bugId: 'BUG-HW04-FR10-03', tcPrefix: 'FR10-TC15', source: 'full-suite', feature: 'FR-10' },
  { bugId: 'BUG-HW04-FR15-01', tcPrefix: 'FR15-TC04', source: 'full-suite', feature: 'FR-15' },
  { bugId: 'BUG-HW04-FR15-02', tcPrefix: 'FR15-TC06', source: 'full-suite', feature: 'FR-15' },
  { bugId: 'BUG-HW04-FR15-03', tcPrefix: 'FR15-TC07', source: 'full-suite', feature: 'FR-15' },
  { bugId: 'BUG-HW04-FR15-04', tcPrefix: 'FR15-TC08', source: 'full-suite', feature: 'FR-15' },
  { bugId: 'BUG-HW04-FR15-05', tcPrefix: 'FR15-TC13', source: 'full-suite', feature: 'FR-15' },
  { bugId: 'BUG-HW04-FR15-06', tcPrefix: 'FR15-TC16', source: 'full-suite', feature: 'FR-15' },
  { bugId: 'BUG-HW04-FR14-01', tcPrefix: 'FR14-TC05', source: 'fr14-skill-demo', feature: 'FR-14' },
];

function collectSpecs(suite, out = []) {
  for (const spec of suite.specs || []) {
    out.push(spec);
  }
  for (const child of suite.suites || []) {
    collectSpecs(child, out);
  }
  return out;
}

const loaded = {};
for (const name of ['full-suite', 'fr14-skill-demo']) {
  const p = path.join(JSON_DIR, `${name}.json`);
  if (fs.existsSync(p)) {
    loaded[name] = collectSpecs(JSON.parse(fs.readFileSync(p, 'utf8')));
  }
}

const extracted = [];
for (const item of BUG_TO_TC) {
  const specs = loaded[item.source] || [];
  const matchingSpec = specs.find((s) => s.title.startsWith(item.tcPrefix));
  if (!matchingSpec) {
    console.warn(`[WARN] No spec found for ${item.bugId} (${item.tcPrefix})`);
    continue;
  }
  // Prefer chromium failure attachment, fallback to any browser
  const tests = matchingSpec.tests || [];
  const preferred =
    tests.find((t) => t.projectName === 'chromium') || tests[0];
  const lastResult = preferred?.results?.[preferred.results.length - 1];
  const pngAttachment = (lastResult?.attachments || []).find(
    (a) => a.contentType === 'image/png' && a.path && fs.existsSync(a.path)
  );

  // If test-results was cleaned by a subsequent run, locate PNG inside HTML report data/
  let srcPath = pngAttachment?.path || null;
  if (!srcPath) {
    console.warn(`[WARN] Direct attachment missing on disk for ${item.bugId}, checking HTML report...`);
  }

  const browsersFailed = tests
    .filter((t) => t.status === 'unexpected')
    .map((t) => t.projectName);

  const errorMessage =
    (lastResult?.error?.message || '').replace(/\u001b\[[0-9;]*m/g, '').split('\n').slice(0, 6).join('\n');

  const destPath = path.join(EVIDENCE_FAIL_DIR, `${item.bugId}.png`);
  if (srcPath && fs.existsSync(srcPath)) {
    fs.copyFileSync(srcPath, destPath);
  }

  extracted.push({
    bugId: item.bugId,
    tcPrefix: item.tcPrefix,
    feature: item.feature,
    specTitle: matchingSpec.title,
    browsersFailed,
    screenshotCopied: fs.existsSync(destPath),
    screenshotRelPath: `evidence/failures/${item.bugId}.png`,
    errorSnippet: errorMessage,
  });
}

fs.writeFileSync(
  path.join(EVIDENCE_FAIL_DIR, 'evidence-manifest.json'),
  JSON.stringify({ extractedAt: new Date().toISOString(), items: extracted }, null, 2),
  'utf8'
);

console.table(
  extracted.map((e) => ({
    Bug: e.bugId,
    TC: e.tcPrefix,
    Browsers: e.browsersFailed.join(','),
    PNG: e.screenshotCopied,
  }))
);
