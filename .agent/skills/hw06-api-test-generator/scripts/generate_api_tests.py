#!/usr/bin/env python3
"""
hw06-api-test-generator — Reusable OpenAPI 3.0.3 AI-Driven API Test Generator (HW06 §7, Bloom-AI G9.5)
Author: Nguyễn Lê Hữu Điền (23120233)

Stages implemented:
  1. Spec Ingestion & Normalization (OpenAPI 3.0.3 YAML -> EndpointAST)
  2. 4-Dimension Test Planner (Domain EP/BVA, State Transitions, Security SEC-01..07, Schema)
  3. Structured Test Case Synthesis (deterministic baseline + LLM prompt templates)
  4. Automated Static Validator & Self-Critique Quality Gate
  5. Synchronized Artifact Emitter (test_cases_draft.md, postman_skeleton.json, ai02_audit_stub.md)
"""
from __future__ import annotations

import argparse
import copy
import datetime as dt
import json
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import yaml


@dataclass
class ParamSpec:
    name: str
    location: str
    data_type: str
    required: bool = False
    min_val: Optional[float] = None
    exclusive_min: Optional[float] = None
    min_len: Optional[int] = None
    max_len: Optional[int] = None
    pattern: Optional[str] = None
    fmt: Optional[str] = None
    enum: List[Any] = field(default_factory=list)
    example: Any = None


@dataclass
class EndpointAST:
    method: str
    path: str
    summary: str
    description: str
    auth_required: bool
    required_role: Optional[str]
    params: List[ParamSpec]
    response_codes: List[str]
    success_schema: Dict[str, Any]
    base_url: str


@dataclass
class GeneratedTC:
    tc_id: str
    dimension: str
    sec_tag: str
    title: str
    method: str
    url_path: str
    headers: Dict[str, str]
    body: Optional[Any]
    raw_body: Optional[str]
    expected_status: List[int]
    expected_desc: str
    assertions: List[str] = field(default_factory=list)
    flags: List[str] = field(default_factory=list)


def resolve_ref(spec: Dict[str, Any], obj: Any) -> Any:
    if not isinstance(obj, dict):
        return obj
    if "$ref" in obj:
        ref_path = obj["$ref"].lstrip("#/").split("/")
        cur = spec
        for part in ref_path:
            cur = cur[part]
        return resolve_ref(spec, cur)
    return obj


def extract_body_params(spec: Dict[str, Any], schema: Dict[str, Any]) -> List[ParamSpec]:
    schema = resolve_ref(spec, schema)
    params: List[ParamSpec] = []
    if schema.get("type") != "object":
        return params
    required_set = set(schema.get("required", []))
    for prop_name, prop_raw in schema.get("properties", {}).items():
        prop = resolve_ref(spec, prop_raw)
        params.append(
            ParamSpec(
                name=prop_name,
                location="body",
                data_type=prop.get("type", "string"),
                required=prop_name in required_set,
                min_val=prop.get("minimum"),
                exclusive_min=prop.get("exclusiveMinimum"),
                min_len=prop.get("minLength"),
                max_len=prop.get("maxLength"),
                pattern=prop.get("pattern"),
                fmt=prop.get("format"),
                enum=prop.get("enum", []),
                example=prop.get("example"),
            )
        )
    return params


