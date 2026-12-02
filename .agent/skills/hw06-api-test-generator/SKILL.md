---
name: hw06-api-test-generator
description: >
  Reusable AI-driven API Test Generator skill (HW06 Bloom-AI G9.5) that parses an OpenAPI 3.0.3
  specification for a target endpoint, plans a 4-dimension test matrix (Domain EP/BVA, State
  Transitions, Security SEC-01..SEC-07, Strict JSON Schema), runs a deterministic Static Quality
  Gate, and emits synchronized Markdown Test Plan, Postman Collection v2.1 (with X-Student-Id
  pre-request script and Ajv schema validation), and FIT@HCMUS AI-02 Audit stub.
---

# `hw06-api-test-generator` — Reusable API Test Generation Skill

## Purpose

Automate the repetitive scaffolding of a disciplined **AI-First, Human-in-the-Loop** API testing pipeline while preventing the most common LLM blind spots observed during CSC13003 HW06:
- Forgetting `SEC-03` non-admin valid JWT testing on Admin endpoints (OWASP API5:2023 BFLA).
- Missing strict `Content-Type: application/json` assertions on error paths (allowing 400/500 HTML stack traces to slip past).
- Missing exact Boundary Value Analysis edges (`maxLength + 1`, `0`, `-1`, float `1.5`, whitespace-only strings).
- Missing post-condition DB read-back verification on stateful/batch operations.
- Failing to attach the mandatory `X-Student-Id` attribution header on every request.

## Inputs

1. `--spec <path>`: OpenAPI 3.0.3 YAML file (e.g., `HW06/openapi/eshop-openapi.yaml`).
2. `--endpoint "<METHOD> <PATH>"`: Target operation (e.g., `"POST /api/reset-password"` or `"POST /api/admin/import-products"`).
3. `--out <dir>`: Output directory for generated artifacts.
4. `--student-id <id>`: Student ID for `X-Student-Id` header injection (default `23120233`).

## Execution Command

```powershell
python .agent/skills/hw06-api-test-generator/scripts/generate_api_tests.py `
  --spec HW06/openapi/eshop-openapi.yaml `
  --endpoint "POST /api/reset-password" `
  --out HW06/agent-skill/demo_output `
  --student-id 23120233
```

## Outputs Emitted

1. `test_cases_draft.md` — Structured 4-dimension test case catalog (`>= 35` cases) + Static Quality Gate report (`PASS` / `WARNING` / `NEEDS_HUMAN_REVIEW`).
2. `postman_skeleton.json` — Importable Postman Collection v2.1 JSON with Collection-level Pre-request Script (`X-Student-Id: {{studentId}}`) and Ajv JSON Schema assertions.
3. `ai02_audit_stub.md` — FIT@HCMUS `[AI-02]` Audit Report template pre-populated with timestamps, AST summary, and 5-column audit table ready for student `VALID / INVALID / INCOMPLETE` review.

## Mandatory Human-in-the-Loop Workflow

After running this skill:
1. Review every generated test case in `test_cases_draft.md` and tag `VALID / INVALID / INCOMPLETE` in `ai02_audit_stub.md`.
2. Resolve every `[QUALITY GATE]` warning flagged by Stage 4.
3. Add at least 5 human-extended edge cases targeting business logic, state transitions, and technology-specific quirks (e.g., SQLite Unicode `LIKE`, Express HPP, Price Tampering).
4. Execute the finalized Postman collection with Newman against the local SUT (`http://localhost:3000`).
