---
name: hw04-web-automation-generator
description: >
  Reusable AI-First, Human-in-the-Loop Web Automation Testing skill (CSC13003 HW04, Bloom-AI G9.2–G9.4)
  that converts a web feature specification into a data-driven (.csv/.json), Page-Object-Model Playwright
  TypeScript suite running across 3 browsers (Chromium, Firefox, WebKit) with mandatory Run-by StudentID
  + ISO timestamp attribution, a deterministic 6-rule Static Quality Gate, and an FIT@HCMUS [AI-02] audit stub.
---

# `hw04-web-automation-generator` — Reusable Web Automation Skill

## Purpose

Standardize and accelerate the **AI-First → Human Review → Multi-Browser Execution** web automation workflow while eliminating the top LLM failure modes discovered during CSC13003 HW04 on EShop SUT:

1. **Unverified Label Locators (`getByLabel` timeouts):** AI assumes `<label>` elements carry `htmlFor`/`id`; this skill mandates inspecting rendered DOM/JSX first and scoping POM locators safely.
2. **Synchronous `window.alert()` Deadlocks:** `await waitForEvent('dialog')` placed after `await click()` deadlocks on synchronous client-side alerts. The skill enforces the deadlock-free `page.once('dialog', ...)` wrapper before triggering clicks.
3. **Inline Hardcoded Test Arrays:** Violates HW04 §6 data-driven rules. The skill stores 100% of test cases in external `.csv` or `.json` files.
4. **Flaky `waitForTimeout()` Sleeps & Missing Cleanup:** Causes cross-browser races and polluted SQLite state across Chromium/Firefox/WebKit. The skill enforces web-first assertions + snapshot-ID cleanup in `finally`.
5. **Weak Single-Row Assertions Missing Seeded Bugs:** E.g., checking only the edited product name misses the mass-overwrite defect on untouched rows. The skill enforces cross-row / post-reload invariants.
6. **Missing Anti-AI-Cheat Attribution:** Automatically injects `Run by: {StudentID}` and an ISO-8601 timestamp into Playwright config, suite titles, and test annotations.

## 6-Step Workflow

1. **Spec & DOM Intake:** Define a feature spec JSON (see `HW04/agent-skill/specs/fr14-spec.json`) listing routes, selectors verified from source JSX, SRS rules, and ≥ 12 data-driven scenarios.
2. **Scaffold Suite via CLI:**
   ```powershell
   node .agent/skills/hw04-web-automation-generator/scripts/generate_web_suite.mjs `
     --spec HW04/agent-skill/specs/fr14-spec.json `
     --student-id 23120233 `
     --out HW04/agent-skill/demo_output
   ```
3. **Human Review & Oracle Hardening:** Inspect the generated `.spec.ts` and `.csv`, verify every expected assertion against the SRS (never adapt assertions to hide genuine SUT defects), and refine POM interactions.
4. **Deterministic Static Quality Gate:**
   ```powershell
   node .agent/skills/hw04-web-automation-generator/scripts/generate_web_suite.mjs `
     --audit-dir HW04/automation `
     --student-id 23120233
   ```
   Enforces 6 automated rules across every `.spec.ts`:
   - `QG-01`: External `.csv`/`.json` loader present (no inline test-data arrays).
   - `QG-02`: At least `12` data-driven test cases per feature.
   - `QG-03`: At least `3` distinct Playwright assertion patterns.
   - `QG-04`: Zero hardcoded `waitForTimeout(` calls.
   - `QG-05`: Zero brittle absolute XPath locators (`/html/body`).
   - `QG-06`: Mandatory `Run by: {StudentID}` attribution + `timestamp` annotation.
5. **Multi-Browser Execution (3 Engines):** Run the verified suite on `chromium`, `firefox`, and `webkit` to produce self-contained Playwright HTML reports displaying `Run by: {StudentID}` + ISO timestamp.
6. **Audit & Defect Triage:** Fill the generated `[AI-02]` audit stub with real verdicts (`VALID`/`INVALID`/`INCOMPLETE`), log genuine defect failures to GitHub Issues with Playwright screenshots, and commit `.spec.ts` changes cleanly.
