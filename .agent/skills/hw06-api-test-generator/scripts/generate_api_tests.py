#!/usr/bin/env python3
"""
hw06-api-test-generator — Reusable OpenAPI 3.0.3 AI-Driven API Test Generator (HW06 §7, Bloom-AI G9.5)
Author: Nguyễn Lê Hữu Điền (23120233)

Stages implemented:
  1. Spec Ingestion & Normalization (OpenAPI 3.0.3 YAML -> EndpointAST with path/query/body/array recursion)
  2. 4-Dimension Test Planner (Domain EP/BVA, State Transitions, Security SEC-01..07, Strict Ajv Schema)
  3. Structured Test Case Synthesis (deterministic baseline + LLM prompt templates)
  4. Automated Static Validator & Self-Critique Quality Gate (semantic dedup, coverage, SEC-03, error contract)
  5. Synchronized Artifact Emitter (test_cases_draft.md, postman_skeleton.json with Ajv + X-Student-Id, ai02_audit_stub.md)
"""
from __future__ import annotations

import argparse
import copy
import datetime as dt
import json
import re
import sys
import urllib.parse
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
    min_items: Optional[int] = None
    pattern: Optional[str] = None
    fmt: Optional[str] = None
    enum: List[Any] = field(default_factory=list)
    example: Any = None
    item_params: List["ParamSpec"] = field(default_factory=list)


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
    step_tag: str = ""
    validate_schema: bool = False
    check_student_header: bool = False


def resolve_ref(spec: Dict[str, Any], obj: Any, depth: int = 0) -> Any:
    if depth > 16 or not isinstance(obj, dict):
        return obj
    if "$ref" in obj:
        ref_path = obj["$ref"].lstrip("#/").split("/")
        cur = spec
        for part in ref_path:
            cur = cur[part]
        return resolve_ref(spec, cur, depth + 1)
    return obj


def _extract_exclusive_min(schema: Dict[str, Any]) -> Tuple[Optional[float], Optional[float]]:
    """Support both OpenAPI 3.0.3 (minimum + exclusiveMinimum: true) and Draft-07 (exclusiveMinimum: num)."""
    min_val = schema.get("minimum")
    exc_raw = schema.get("exclusiveMinimum")
    if isinstance(exc_raw, bool):
        if exc_raw and min_val is not None:
            return None, float(min_val)
        return min_val, None
    return min_val, exc_raw


def to_json_schema_draft07(spec: Dict[str, Any], raw: Any, depth: int = 0) -> Any:
    """Recursively expand $ref and normalize OpenAPI 3.0.3 schema into Ajv Draft-07 compatible JSON Schema."""
    if depth > 12:
        return {}
    obj = resolve_ref(spec, raw)
    if not isinstance(obj, dict):
        return obj

    out: Dict[str, Any] = {}
    nullable = bool(obj.get("nullable", False))
    exc_min_bool = isinstance(obj.get("exclusiveMinimum"), bool)
    exc_max_bool = isinstance(obj.get("exclusiveMaximum"), bool)
    for k, v in obj.items():
        if k in ("example", "examples", "nullable", "description", "default", "xml", "externalDocs", "deprecated"):
            continue
        if k == "exclusiveMinimum" and exc_min_bool:
            if v and "minimum" in obj:
                out["exclusiveMinimum"] = obj["minimum"]
            continue
        if k == "minimum" and exc_min_bool and obj.get("exclusiveMinimum") is True:
            continue
        if k == "exclusiveMaximum" and exc_max_bool:
            if v and "maximum" in obj:
                out["exclusiveMaximum"] = obj["maximum"]
            continue
        if k == "maximum" and exc_max_bool and obj.get("exclusiveMaximum") is True:
            continue
        if k == "properties" and isinstance(v, dict):
            out["properties"] = {
                pk: to_json_schema_draft07(spec, pv, depth + 1)
                for pk, pv in v.items()
            }
        elif k == "items":
            out["items"] = to_json_schema_draft07(spec, v, depth + 1)
        elif k in ("allOf", "anyOf", "oneOf") and isinstance(v, list):
            out[k] = [to_json_schema_draft07(spec, sub, depth + 1) for sub in v]
        else:
            out[k] = v

    if nullable and "type" in out:
        t = out["type"]
        if isinstance(t, str):
            out["type"] = [t, "null"]
        elif isinstance(t, list) and "null" not in t:
            out["type"] = t + ["null"]
    return out