def parse_openapi(spec_path: Path, endpoint_str: str) -> EndpointAST:
    parts = endpoint_str.strip().split(None, 1)
    if len(parts) != 2:
        raise ValueError(f"Endpoint must be '<METHOD> <PATH>', got: {endpoint_str!r}")
    method, path = parts[0].upper(), parts[1].strip()
    spec = yaml.safe_load(spec_path.read_text(encoding="utf-8"))
    if path not in spec.get("paths", {}):
        available = ", ".join(sorted(spec.get("paths", {}).keys()))
        raise KeyError(f"Path {path!r} not found in {spec_path}. Available: {available}")
    path_item = spec["paths"][path]
    if method.lower() not in path_item:
        available_m = ", ".join(k.upper() for k in path_item.keys())
        raise KeyError(f"Method {method} not defined for {path}. Available: {available_m}")

    op = path_item[method.lower()]
    params: List[ParamSpec] = []
    for p_raw in op.get("parameters", []):
        p = resolve_ref(spec, p_raw)
        if p.get("name", "").lower() == "x-student-id":
            continue
        sch = resolve_ref(spec, p.get("schema", {}))
        params.append(
            ParamSpec(
                name=p["name"],
                location=p.get("in", "query"),
                data_type=sch.get("type", "string"),
                required=bool(p.get("required", False)),
                min_val=sch.get("minimum"),
                exclusive_min=sch.get("exclusiveMinimum"),
                min_len=sch.get("minLength"),
                max_len=sch.get("maxLength"),
                pattern=sch.get("pattern"),
                fmt=sch.get("format"),
                example=p.get("example", sch.get("example")),
            )
        )

    if "requestBody" in op:
        content = op["requestBody"].get("content", {})
        if "application/json" in content:
            params.extend(extract_body_params(spec, content["application/json"]["schema"]))

    responses = op.get("responses", {})
    success_schema: Dict[str, Any] = {}
    if "200" in responses:
        c200 = responses["200"].get("content", {}).get("application/json", {})
        if "schema" in c200:
            success_schema = resolve_ref(spec, c200["schema"])

    servers = spec.get("servers", [])
    base_url = servers[0]["url"] if servers else "http://localhost:3000"

    return EndpointAST(
        method=method,
        path=path,
        summary=op.get("summary", ""),
        description=op.get("description", "").strip(),
        auth_required=bool(op.get("security")),
        required_role=op.get("x-required-role"),
        params=params,
        response_codes=sorted(responses.keys()),
        success_schema=success_schema,
        base_url=base_url,
    )


def sample_valid_value(p: ParamSpec) -> Any:
    if p.example is not None:
        return p.example
    if p.enum:
        return p.enum[0]
    if p.fmt == "email" or "email" in p.name.lower():
        return "test@eshop.com"
    if "token" in p.name.lower() or "otp" in p.name.lower():
        return "123456"
    if "password" in p.name.lower():
        return "NewStrong123!"
    if p.data_type == "integer":
        return int(p.min_val or 1)
    if p.data_type == "number":
        return float((p.exclusive_min or 0) + 10000)
    if p.data_type == "array":
        return [{"name": "Sample Item", "price": 10000, "category_id": 1}]
    return "ValidValue"


def build_valid_body(ast: EndpointAST) -> Optional[Dict[str, Any]]:
    body_params = [p for p in ast.params if p.location == "body"]
    if not body_params:
        return None
    return {p.name: sample_valid_value(p) for p in body_params}


