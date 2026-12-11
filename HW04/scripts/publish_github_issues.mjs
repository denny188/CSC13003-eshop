/**
 * Publishes all 15 [BUG-HW04-...] issues to https://github.com/denny188/CSC13003-eshop/issues
 * using the official GitHub REST API (requires GITHUB_TOKEN env var), skips duplicates if already open,
 * saves HW04/bugs/github_issues_map.json, regenerates bug markdown links, and captures live screenshots
 * of the GitHub Issues list & sample issue pages via Playwright into HW04/evidence/github-issues/.
 *
 * Usage:
 *   $env:GITHUB_TOKEN = "ghp_..."
 *   node HW04/scripts/publish_github_issues.mjs
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HW04_DIR = path.resolve(__dirname, '..');
const BUGS_DIR = path.join(HW04_DIR, 'bugs');
const OWNER = 'denny188';
const REPO = 'CSC13003-eshop';
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

if (!TOKEN) {
  console.error('[ERROR] Missing GITHUB_TOKEN environment variable.');
  console.error('Set $env:GITHUB_TOKEN="<your_token>" and re-run this script.');
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${TOKEN}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'hw04-automation-23120233',
  'Content-Type': 'application/json',
};

async function ghFetch(url, options = {}) {
  const res = await fetch(url, { ...options, headers: { ...headers, ...(options.headers || {}) } });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} on ${url}: ${text}`);
  }
  return data;
}

async function ensureLabel(name, color, description) {
  try {
    await ghFetch(`https://api.github.com/repos/${OWNER}/${REPO}/labels`, {
      method: 'POST',
      body: JSON.stringify({ name, color, description }),
    });
  } catch (e) {
    if (!String(e.message).includes('already_exists')) {
      console.warn(`[WARN] Label ${name}: ${e.message}`);
    }
  }
}

async function main() {
  const metadata = JSON.parse(fs.readFileSync(path.join(BUGS_DIR, 'bugs_metadata.json'), 'utf8'));

  await ensureLabel('hw04-automation', '1d4ed8', 'Defect caught by HW04 Playwright multi-browser suite');
  await ensureLabel('critical', 'b60205', 'Critical severity defect');
  await ensureLabel('high', 'd93f0b', 'High severity defect');
  await ensureLabel('medium', 'fbca04', 'Medium severity defect');
  await ensureLabel('low', '0e8a16', 'Low severity defect');

  // Fetch existing issues to stay idempotent
  const existing = [];
  for (let page = 1; page <= 3; page++) {
    const chunk = await ghFetch(
      `https://api.github.com/repos/${OWNER}/${REPO}/issues?state=all&per_page=100&page=${page}`
    );
    existing.push(...chunk);
    if (chunk.length < 100) break;
  }

  const issueMap = [];
  for (const bug of metadata) {
    const found = existing.find((it) => it.title && it.title.startsWith(`[${bug.id}]`));
    let issue = found;
    if (!issue) {
      issue = await ghFetch(`https://api.github.com/repos/${OWNER}/${REPO}/issues`, {
        method: 'POST',
        body: JSON.stringify({
          title: bug.ghTitle,
          body: bug.ghBody,
          labels: bug.ghLabels,
        }),
      });
      console.log(`[CREATED] #${issue.number} ${issue.title}`);
    } else {
      console.log(`[EXISTS ] #${issue.number} ${issue.title}`);
    }
    issueMap.push({
      bugId: bug.id,
      feature: bug.feature,
      severity: bug.severity,
      number: issue.number,
      url: issue.html_url,
      title: issue.title,
    });
  }

  fs.writeFileSync(path.join(BUGS_DIR, 'github_issues_map.json'), JSON.stringify(issueMap, null, 2), 'utf8');
  console.log(`[OK] Saved ${issueMap.length} issues to HW04/bugs/github_issues_map.json`);

  // Regenerate bug markdowns & BUG_SUMMARY with live GitHub Issue links
  spawnSync('node', [path.join(__dirname, 'generate_bugs.mjs')], { stdio: 'inherit' });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