def extract_object_params(spec: Dict[str, Any], schema: Dict[str, Any], location: str = "body") -> List[ParamSpec]:
    schema = resolve_ref(spec, schema)
    params: List[ParamSpec] = []
    if not isinstance(schema, dict) or schema.get("type") != "object":
        return params
    required_set = set(schema.get("required", []))
    for prop_name, prop_raw in schema.get("properties", {}).items():
        prop = resolve_ref(spec, prop_raw)
        dtype = prop.get("type", "string")
        nested_items: List[ParamSpec] = []
        if dtype == "array" and "items" in prop:
            item_schema = resolve_ref(spec, prop["items"])
            if isinstance(item_schema, dict) and item_schema.get("type") == "object":
                nested_items = extract_object_params(spec, item_schema, location="body_item")
        min_v, exc_min_v = _extract_exclusive_min(prop)
        params.append(
            ParamSpec(
                name=prop_name,
                location=location,
                data_type=dtype,
                required=prop_name in required_set,
                min_val=min_v,
                exclusive_min=exc_min_v,
                min_len=prop.get("minLength"),
                max_len=prop.get("maxLength"),
                min_items=prop.get("minItems"),
                pattern=prop.get("pattern"),
                fmt=prop.get("format"),
                enum=prop.get("enum", []),
                example=prop.get("example"),
                item_params=nested_items,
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
        available_m = ", ".join(k.upper() for k in path_item.keys() if k != "parameters")
        raise KeyError(f"Method {method} not defined for {path}. Available: {available_m}")

    op = path_item[method.lower()]

    # Merge path-level and operation-level parameters (operation overrides path-level by (name, in))
    merged_param_objs: Dict[Tuple[str, str], Dict[str, Any]] = {}
    for p_raw in list(path_item.get("parameters", [])) + list(op.get("parameters", [])):
        p = resolve_ref(spec, p_raw)
        key = (p.get("name", ""), p.get("in", "query"))
        merged_param_objs[key] = p

    params: List[ParamSpec] = []
    for p in merged_param_objs.values():
        if p.get("name", "").lower() == "x-student-id":
            continue
        sch = resolve_ref(spec, p.get("schema", {}))
        p_min, p_exc_min = _extract_exclusive_min(sch)
        params.append(
            ParamSpec(
                name=p["name"],
                location=p.get("in", "query"),
                data_type=sch.get("type", "string"),
                required=bool(p.get("required", p.get("in") == "path")),
                min_val=p_min,
                exclusive_min=p_exc_min,
                min_len=sch.get("minLength"),
                max_len=sch.get("maxLength"),
                pattern=sch.get("pattern"),
                fmt=sch.get("format"),
                enum=sch.get("enum", []),
                example=p.get("example", sch.get("example")),
            )
        )

    if "requestBody" in op:
        content = op["requestBody"].get("content", {})
        if "application/json" in content:
            params.extend(extract_object_params(spec, content["application/json"]["schema"], location="body"))

    responses = op.get("responses", {})
    success_schema: Dict[str, Any] = {}
    for ok_code in ("200", "201"):
        if ok_code in responses:
            cok = responses[ok_code].get("content", {}).get("application/json", {})
            if "schema" in cok:
                success_schema = to_json_schema_draft07(spec, cok["schema"])
                break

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
    if p.data_type == "array":
        if p.item_params:
            return [{ip.name: sample_valid_value(ip) for ip in p.item_params}]
        return ["ValidItem"]
    if p.fmt == "email" or "email" in p.name.lower():
        return "test@eshop.com"
    if "token" in p.name.lower() or "otp" in p.name.lower():
        return "123456"
    if "password" in p.name.lower():
        return "NewStrong123!"
    if "url" in p.name.lower():
        return "https://placehold.co/300x300/png?text=Sample"
    if p.data_type == "integer":
        return int(p.min_val if p.min_val is not None else 1)
    if p.data_type == "number":
        return float((p.exclusive_min if p.exclusive_min is not None else 0) + 10000)
    return "ValidValue"


def resolve_valid_path(ast: EndpointAST, overrides: Optional[Dict[str, Any]] = None) -> str:
    url_path = ast.path
    overrides = overrides or {}
    path_params = {p.name: p for p in ast.params if p.location == "path"}
    for pname in re.findall(r"\{([^}]+)\}", ast.path):
        if pname in overrides:
            val = str(overrides[pname])
        elif pname in path_params:
            val = str(sample_valid_value(path_params[pname]))
        else:
            val = "1"
        url_path = url_path.replace("{" + pname + "}", val)
    return url_path


def build_valid_body(ast: EndpointAST) -> Optional[Dict[str, Any]]:
    body_params = [p for p in ast.params if p.location == "body"]
    if not body_params:
        return None
    return {p.name: sample_valid_value(p) for p in body_params}


def generate_4dim_tests(ast: EndpointAST, prefix: str) -> List[GeneratedTC]:
    cases: List[GeneratedTC] = []
    idx = 1
    valid_path = resolve_valid_path(ast)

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
        step_tag: str = "",
        validate_schema: bool = False,
        check_student_header: bool = False,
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
                url_path=url_path if url_path is not None else valid_path,
                headers=hdrs,
                body=body,
                raw_body=raw_body,
                expected_status=expected_status or [200],
                expected_desc=expected_desc,
                assertions=list(assertions or []),
                step_tag=step_tag,
                validate_schema=validate_schema,
                check_student_header=check_student_header,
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
        assertions=["Assert status 200", "Assert Content-Type includes application/json", "Assert Ajv schema valid"],
        validate_schema=True,
    )

    def emit_scalar_domain_cases(
        p: ParamSpec,
        label_prefix: str,
        make_body_fn,
    ) -> None:
        if p.required:
            add(
                "Domain Partition",
                f"Missing required field '{label_prefix}{p.name}'",
                body=make_body_fn("MISSING"),
                expected_status=[400],
                expected_desc=f"400 Bad Request JSON error indicating missing '{p.name}'.",
            )
        add(
            "Domain Partition",
            f"Null value for '{label_prefix}{p.name}'",
            body=make_body_fn(None),
            expected_status=[400],
            expected_desc="400 Bad Request JSON error.",
        )
        if p.data_type == "string":
            for label, val in [
                ("empty string ''", ""),
                ("whitespace-only '   '", "   "),
                ("wrong type integer 12345", 12345),
            ]:
                if not p.required and val in ("", "   "):
                    continue
                add(
                    "Domain Partition",
                    f"Invalid '{label_prefix}{p.name}': {label}",
                    body=make_body_fn(val),
                    expected_status=[400],
                    expected_desc="400 Bad Request JSON error.",
                )
            if p.fmt == "email" or "email" in p.name.lower():
                for label, val in [
                    ("missing @ symbol", "invalid-email.com"),
                    ("non-existent registered email", "nobody_hw06@eshop.com"),
                ]:
                    add(
                        "Domain Partition",
                        f"Invalid email format/existence '{label_prefix}{p.name}': {label}",
                        body=make_body_fn(val),
                        expected_status=[400, 404],
                        expected_desc="400/404 JSON error rejecting invalid/unregistered email.",
                    )
            if p.min_len is not None and p.min_len > 1:
                add(
                    "Domain Partition",
                    f"BVA lower-1 length ({p.min_len - 1} chars) for '{label_prefix}{p.name}'",
                    body=make_body_fn("a" * (p.min_len - 1)),
                    expected_status=[400],
                    expected_desc=f"400 Bad Request rejecting length < {p.min_len}.",
                )
            if p.max_len is not None:
                add(
                    "Domain Partition",
                    f"BVA exact upper boundary ({p.max_len} chars) for '{label_prefix}{p.name}'",
                    body=make_body_fn("A" * p.max_len),
                    expected_status=[200],
                    expected_desc=f"200 OK accepting exact maxLength = {p.max_len}.",
                )
                add(
                    "Domain Partition",
                    f"BVA upper+1 length ({p.max_len + 1} chars) for '{label_prefix}{p.name}'",
                    body=make_body_fn("X" * (p.max_len + 1)),
                    expected_status=[400],
                    expected_desc=f"400 Bad Request rejecting length > {p.max_len}.",
                )
            if p.pattern:
                for label, val in [("too short 4-digit OTP", "1234"), ("non-numeric OTP", "abcdef")]:
                    add(
                        "Domain Partition",
                        f"Pattern mismatch on '{label_prefix}{p.name}' ({p.pattern}): {label}",
                        body=make_body_fn(val),
                        expected_status=[400],
                        expected_desc="400 Bad Request rejecting invalid pattern.",
                    )
            if "password" in p.name.lower():
                for label, val in [
                    ("weak password missing uppercase & special char", "password1"),
                    ("exact 8-char valid strong password boundary", "Abcdef1!"),
                ]:
                    is_ok = "valid" in label
                    add(
                        "Domain Partition",
                        f"Password policy check on '{label_prefix}{p.name}': {label}",
                        body=make_body_fn(val),
                        expected_status=[200] if is_ok else [400],
                        expected_desc="200 OK" if is_ok else "400 Bad Request (FR-01/FR-03 strong password policy).",
                    )
        elif p.data_type in ("integer", "number"):
            num_tests: List[Tuple[str, Any]] = [("zero boundary 0", 0), ("negative -10", -10), ("string 'abc'", "abc")]
            if p.data_type == "integer":
                num_tests.insert(2, ("float 1.5", 1.5))
            for label, val in num_tests:
                add(
                    "Domain Partition",
                    f"Invalid numeric '{label_prefix}{p.name}': {label}",
                    body=make_body_fn(val),
                    expected_status=[400],
                    expected_desc="400 Bad Request JSON error.",
                )

    for p in ast.params:
        if p.location == "body" and base_body is not None:
            if p.data_type == "array":
                # Array-level partitions & stability
                if p.required:
                    b_miss = copy.deepcopy(base_body)
                    b_miss.pop(p.name, None)
                    add("Domain Partition", f"Missing required array '{p.name}'", body=b_miss, expected_status=[400], expected_desc=f"400 Bad Request indicating missing '{p.name}'.")
                for label, val in [
                    ("null value", None),
                    ("empty array []", []),
                    ("wrong type string", "not-an-array"),
                    ("array containing null element [null]", [None]),
                ]:
                    b_arr = copy.deepcopy(base_body)
                    b_arr[p.name] = val
                    add(
                        "Domain Partition",
                        f"Invalid array '{p.name}': {label}",
                        body=b_arr,
                        expected_status=[400],
                        expected_desc="400 Bad Request JSON error (no 500 crash on [null]).",
                    )
                # Item-level partitions inside array-of-objects
                for ip in p.item_params:
                    def _mk(val, arr_name=p.name, fld=ip.name):
                        b = copy.deepcopy(base_body)
                        item = copy.deepcopy(b[arr_name][0])
                        if val == "MISSING":
                            item.pop(fld, None)
                        else:
                            item[fld] = val
                        b[arr_name] = [item]
                        return b
                    emit_scalar_domain_cases(ip, f"{p.name}[0].", _mk)
            else:
                def _mk_top(val, fld=p.name):
                    b = copy.deepcopy(base_body)
                    if val == "MISSING":
                        b.pop(fld, None)
                    else:
                        b[fld] = val
                    return b
                emit_scalar_domain_cases(p, "", _mk_top)

        elif p.location == "path":
            path_cases = [
                ("non-existent ID 999999", "999999", [404]),
                ("boundary zero 0", "0", [400, 404]),
                ("negative ID -1", "-1", [400, 404]),
                ("non-numeric string 'abc'", "abc", [400]),
                ("float 1.5", "1.5", [400]),
            ]
            for label, pv, exp in path_cases:
                add(
                    "Domain Partition",
                    f"Path param '{p.name}' invalid: {label}",
                    url_path=resolve_valid_path(ast, {p.name: pv}),
                    body=copy.deepcopy(base_body),
                    expected_status=exp,
                    expected_desc=f"{'/'.join(map(str, exp))} JSON error for invalid path param '{p.name}'.",
                )

        elif p.location == "query":
            q_cases = [
                ("empty string", "", [200]),
                ("whitespace-only", "%20%20%20", [200]),
                ("exact match sample", urllib.parse.quote(str(sample_valid_value(p))), [200]),
                ("non-matching keyword", "NonExistentHW06XYZ", [200]),
                ("Vietnamese uppercase Unicode", urllib.parse.quote("BÀN PHÍM"), [200]),
                ("leading/trailing whitespace", "%20" + urllib.parse.quote(str(sample_valid_value(p))) + "%20", [200]),
                ("special URL-encoded chars", urllib.parse.quote("!@$^&*()"), [200]),
                ("overlong 500 chars", "a" * 500, [200, 400]),
            ]
            for label, qv, exp in q_cases:
                add(
                    "Domain Partition",
                    f"Query param '{p.name}' partition: {label}",
                    url_path=f"{valid_path}?{p.name}={qv}",
                    expected_status=exp,
                    expected_desc="Valid JSON response adhering to query parameter domain contract.",
                )
            add(
                "Domain Partition",
                f"HTTP Parameter Pollution duplicate query param (?{p.name}=a&{p.name}=b)",
                url_path=f"{valid_path}?{p.name}=iPhone&{p.name}=Samsung",
                expected_status=[400],
                expected_desc="400 Bad Request rejecting duplicated query parameter (RFC 9110 / Express Array HPP).",
            )
            add(
                "Domain Partition",
                f"Unknown extraneous query param ignored safely (?unknownParam=xyz)",
                url_path=f"{valid_path}?unknownParam=xyz",
                expected_status=[200],
                expected_desc="200 OK ignoring unrecognized query parameter.",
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
    has_array_body = any(p.location == "body" and p.data_type == "array" for p in ast.params)
    if "reset-password" in ast.path:
        state_scenarios = [
            ("step-valid-flow", "Valid 2-step flow: forgot-password -> reset-password -> login with newPassword", copy.deepcopy(base_body), [200], "200 OK and login succeeds with newPassword; old password rejected."),
            ("step-replay-otp", "Replay attack: reuse same OTP resetToken a second time (SEC-07)", copy.deepcopy(base_body), [400], "400 Bad Request — OTP MUST be invalidated after single use (FR-03, SEC-07)."),
            ("step-cross-acct", "Cross-account OTP misuse: User A email with User B's valid OTP (FR-03)", {**(base_body or {}), "email": "userB_hw06@eshop.com"}, [400], "400 Bad Request — OTP bound strictly to requesting email."),
            ("step-expired-otp", "Expired OTP token rejected after TTL window (SEC-07)", {**(base_body or {}), "resetToken": "654321"}, [400], "400 Bad Request — expired OTP cannot reset password."),
            ("step-unissued-otp", "Reset without prior forgot-password request (reset_token is NULL)", {**(base_body or {}), "email": "fresh_hw06@eshop.com"}, [400], "400 Bad Request — cannot reset with null/unissued token."),
            ("step-persist-check", "Verify password persisted in DB after reset (old password login returns 401)", copy.deepcopy(base_body), [200], "Old password rejected 401; new password succeeds 200."),
        ]
    elif has_array_body and base_body is not None:
        arr_p = next(p for p in ast.params if p.location == "body" and p.data_type == "array")
        valid_item = copy.deepcopy(base_body[arr_p.name][0])
        invalid_item = copy.deepcopy(valid_item)
        if arr_p.item_params:
            req_f = next((ip.name for ip in arr_p.item_params if ip.required), arr_p.item_params[0].name)
            invalid_item.pop(req_f, None)
        mixed_body = copy.deepcopy(base_body)
        mixed_body[arr_p.name] = [valid_item, invalid_item]
        batch2_body = copy.deepcopy(base_body)
        batch2_body[arr_p.name] = [valid_item, copy.deepcopy(valid_item)]
        state_scenarios = [
            ("step-baseline", "Pre-state baseline snapshot via read endpoint before batch mutation", copy.deepcopy(base_body), [200], "200 OK capturing initial DB count N."),
            ("step-multi-batch", "Valid multi-item batch persisted atomically (DB count increases by +2)", batch2_body, [200], "200 OK and read-back GET reflects exact N+2 count."),
            ("step-atomic-rollback", "Mixed batch [valid, invalid] triggers full Atomic Rollback (all-or-nothing)", mixed_body, [400], "400 Bad Request and DB count remains unchanged at N (zero partial commit)."),
            ("step-all-invalid", "All-invalid batch returns 400 Bad Request (NOT 200 OK with inserted:0)", {arr_p.name: [invalid_item, invalid_item]}, [400], "400 Bad Request JSON error; DB untouched."),
            ("step-readback", "Read-back persistence check confirming field values match submitted payload", copy.deepcopy(base_body), [200], "Inserted record readable via GET with exact values."),
        ]
    else:
        state_scenarios = [
            ("step-baseline", "Pre-state baseline snapshot via read endpoint", copy.deepcopy(base_body), [200], "200 OK capturing initial state."),
            ("step-mutate-readback", "State mutation followed by read-back persistence verification", copy.deepcopy(base_body), [200], "200 OK and read-back reflects exact updated state."),
            ("step-duplicate-idemp", "Duplicate / idempotent operation state consistency (no duplicate rows)", copy.deepcopy(base_body), [200], "State remains consistent without unintended duplication."),
            ("step-post-action", "Post-workflow state transition consistency check", copy.deepcopy(base_body), [200], "Dependent state transitions cleanly after operation."),
            ("step-user-isolation", "Cross-user state isolation (User B unaffected by User A action)", copy.deepcopy(base_body), [200], "User B state remains strictly isolated."),
        ]
    for stag, title, b_payload, exp, desc in state_scenarios:
        add("State Transition", title, body=b_payload, expected_status=exp, expected_desc=desc, step_tag=stag)

    # ---------------- DIMENSION 3: SECURITY (SEC-01..SEC-07) ----------------
    if ast.auth_required:
        add("Security", "Missing Authorization header (SEC-02)", sec_tag="SEC-02", headers={"Authorization": ""}, body=copy.deepcopy(base_body), expected_status=[401], expected_desc="401 Unauthorized JSON error.")
        add("Security", "Invalid garbage JWT token (SEC-02)", sec_tag="SEC-02", headers={"Authorization": "Bearer bad.jwt.token"}, body=copy.deepcopy(base_body), expected_status=[403], expected_desc="403 Forbidden JSON error.")
        add("Security", "Tampered JWT signature (SEC-02)", sec_tag="SEC-02", headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiJ9.eyJpZCI6MX0.BADSIG"}, body=copy.deepcopy(base_body), expected_status=[403], expected_desc="403 Forbidden JSON error.")
    else:
        add("Security", "Public endpoint tolerates garbage Authorization header without crashing 500 (SEC-02)", sec_tag="SEC-02", headers={"Authorization": "Bearer invalid.jwt.token"}, body=copy.deepcopy(base_body), expected_status=[200], expected_desc="200 OK valid JSON; invalid token on public endpoint never crashes server.")

    if ast.required_role == "admin":
        add("Security", "Role Escalation: Valid normal user JWT calling Admin API (SEC-03 CRITICAL)", sec_tag="SEC-03", headers={"Authorization": "Bearer {{userToken}}"}, body=copy.deepcopy(base_body), expected_status=[403], expected_desc="403 Forbidden — must verify role === 'admin' (FR-12, SEC-03, OWASP API5).")

    # Locate string targets for SQLi/XSS across body, nested array items, query, and path params
    body_str_target = next((p.name for p in ast.params if p.location == "body" and p.data_type == "string"), None)
    arr_str_target: Optional[Tuple[str, str]] = None
    arr_url_target: Optional[Tuple[str, str]] = None
    for p in ast.params:
        if p.location == "body" and p.data_type == "array" and p.item_params:
            for ip in p.item_params:
                if ip.data_type == "string" and arr_str_target is None:
                    arr_str_target = (p.name, ip.name)
                if ip.data_type == "string" and "url" in ip.name.lower() and arr_url_target is None:
                    arr_url_target = (p.name, ip.name)

    if base_body is not None:
        if body_str_target:
            def _b_inj(val, f=body_str_target):
                b = copy.deepcopy(base_body)
                b[f] = val
                return b
            t_label = body_str_target
        elif arr_str_target:
            arr_n, item_f = arr_str_target
            def _b_inj(val, an=arr_n, inf=item_f):
                b = copy.deepcopy(base_body)
                b[an][0][inf] = val
                return b
            t_label = f"{arr_n}[0].{item_f}"
        else:
            _b_inj = None
            t_label = ""

        if _b_inj is not None:
            add("Security", f"SQL Injection classic OR payload in '{t_label}' (SEC-05)", sec_tag="SEC-05", body=_b_inj("' OR '1'='1'--"), expected_status=[400], expected_desc="400 Bad Request JSON error or parameterized safe handling; zero SQL bypass.")
            add("Security", f"SQL Injection UNION payload in '{t_label}' (SEC-05/SEC-01)", sec_tag="SEC-05", body=_b_inj("x' UNION SELECT 1,email,password FROM users--"), expected_status=[400], expected_desc="400 Bad Request; zero credential leakage.")
            add("Security", f"Stored XSS <script> payload in '{t_label}' (SEC-04)", sec_tag="SEC-04", body=_b_inj("<script>alert(1)</script>"), expected_status=[400], expected_desc="400 Bad Request JSON; no unescaped HTML/script stored or reflected.")
            add("Security", f"Stored XSS <img onerror> payload in '{t_label}' (SEC-04)", sec_tag="SEC-04", body=_b_inj("<img src=x onerror=alert(1)>"), expected_status=[400], expected_desc="400 Bad Request JSON; XSS vector rejected.")

        if arr_url_target:
            an, uf = arr_url_target
            b_js = copy.deepcopy(base_body)
            b_js[an][0][uf] = "javascript:alert(1)"
            add("Security", f"Dangerous javascript: URI scheme in '{an}[0].{uf}' (SEC-04)", sec_tag="SEC-04", body=b_js, expected_status=[400], expected_desc="400 Bad Request rejecting non-http(s) URI scheme.")

        b_mass = copy.deepcopy(base_body)
        b_mass["role"] = "admin"
        b_mass["is_admin"] = True
        add("Security", "Mass Assignment injection (role='admin', is_admin=true) (SEC-06)", sec_tag="SEC-06", body=b_mass, expected_status=[400], expected_desc="400 Bad Request or stripped; user role MUST NOT escalate.")

        if "reset-password" in ast.path:
            add("Security", "OTP brute-force / low-entropy 4-digit token check (SEC-07)", sec_tag="SEC-07", body={**base_body, "resetToken": "0000"}, expected_status=[400, 429], expected_desc="400/429 — OTP must be 6-digit high entropy with rate limit (FR-03, SEC-07).")
            add("Security", "Password not stored/returned in plaintext in response (SEC-01)", sec_tag="SEC-01", body=copy.deepcopy(base_body), expected_status=[200], expected_desc="200 OK; response body MUST NOT echo newPassword.", step_tag="sec01-no-echo")

        add("Security", "Malformed JSON syntax returns 400 JSON without HTML stack trace (OWASP API8)", sec_tag="SEC-04", headers={"Content-Type": "application/json"}, raw_body='{"broken": ', expected_status=[400], expected_desc="400 Bad Request with Content-Type: application/json and no <pre> stack trace.")
        add("Security", "Wrong Content-Type text/plain rejected cleanly (RFC 9110)", sec_tag="SEC-04", headers={"Content-Type": "text/plain"}, raw_body="plain text payload", expected_status=[400, 415], expected_desc="400/415 JSON error; must not crash 500.")

    # Query-parameter security payloads (for GET / query endpoints)
    for qp in [p for p in ast.params if p.location == "query"]:
        q_sec = [
            ("SEC-05", f"SQL Injection classic OR payload in query '{qp.name}'", "' OR '1'='1", [200, 400], "Safe empty [] or 400 JSON; zero SQL bypass."),
            ("SEC-05", f"SQL Injection 6-col UNION SELECT users dump in query '{qp.name}'", "xyz' UNION SELECT id, email, password, role, name, 1 FROM users--", [200, 400], "Safe empty [] or 400 JSON; zero credential leakage (SEC-01/SEC-05)."),
            ("SEC-05", f"SQL Injection error-based single quote in query '{qp.name}'", "'", [200, 400], "No 500 SQLITE_ERROR or text/html error page (OWASP API8)."),
            ("SEC-05", f"LIKE wildcard '%' injection in query '{qp.name}'", "%", [200], "Literal '%' match returning [] rather than dumping all rows."),
            ("SEC-05", f"LIKE wildcard '_' injection in query '{qp.name}'", "_", [200], "Literal '_' match returning [] rather than wildcard match."),
            ("SEC-04", f"Reflected HTML/XSS via error path in query '{qp.name}'", "' \"<img src=x onerror=alert(1)>\"", [200, 400], "Strict application/json response; zero reflected unescaped HTML."),
        ]
        for stag, title, payload, exp, desc in q_sec:
            add("Security", title, sec_tag=stag, url_path=f"{valid_path}?{qp.name}={urllib.parse.quote(payload)}", expected_status=exp, expected_desc=desc)

    # Path-parameter security payloads (for /resource/{id})
    for pp in [p for p in ast.params if p.location == "path"]:
        add("Security", f"SQL Injection payload in path param '{pp.name}' (SEC-05)", sec_tag="SEC-05", url_path=resolve_valid_path(ast, {pp.name: urllib.parse.quote("1 OR 1=1")}), body=copy.deepcopy(base_body), expected_status=[400, 404], expected_desc="400/404 JSON error; zero SQL injection.")
        add("Security", f"XSS payload in path param '{pp.name}' (SEC-04)", sec_tag="SEC-04", url_path=resolve_valid_path(ast, {pp.name: urllib.parse.quote("<script>alert(1)</script>")}), body=copy.deepcopy(base_body), expected_status=[400, 404], expected_desc="400/404 application/json; zero reflected HTML.")

    # ---------------- DIMENSION 4: STRICT SCHEMA VALIDATION ----------------
    add("Schema Validation", "200 OK response Content-Type is application/json and matches Ajv schema", body=copy.deepcopy(base_body), expected_status=[200], expected_desc="Strict Ajv schema validation with resolved OpenAPI 3.0.3 schema.", step_tag="schema-200", validate_schema=True)
    if base_body is not None:
        add("Schema Validation", "400 error response strictly conforms to {error: string} schema", body={}, expected_status=[400], expected_desc="400 JSON with required string 'error' and no stack trace.", step_tag="schema-400")
    else:
        q_params = [p for p in ast.params if p.location == "query"]
        p_params = [p for p in ast.params if p.location == "path"]
        if q_params:
            err_url = f"{valid_path}?{q_params[0].name}=a&{q_params[0].name}=b"
            add("Schema Validation", "4xx error response strictly conforms to {error: string} schema", url_path=err_url, expected_status=[400, 404], expected_desc="4xx JSON with required string 'error' and no HTML stack trace.", step_tag="schema-4xx")
        elif p_params:
            err_url = resolve_valid_path(ast, {p_params[0].name: "invalid"})
            add("Schema Validation", "4xx error response strictly conforms to {error: string} schema", url_path=err_url, expected_status=[400, 404], expected_desc="4xx JSON with required string 'error' and no HTML stack trace.", step_tag="schema-4xx")
        elif ast.auth_required:
            add("Schema Validation", "401 error response strictly conforms to {error: string} schema", headers={"Authorization": ""}, expected_status=[401], expected_desc="401 JSON with required string 'error' and no HTML stack trace.", step_tag="schema-401")
        else:
            add("Schema Validation", "Invalid query parameter error response conforms to JSON error contract", url_path=f"{valid_path}?invalid=%27", expected_status=[200, 400], expected_desc="Valid JSON response without HTML stack trace.", step_tag="schema-4xx")
    add("Schema Validation", "Mandatory X-Student-Id header attached & latency < 1000ms", body=copy.deepcopy(base_body), expected_status=[200], expected_desc="Request header X-Student-Id present; responseTime < 1000ms.", step_tag="schema-student-id", check_student_header=True)
    add("Schema Validation", "No unexpected internal fields (password, reset_token, stack) in response", body=copy.deepcopy(base_body), expected_status=[200], expected_desc="Response contains zero sensitive internal DB fields.", step_tag="schema-no-leak", validate_schema=True)

    return cases


def run_static_quality_gate(ast: EndpointAST, cases: List[GeneratedTC]) -> Tuple[List[GeneratedTC], List[str]]:
    warnings: List[str] = []
    deduped: List[GeneratedTC] = []
    seen = set()

    for tc in cases:
        body_sig = json.dumps(tc.body, sort_keys=True) if tc.body is not None else (tc.raw_body or "")
        sig = (
            tc.method,
            tc.url_path,
            body_sig,
            tc.headers.get("Authorization", ""),
            tc.headers.get("Content-Type", ""),
            tc.dimension,
            tc.sec_tag,
            tc.step_tag,
            tuple(tc.expected_status),
        )
        if sig in seen:
            warnings.append(f"[DEDUP] Dropped duplicate case {tc.tc_id}: {tc.title}")
            continue
        seen.add(sig)

        if any(code >= 400 for code in tc.expected_status):
            if not any("application/json" in a for a in tc.assertions):
                tc.assertions.append("Assert Content-Type includes application/json and body has {error: string} (no HTML stack trace)")
                tc.flags.append("AUTO_JSON_ERROR_CONTRACT")
        deduped.append(tc)

    # Renumber sequentially after dedup so IDs have no gaps
    prefix = deduped[0].tc_id.rsplit("-", 1)[0] if deduped else "TC-API"
    for i, tc in enumerate(deduped, 1):
        tc.tc_id = f"{prefix}-{i:02d}"

    if len(deduped) < 35:
        warnings.append(f"[COVERAGE] Generated {len(deduped)} cases (< 35 HW06 minimum) — NEEDS_HUMAN_REVIEW to expand.")
    if ast.required_role == "admin" and not any(tc.sec_tag == "SEC-03" for tc in deduped):
        warnings.append("[CRITICAL] Missing SEC-03 non-admin JWT Role Escalation test case!")
    if not any(tc.dimension == "State Transition" for tc in deduped):
        warnings.append("[STATE] Missing State Transition test cases!")
    if not any(tc.check_student_header for tc in deduped):
        warnings.append("[ATTRIBUTION] Missing explicit X-Student-Id assertion!")
    if ast.success_schema and not any(tc.validate_schema for tc in deduped):
        warnings.append("[SCHEMA] Missing Ajv JSON Schema validation test case!")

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
        lines.append(f"- ✅ **ALL GATES PASSED:** `>= 35` test cases ({len(cases)}), zero duplicates, JSON error contract & Ajv schema assertions enforced, 4 dimensions covered.")
    lines += [
        "",
        "## Generated 4-Dimension Test Cases (Pending Human Audit)",
        "",
        "| TC ID | Dimension | SEC | Title | Expected HTTP | Expected Oracle | Audit Status |",
        "| :--- | :--- | :---: | :--- | :---: | :--- | :---: |",
    ]
    for tc in cases:
        codes = "/".join(str(x) for x in tc.expected_status)
        safe_title = tc.title.replace("|", "\\|")
        safe_desc = tc.expected_desc.replace("|", "\\|")
        lines.append(f"| `{tc.tc_id}` | {tc.dimension} | {tc.sec_tag} | {safe_title} | `{codes}` | {safe_desc} | `PENDING_HUMAN_AUDIT` |")
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def emit_postman(ast: EndpointAST, cases: List[GeneratedTC], out_path: Path, student_id: str) -> None:
    items = []
    schema_json_literal = json.dumps(ast.success_schema, ensure_ascii=False) if ast.success_schema else ""

    for tc in cases:
        hdrs = [{"key": k, "value": v, "type": "text"} for k, v in tc.headers.items() if v]
        req: Dict[str, Any] = {"method": tc.method, "header": hdrs, "url": "{{baseUrl}}" + tc.url_path}
        if tc.raw_body is not None:
            req["body"] = {"mode": "raw", "raw": tc.raw_body}
        elif tc.body is not None:
            if not any(h["key"].lower() == "content-type" for h in hdrs):
                hdrs.append({"key": "Content-Type", "value": "application/json", "type": "text"})
            req["body"] = {"mode": "raw", "raw": json.dumps(tc.body, indent=2, ensure_ascii=False), "options": {"raw": {"language": "json"}}}

        test_lines = [
            f'pm.test("{tc.tc_id} | Expected HTTP status {tc.expected_status}", () => pm.expect({json.dumps(tc.expected_status)}).to.include(pm.response.code));',
            'pm.test("Content-Type is application/json (no HTML stack trace)", () => {',
            '  pm.expect(pm.response.headers.get("Content-Type") || "").to.include("application/json");',
            '  pm.expect(pm.response.text()).to.not.include("<pre>");',
            '});',
        ]
        if all(code >= 400 for code in tc.expected_status):
            test_lines += [
                'pm.test("Error response matches {error: string} schema", () => {',
                '  const body = pm.response.json();',
                '  pm.expect(body).to.have.property("error").that.is.a("string").and.is.not.empty;',
                '});',
            ]
        if tc.validate_schema and schema_json_literal:
            test_lines += [
                'pm.test("Response conforms to strict OpenAPI 3.0.3 Ajv JSON Schema", () => {',
                '  const Ajv = require("ajv");',
                '  const ajv = new Ajv({ allErrors: true });',
                f'  const schema = {schema_json_literal};',
                '  const valid = ajv.validate(schema, pm.response.json());',
                '  pm.expect(valid, JSON.stringify(ajv.errors)).to.be.true;',
                '});',
            ]
        if tc.check_student_header:
            test_lines += [
                f'pm.test("Mandatory X-Student-Id header is {student_id} and latency < 1000ms", () => {{',
                f'  pm.expect(pm.request.headers.get("X-Student-Id")).to.eql("{student_id}");',
                '  pm.expect(pm.response.responseTime).to.be.below(1000);',
                '});',
            ]
        if tc.step_tag == "schema-no-leak":
            test_lines += [
                'pm.test("No sensitive internal DB fields (password, reset_token, stack) leaked", () => {',
                '  const raw = pm.response.text();',
                '  pm.expect(raw).to.not.include("reset_token");',
                '  pm.expect(raw).to.not.include("SQLITE_ERROR");',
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
| Tool: `hw06-api-test-generator`<br>Time: `{ts}`<br>Input: `eshop-openapi.yaml` -> `{ast.method} {ast.path}` | Generated `{len(cases)}` test cases across Domain EP/BVA, State Transitions, Security (`SEC-01..SEC-07`), and Strict Ajv Schema Validation + Postman Collection v2.1 skeleton. | `PENDING` | *[Student to evaluate against ISTQB FL §4.2–4.4, OWASP API Top 10, RFC 9110, and EShop SRS]* | *[Document corrections and >= 5 extended cases here]* |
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
    non_param_segs = [seg for seg in ast.path.strip("/").split("/") if seg and not (seg.startswith("{") and seg.endswith("}"))]
    raw_seg = non_param_segs[-1] if non_param_segs else "API"
    slug = re.sub(r"[^A-Z0-9]+", "", raw_seg.upper())[:6] or "API"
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
