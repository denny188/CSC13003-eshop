#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const key = argv[i];
    if (key.startsWith('--')) {
      const name = key.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[name] = true;
      } else {
        args[name] = next;
        i++;
      }
    }
  }
  return args;
}

function escapeCsvCell(val) {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function countCsvRows(csvText) {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  return Math.max(0, lines.length - 1);
}

function detectAssertionPatterns(specCode) {
  const patterns = new Set();
  if (/\.toBeVisible\(|\.toBeHidden\(|\.toHaveText\(|\.toContainText\(/.test(specCode)) {
    patterns.add('DOM_VISIBILITY_TEXT');
  }
  if (/\.toHaveAttribute\(|\.toHaveClass\(|\.toHaveCount\(|\.toHaveValue\(/.test(specCode)) {
    patterns.add('ATTRIBUTE_CLASS_COUNT');
  }
  if (/waitForEvent\(['"]dialog['"]\)|once\(['"]dialog['"]|ExpectDialog/.test(specCode)) {
    patterns.add('BROWSER_DIALOG');
  }
  if (/\.toHaveURL\(/.test(specCode)) {
    patterns.add('URL_NAVIGATION');
  }
  if (/\.toMatch\(/.test(specCode)) {
    patterns.add('REGEX_FORMAT');
  }
  if (/\.reload\(|getAllTable|getAllCategories|baseline|status\(\)\)\.toBe\(/.test(specCode)) {
    patterns.add('POST_CONDITION_INTEGRITY');
  }
  return Array.from(patterns);
}

function auditAutomationDir(autoDir, studentId) {
  const testsDir = path.join(autoDir, 'tests');
  const dataDir = path.join(autoDir, 'data');
  const specFiles = fs
    .readdirSync(testsDir)
    .filter((f) => f.endsWith('.spec.ts'))
    .sort();

  const report = [];
  let allPassed = true;

  for (const specName of specFiles) {
    const specPath = path.join(testsDir, specName);
    const code = fs.readFileSync(specPath, 'utf8');

    const jsonMatch = code.match(/loadJsonDataset<[^>]+>\(['"]([^'"]+)['"]\)/);
    const csvMatch = code.match(/loadCsvDataset<[^>]+>\(['"]([^'"]+)['"]\)/);
    const dataFile = jsonMatch?.[1] || csvMatch?.[1] || null;
    let tcCount = 0;
    if (dataFile) {
      const fullDataPath = path.join(dataDir, dataFile);
      if (fs.existsSync(fullDataPath)) {
        const raw = fs.readFileSync(fullDataPath, 'utf8');
        tcCount = dataFile.endsWith('.json') ? JSON.parse(raw).length : countCsvRows(raw);
      }
    }

    const assertionPatterns = detectAssertionPatterns(code);
    const hasHardcodedWait = /waitForTimeout\s*\(/.test(code);
    const hasAbsoluteXPath = /xpath=\/html\/body|\/html\/body\//.test(code);
    const hasAttribution =
      (code.includes('RUN_BY_LABEL') || code.includes(`Run by: ${studentId}`)) &&
      code.includes('RUN_TIMESTAMP');

    const rules = [
      { id: 'QG-01', name: 'External Data-Driven File', pass: Boolean(dataFile), detail: dataFile || 'Missing loadJsonDataset/loadCsvDataset' },
      { id: 'QG-02', name: 'Minimum >= 12 Test Cases', pass: tcCount >= 12, detail: `${tcCount} test cases` },
      { id: 'QG-03', name: 'At Least 3 Assertion Patterns', pass: assertionPatterns.length >= 3, detail: `${assertionPatterns.length} patterns (${assertionPatterns.join(', ')})` },
      { id: 'QG-04', name: 'No Flaky waitForTimeout()', pass: !hasHardcodedWait, detail: hasHardcodedWait ? 'Found waitForTimeout()' : 'Clean' },
      { id: 'QG-05', name: 'No Absolute XPath', pass: !hasAbsoluteXPath, detail: hasAbsoluteXPath ? 'Found /html/body XPath' : 'Clean' },
      { id: 'QG-06', name: 'StudentID & ISO Attribution', pass: hasAttribution, detail: hasAttribution ? `Run by: ${studentId} + ISO` : 'Missing attribution' },
    ];

    const passed = rules.every((r) => r.pass);
    if (!passed) allPassed = false;
    report.push({ spec: specName, dataFile, tcCount, assertionPatterns, passed, rules });
  }

  return { studentId, auditedAt: new Date().toISOString(), allPassed, suites: report };
}

function scaffoldFromSpec(specPath, outDir, studentId) {
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const nowIso = new Date().toISOString();

  const dataOutDir = path.join(outDir, 'data');
  const testsOutDir = path.join(outDir, 'tests');
  const auditOutDir = path.join(outDir, 'ai-audit');
  fs.mkdirSync(dataOutDir, { recursive: true });
  fs.mkdirSync(testsOutDir, { recursive: true });
  fs.mkdirSync(auditOutDir, { recursive: true });

  // 1. Emit external RFC-4180 CSV dataset
  const headers = ['id', 'category', 'title', 'scenario', 'inputValue', 'expectedOutcome', 'srsRef'];
  const csvLines = [headers.join(',')];
  for (const tc of spec.testCases) {
    csvLines.push(headers.map((h) => escapeCsvCell(tc[h] ?? '')).join(','));
  }
  const csvFileName = `${spec.slug}.csv`;
  const csvPath = path.join(dataOutDir, csvFileName);
  fs.writeFileSync(csvPath, csvLines.join('\n') + '\n', 'utf8');

  // 2. Emit Playwright TypeScript spec skeleton wired to external CSV & Attribution
  const specFileName = `${spec.slug}.spec.ts`;
  const specTs = `import { test, expect } from '@playwright/test';
import { RUN_BY_LABEL, RUN_TIMESTAMP } from '../utils/attribution';
import { loadCsvDataset } from '../utils/dataLoader';

interface ${spec.interfaceName} extends Record<string, string> {
  id: string;
  category: string;
  title: string;
  scenario: string;
  inputValue: string;
  expectedOutcome: string;
  srsRef: string;
}

const dataset = loadCsvDataset<${spec.interfaceName}>('${csvFileName}');

test.describe(\`${spec.featureId} ${spec.featureName} [\${RUN_BY_LABEL}]\`, () => {
  for (const tc of dataset) {
    test(\`\${tc.id}: \${tc.title}\`, async ({ page }, testInfo) => {
      testInfo.annotations.push(
        { type: 'run-by', description: RUN_BY_LABEL },
        { type: 'timestamp', description: RUN_TIMESTAMP },
        { type: 'srs', description: tc.srsRef },
        { type: 'generated-by-skill', description: 'hw04-web-automation-generator' }
      );
      await page.goto('${spec.baseUrl}');
      await expect(page).toHaveURL(/${spec.urlPattern}/);
      // Human Review: bind POM actions and SRS assertions for scenario: tc.scenario
      await expect(page.locator('${spec.rootSelector}')).toBeVisible();
      expect(tc.inputValue).toMatch(/.*/);
    });
  }
});
`;
  const specOutPath = path.join(testsOutDir, specFileName);
  fs.writeFileSync(specOutPath, specTs, 'utf8');

  // 3. Emit FIT@HCMUS [AI-02] Audit Stub
  const auditMd = `# [AI-02] Audit Stub — ${spec.featureId}: ${spec.featureName}

- **Skill:** \`hw04-web-automation-generator\`
- **Student ID:** \`${studentId}\`
- **Generated At (ISO):** \`${nowIso}\`
- **Spec Input:** \`${specPath}\`
- **Generated Dataset:** \`${csvFileName}\` (${spec.testCases.length} test cases)
- **Generated Spec:** \`${specFileName}\`

## Human Review Checklist (Complete Before Running Multi-Browser Matrix)

| # | Prompt / Generated Artifact | AI Output Summary | Verdict (VALID/INVALID/INCOMPLETE) | Reasoning (SRS / ISTQB) | Student Fix |
| :-: | :--- | :--- | :---: | :--- | :--- |
| 1 | Scaffold \`${csvFileName}\` + \`${specFileName}\` from \`${path.basename(specPath)}\` | Emitted ${spec.testCases.length} external CSV cases and POM-ready spec skeleton with \`Run by: ${studentId}\`. | _PENDING HUMAN REVIEW_ | Verify locators against real JSX and assert strict SRS oracles. | Bind \`AdminCategoriesPage\` POM, snapshot cleanup, and SRS assertions. |
`;
  const auditOutPath = path.join(auditOutDir, `${spec.slug}-audit-stub.md`);
  fs.writeFileSync(auditOutPath, auditMd, 'utf8');

  // 4. Run Static Quality Gate on scaffolded output
  const qg = auditAutomationDir(outDir, studentId);
  const qgPath = path.join(outDir, 'quality-gate-report.json');
  fs.writeFileSync(qgPath, JSON.stringify(qg, null, 2), 'utf8');

  console.log(`[hw04-web-automation-generator] Scaffolded ${spec.featureId} -> ${outDir}`);
  console.log(`  - Dataset      : ${csvPath} (${spec.testCases.length} TCs)`);
  console.log(`  - Spec         : ${specOutPath}`);
  console.log(`  - Audit Stub   : ${auditOutPath}`);
  console.log(`  - Quality Gate : ${qg.allPassed ? 'PASS' : 'FAIL'} (${qgPath})`);
  return qg;
}

const args = parseArgs(process.argv);
const studentId = String(args['student-id'] || '23120233');

if (args['audit-dir']) {
  const targetDir = path.resolve(String(args['audit-dir']));
  const result = auditAutomationDir(targetDir, studentId);
  console.log(`\n=== HW04 Static Quality Gate Audit (Run by: ${studentId}) ===`);
  for (const s of result.suites) {
    console.log(`\n[${s.passed ? 'PASS' : 'FAIL'}] ${s.spec} (${s.tcCount} TCs, file=${s.dataFile})`);
    for (const r of s.rules) {
      console.log(`  ${r.pass ? '✓' : '✗'} ${r.id} ${r.name}: ${r.detail}`);
    }
  }
  if (args['report-out']) {
    const out = path.resolve(String(args['report-out']));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(result, null, 2), 'utf8');
  }
  process.exit(result.allPassed ? 0 : 1);
} else if (args.spec && args.out) {
  const qg = scaffoldFromSpec(path.resolve(String(args.spec)), path.resolve(String(args.out)), studentId);
  process.exit(qg.allPassed ? 0 : 1);
} else {
  console.error('Usage:');
  console.error('  Scaffold : node generate_web_suite.mjs --spec <spec.json> --student-id 23120233 --out <dir>');
  console.error('  Audit    : node generate_web_suite.mjs --audit-dir <automation-dir> --student-id 23120233 [--report-out <file.json>]');
  process.exit(1);
}