def generate_4dim_tests(ast: EndpointAST, prefix: str) -> List[GeneratedTC]:
    cases: List[GeneratedTC] = []
    idx = 1

    def add(
        dimension: str,
        title: str,
        *,
        sec_tag: str = "-",
        url_path: Optional[str] = None,
        headers: Optional[Dict[str, str]] = None,
        body: Optional[Any] = None,
        raw_body: Optional[str] = None,
        expected_status: Optional[List[int]] = None,
        expected_desc: str = "",
        assertions: Optional[List[str]] = None,
    ) -> None:
        nonlocal idx
        hdrs = dict(headers or {})
        if ast.auth_required and "Authorization" not in hdrs:
            hdrs["Authorization"] = "Bearer {{adminToken}}" if ast.required_role == "admin" else "Bearer {{userToken}}"
        cases.append(
            GeneratedTC(
                tc_id=f"{prefix}-{idx:02d}",
                dimension=dimension,
                sec_tag=sec_tag,
                title=title,
                method=ast.method,
                url_path=url_path or ast.path,
                headers=hdrs,
                body=body,
                raw_body=raw_body,
                expected_status=expected_status or [200],
                expected_desc=expected_desc,
                assertions=list(assertions or []),
            )
        )
        idx += 1

    base_body = build_valid_body(ast)

    # ---------------- DIMENSION 1: DOMAIN PARTITIONS & BVA ----------------
    add(
        "Domain Partition",
        f"Happy path with all valid fields for {ast.method} {ast.path}",
        body=copy.deepcopy(base_body),
        expected_status=[200],
        expected_desc="200 OK with valid JSON response matching OpenAPI schema.",
        assertions=["Assert status 200", "Assert Content-Type includes application/json"],
    )

    for p in ast.params:
        if p.location == "body" and base_body is not None:
            # Missing required field
            if p.required:
                b = copy.deepcopy(base_body)
                b.pop(p.name, None)
                add(
                    "Domain Partition",
                    f"Missing required field '{p.name}'",
                    body=b,
                    expected_status=[400],
                    expected_desc=f"400 Bad Request JSON error indicating missing '{p.name}'.",
                )
            # Null value
            b_null = copy.deepcopy(base_body)
            b_null[p.name] = None
            add(
                "Domain Partition",
                f"Null value for '{p.name}'",
                body=b_null,
                expected_status=[400],
                expected_desc="400 Bad Request JSON error.",
            )
            if p.data_type == "string":
                for label, val in [
                    ("empty string ''", ""),
                    ("whitespace-only '   '", "   "),
                    ("wrong type integer 12345", 12345),
                ]:
                    b2 = copy.deepcopy(base_body)
                    b2[p.name] = val
                    add(
                        "Domain Partition",
                        f"Invalid '{p.name}': {label}",
                        body=b2,
                        expected_status=[400],
                        expected_desc="400 Bad Request JSON error.",
                    )
                if p.fmt == "email" or "email" in p.name.lower():
                    for label, val in [
                        ("missing @ symbol", "invalid-email.com"),
                        ("non-existent registered email", "nobody_hw06@eshop.com"),
                    ]:
                        b2 = copy.deepcopy(base_body)
                        b2[p.name] = val
                        add(
                            "Domain Partition",
                            f"Invalid email format/existence '{p.name}': {label}",
                            body=b2,
                            expected_status=[400, 404],
                            expected_desc="400/404 JSON error rejecting invalid/unregistered email.",
                        )
                if p.min_len:
                    b2 = copy.deepcopy(base_body)
                    b2[p.name] = "a" * max(1, p.min_len - 1)
                    add(
                        "Domain Partition",
                        f"BVA lower-1 length ({p.min_len - 1} chars) for '{p.name}'",
                        body=b2,
                        expected_status=[400],
                        expected_desc=f"400 Bad Request rejecting length < {p.min_len}.",
                    )
                if p.max_len:
                    b2 = copy.deepcopy(base_body)
                    b2[p.name] = "X" * (p.max_len + 1)
                    add(
                        "Domain Partition",
                        f"BVA upper+1 length ({p.max_len + 1} chars) for '{p.name}'",
                        body=b2,
                        expected_status=[400],
                        expected_desc=f"400 Bad Request rejecting length > {p.max_len}.",
                    )
                if p.pattern:
                    for label, val in [("too short 4-digit OTP", "1234"), ("non-numeric OTP", "abcdef")]:
                        b2 = copy.deepcopy(base_body)
                        b2[p.name] = val
                        add(
                            "Domain Partition",
                            f"Pattern mismatch on '{p.name}' ({p.pattern}): {label}",
                            body=b2,
                            expected_status=[400],
                            expected_desc="400 Bad Request rejecting invalid pattern.",
                        )
                if "password" in p.name.lower():
                    for label, val in [
                        ("weak password missing uppercase & special char", "password1"),
                        ("exact 8-char valid strong password boundary", "Abcdef1!"),
                    ]:
                        b2 = copy.deepcopy(base_body)
                        b2[p.name] = val
                        is_ok = "valid" in label
                        add(
                            "Domain Partition",
                            f"Password policy check on '{p.name}': {label}",
                            body=b2,
                            expected_status=[200] if is_ok else [400],
                            expected_desc="200 OK" if is_ok else "400 Bad Request (FR-01/FR-03 strong password policy).",
                        )
            elif p.data_type in ("integer", "number"):
                for label, val in [("zero boundary 0", 0), ("negative -10", -10), ("float 1.5", 1.5), ("string 'abc'", "abc")]:
                    b2 = copy.deepcopy(base_body)
                    b2[p.name] = val
                    add(
                        "Domain Partition",
                        f"Invalid numeric '{p.name}': {label}",
                        body=b2,
                        expected_status=[400],
                        expected_desc="400 Bad Request JSON error.",
                    )
        elif p.location == "query":
            for label, qv in [("empty", ""), ("whitespace", "%20%20"), ("unicode uppercase", "B%C3%80N%20PH%C3%8DM"), ("long 500 chars", "a" * 500)]:
                add(
                    "Domain Partition",
                    f"Query param '{p.name}' partition: {label}",
                    url_path=f"{ast.path}?{p.name}={qv}",
                    expected_status=[200],
                    expected_desc="200 OK valid JSON response.",
                )

    if base_body is not None:
        add(
            "Domain Partition",
            "Empty JSON object {} body",
            body={},
            expected_status=[400],
            expected_desc="400 Bad Request rejecting empty payload.",
        )

    # ---------------- DIMENSION 2: STATE TRANSITIONS ----------------
    if "reset-password" in ast.path:
        state_scenarios = [
            ("Valid 2-step flow: forgot-password -> reset-password -> login with newPassword", [200], "200 OK and login succeeds with newPassword; old password rejected."),
            ("Replay attack: reuse same OTP resetToken a second time (SEC-07)", [400], "400 Bad Request — OTP MUST be invalidated after single use (FR-03, SEC-07)."),
            ("Cross-account OTP misuse: User A email with User B's valid OTP (FR-03)", [400], "400 Bad Request — OTP bound strictly to requesting email."),
            ("Expired OTP token rejected after TTL window (SEC-07)", [400], "400 Bad Request — expired OTP cannot reset password."),
            ("Reset without prior forgot-password request (reset_token is NULL)", [400], "400 Bad Request — cannot reset with null/unissued token."),
            ("Verify password persisted in DB after reset (old password login returns 401)", [200], "Old password rejected 401; new password succeeds 200."),
        ]
    else:
        state_scenarios = [
            ("Pre-state baseline snapshot via read endpoint", [200], "200 OK capturing initial state."),
            ("State mutation followed by read-back persistence verification", [200], "200 OK and read-back reflects exact updated state."),
            ("Duplicate / idempotent operation state consistency", [200], "State remains consistent without unintended duplication."),
            ("Invalid state / partial failure triggers clean rollback", [400], "400 Bad Request and DB count remains unchanged."),
            ("Cross-user state isolation (User B unaffected by User A action)", [200], "User B state remains strictly isolated."),
        ]
    for title, exp, desc in state_scenarios:
        add("State Transition", title, body=copy.deepcopy(base_body), expected_status=exp, expected_desc=desc)

    # ---------------- DIMENSION 3: SECURITY (SEC-01..SEC-07) ----------------
    if ast.auth_required:
        add("Security", "Missing Authorization header (SEC-02)", sec_tag="SEC-02", headers={"Authorization": ""}, body=copy.deepcopy(base_body), expected_status=[401], expected_desc="401 Unauthorized JSON error.")
        add("Security", "Invalid garbage JWT token (SEC-02)", sec_tag="SEC-02", headers={"Authorization": "Bearer bad.jwt.token"}, body=copy.deepcopy(base_body), expected_status=[403], expected_desc="403 Forbidden JSON error.")
        add("Security", "Tampered JWT signature (SEC-02)", sec_tag="SEC-02", headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiJ9.eyJpZCI6MX0.BADSIG"}, body=copy.deepcopy(base_body), expected_status=[403], expected_desc="403 Forbidden JSON error.")
    if ast.required_role == "admin":
        add("Security", "Role Escalation: Valid normal user JWT calling Admin API (SEC-03 CRITICAL)", sec_tag="SEC-03", headers={"Authorization": "Bearer {{userToken}}"}, body=copy.deepcopy(base_body), expected_status=[403], expected_desc="403 Forbidden — must verify role === 'admin' (FR-12, SEC-03, OWASP API5).")

    # Injection, XSS, Mass Assignment, Malformed JSON, Wrong Content-Type, Entropy
    if base_body is not None:
        first_str = next((p.name for p in ast.params if p.location == "body" and p.data_type == "string"), None)
        if first_str:
            b_sqli = copy.deepcopy(base_body)
            b_sqli[first_str] = "' OR '1'='1'--"
            add("Security", f"SQL Injection classic OR payload in '{first_str}' (SEC-05)", sec_tag="SEC-05", body=b_sqli, expected_status=[400], expected_desc="400 Bad Request JSON error; parameterized query prevents SQL bypass.")

            b_union = copy.deepcopy(base_body)
            b_union[first_str] = "x' UNION SELECT 1,email,password FROM users--"
            add("Security", f"SQL Injection UNION payload in '{first_str}' (SEC-05/SEC-01)", sec_tag="SEC-05", body=b_union, expected_status=[400], expected_desc="400 Bad Request; zero credential leakage.")

            b_xss = copy.deepcopy(base_body)
            b_xss[first_str] = "<script>alert(1)</script>"
            add("Security", f"XSS script payload in '{first_str}' (SEC-04)", sec_tag="SEC-04", body=b_xss, expected_status=[400], expected_desc="400 Bad Request JSON; no unescaped HTML reflected.")

        b_mass = copy.deepcopy(base_body)
        b_mass["role"] = "admin"
        b_mass["is_admin"] = True
        add("Security", "Mass Assignment injection (role='admin', is_admin=true) (SEC-06)", sec_tag="SEC-06", body=b_mass, expected_status=[400], expected_desc="400 Bad Request or ignored; user role MUST NOT escalate.")

        if "reset-password" in ast.path:
            add("Security", "OTP brute-force / low-entropy 4-digit token check (SEC-07)", sec_tag="SEC-07", body={**base_body, "resetToken": "0000"}, expected_status=[400, 429], expected_desc="400/429 — OTP must be 6-digit high entropy with rate limit (FR-03, SEC-07).")
            add("Security", "Password not stored/returned in plaintext in response (SEC-01)", sec_tag="SEC-01", body=copy.deepcopy(base_body), expected_status=[200], expected_desc="200 OK; response body MUST NOT echo newPassword.")

        add("Security", "Malformed JSON syntax returns 400 JSON without HTML stack trace (OWASP API8)", sec_tag="SEC-04", raw_body='{"broken": ', expected_status=[400], expected_desc="400 Bad Request with Content-Type: application/json and no <pre> stack trace.")
        add("Security", "Wrong Content-Type text/plain rejected cleanly (RFC 9110)", sec_tag="SEC-04", headers={"Content-Type": "text/plain"}, raw_body="plain text payload", expected_status=[400, 415], expected_desc="400/415 JSON error; must not crash 500.")

    # ---------------- DIMENSION 4: STRICT SCHEMA VALIDATION ----------------
    add("Schema Validation", "200 OK response Content-Type is application/json and matches Ajv schema", body=copy.deepcopy(base_body), expected_status=[200], expected_desc="Strict Ajv schema validation with additionalProperties: false.")
    add("Schema Validation", "400 error response strictly conforms to {error: string} schema", body={}, expected_status=[400], expected_desc="400 JSON with required string 'error' and no stack trace.")
    add("Schema Validation", "Mandatory X-Student-Id header attached & latency < 1000ms", body=copy.deepcopy(base_body), expected_status=[200], expected_desc="Request header X-Student-Id present; responseTime < 1000ms.")
    add("Schema Validation", "No unexpected internal fields (password, reset_token, stack) in response", body=copy.deepcopy(base_body), expected_status=[200], expected_desc="Response contains zero sensitive internal DB fields.")

    return cases


def run_static_quality_gate(ast: EndpointAST, cases: List[GeneratedTC]) -> Tuple[List[GeneratedTC], List[str]]:
    warnings: List[str] = []
    deduped: List[GeneratedTC] = []
    seen = set()

    for tc in cases:
        sig = (tc.method, tc.url_path, json.dumps(tc.body, sort_keys=True) if tc.body is not None else tc.raw_body, tc.headers.get("Authorization", ""), tc.title[:28])
        if sig in seen:
            warnings.append(f"[DEDUP] Dropped duplicate case {tc.tc_id}: {tc.title}")
            continue
        seen.add(sig)

        if any(code >= 400 for code in tc.expected_status):
            if not any("application/json" in a for a in tc.assertions):
                tc.assertions.append("Assert Content-Type includes application/json and body has {error: string} (no HTML stack trace)")
                tc.flags.append("AUTO_JSON_ERROR_CONTRACT")
        deduped.append(tc)

    if len(deduped) < 35:
        warnings.append(f"[COVERAGE] Generated {len(deduped)} cases (< 35 HW06 minimum) — NEEDS_HUMAN_REVIEW to expand.")
    if ast.required_role == "admin" and not any(tc.sec_tag == "SEC-03" for tc in deduped):
        warnings.append("[CRITICAL] Missing SEC-03 non-admin JWT Role Escalation test case!")
    if not any(tc.dimension == "State Transition" for tc in deduped):
        warnings.append("[STATE] Missing State Transition test cases!")
    if not any("X-Student-Id" in tc.title for tc in deduped):
        warnings.append("[ATTRIBUTION] Missing explicit X-Student-Id assertion!")

    return deduped, warnings


def emit_markdown(ast: EndpointAST, cases: List[GeneratedTC], warnings: List[str], out_path: Path, student_id: str) -> None:
    by_dim: Dict[str, int] = {}
    for c in cases:
        by_dim[c.dimension] = by_dim.get(c.dimension, 0) + 1
    lines = [
        f"# Generated API Test Plan Draft — `{ast.method} {ast.path}`",
        "",
        f"- **Generated by:** `hw06-api-test-generator` (Reusable Agent Skill — Bloom-AI G9.5)",
        f"- **Timestamp:** `{dt.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}`",
        f"- **Student ID (`X-Student-Id`):** `{student_id}`",
        f"- **Endpoint Summary:** {ast.summary}",
        f"- **Auth Required:** `{ast.auth_required}` | **Required Role:** `{ast.required_role or 'public/any'}`",
        f"- **Total Test Cases Generated:** **{len(cases)}** ({', '.join(f'{k}: {v}' for k, v in by_dim.items())})",
        "",
        "## Static Quality Gate Report (Stage 4)",
        "",
    ]
    if warnings:
        for w in warnings:
            lines.append(f"- ⚠️ {w}")
    else:
        lines.append(f"- ✅ **ALL GATES PASSED:** `>= 35` test cases ({len(cases)}), zero duplicates, JSON error contract enforced on all negative cases, 4 dimensions covered.")
    lines += [
        "",
        "## Generated 4-Dimension Test Cases (Pending Human Audit)",
        "",
        "| TC ID | Dimension | SEC | Title | Expected HTTP | Expected Oracle | Audit Status |",
        "| :--- | :--- | :---: | :--- | :---: | :--- | :---: |",
    ]
    for tc in cases:
        codes = "/".join(str(x) for x in tc.expected_status)
        lines.append(f"| `{tc.tc_id}` | {tc.dimension} | {tc.sec_tag} | {tc.title} | `{codes}` | {tc.expected_desc} | `PENDING_HUMAN_AUDIT` |")
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def emit_postman(ast: EndpointAST, cases: List[GeneratedTC], out_path: Path, student_id: str) -> None:
    items = []
    for tc in cases:
        hdrs = [{"key": k, "value": v, "type": "text"} for k, v in tc.headers.items() if v]
        req: Dict[str, Any] = {"method": tc.method, "header": hdrs, "url": "{{baseUrl}}" + tc.url_path}
        if tc.raw_body is not None:
            req["body"] = {"mode": "raw", "raw": tc.raw_body}
        elif tc.body is not None:
            if not any(h["key"].lower() == "content-type" for h in hdrs):
                hdrs.append({"key": "Content-Type", "value": "application/json", "type": "text"})
            req["body"] = {"mode": "raw", "raw": json.dumps(tc.body, indent=2), "options": {"raw": {"language": "json"}}}

        test_lines = [
            f'pm.test("{tc.tc_id} | Expected HTTP status {tc.expected_status}", () => pm.expect({json.dumps(tc.expected_status)}).to.include(pm.response.code));',
            'pm.test("Content-Type is application/json (no HTML stack trace)", () => {',
            '  pm.expect(pm.response.headers.get("Content-Type") || "").to.include("application/json");',
            '  pm.expect(pm.response.text()).to.not.include("<pre>");',
            '});',
        ]
        items.append({"name": f"{tc.tc_id} | [{tc.dimension}] {tc.title}", "request": req, "event": [{"listen": "test", "script": {"type": "text/javascript", "exec": test_lines}}]})

    collection = {
        "info": {
            "name": f"Generated_{ast.method}_{ast.path.strip('/').replace('/', '_')}_{student_id}",
            "description": f"Auto-generated skeleton by hw06-api-test-generator for {ast.method} {ast.path} (Pending Human Audit).",
            "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
        },
        "event": [
            {
                "listen": "prerequest",
                "script": {
                    "type": "text/javascript",
                    "exec": [
                        f'const sid = pm.environment.get("studentId") || "{student_id}";',
                        'pm.request.headers.upsert({ key: "X-Student-Id", value: sid });',
                        'console.log("[" + sid + "] " + pm.request.method + " " + pm.request.url.toString());',
                    ],
                },
            }
        ],
        "variable": [
            {"key": "baseUrl", "value": ast.base_url},
            {"key": "studentId", "value": student_id},
        ],
        "item": items,
    }
    out_path.write_text(json.dumps(collection, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def emit_ai02_stub(ast: EndpointAST, cases: List[GeneratedTC], out_path: Path, student_id: str) -> None:
    ts = dt.datetime.now().strftime("%H:%M %d/%m/%Y")
    md = f"""# [AI-02] Auto-Generated AI Audit Stub — `{ast.method} {ast.path}`

- **Student ID:** `{student_id}`
- **Generated At:** `{ts}`
- **Generator Skill:** `hw06-api-test-generator` (OpenAPI 3.0.3 AST + 4-Dimension Planner + Static Quality Gate)
- **Generated Cases:** `{len(cases)}` (awaiting Human Audit tagging: `VALID / INVALID / INCOMPLETE`)

## Audit Table (Template FIT@HCMUS AI-02)

| (1) Prompt + Tool + Time | (2) AI Output Summary | (3) Verdict | (4) Reasoning (ISTQB / OWASP / RFC) | (5) Student Fix |
| :--- | :--- | :---: | :--- | :--- |
| Tool: `hw06-api-test-generator`<br>Time: `{ts}`<br>Input: `eshop-openapi.yaml` -> `{ast.method} {ast.path}` | Generated `{len(cases)}` test cases across Domain EP/BVA, State Transitions, Security (`SEC-01..SEC-07`), and Schema Validation + Postman Collection v2.1 skeleton. | `PENDING` | *[Student to evaluate against ISTQB FL §4.2–4.4, OWASP API Top 10, RFC 9110, and EShop SRS]* | *[Document corrections and >= 5 extended cases here]* |
"""
    out_path.write_text(md, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="HW06 Reusable AI-Driven API Test Generator")
    parser.add_argument("--spec", required=True, help="Path to OpenAPI 3.0.3 YAML file")
    parser.add_argument("--endpoint", required=True, help='Target endpoint, e.g. "POST /api/reset-password"')
    parser.add_argument("--out", required=True, help="Output directory")
    parser.add_argument("--student-id", default="23120233", help="Student ID for X-Student-Id header")
    args = parser.parse_args()

    spec_path = Path(args.spec)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    ast = parse_openapi(spec_path, args.endpoint)
    slug = re.sub(r"[^A-Z0-9]+", "", ast.path.split("/")[-1].upper())[:6] or "API"
    prefix = f"TC-{slug}"

    raw_cases = generate_4dim_tests(ast, prefix)
    cases, warnings = run_static_quality_gate(ast, raw_cases)

    emit_markdown(ast, cases, warnings, out_dir / "test_cases_draft.md", args.student_id)
    emit_postman(ast, cases, out_dir / "postman_skeleton.json", args.student_id)
    emit_ai02_stub(ast, cases, out_dir / "ai02_audit_stub.md", args.student_id)

    print(f"[hw06-api-test-generator] Parsed {ast.method} {ast.path} ({len(ast.params)} params)")
    print(f"[hw06-api-test-generator] Emitted {len(cases)} test cases ({len(warnings)} gate warnings) -> {out_dir}")
    for w in warnings:
        print("  WARNING:", w)
    return 0


if __name__ == "__main__":
    sys.exit(main())
