"""
Pseudocode — AI-Driven API Test Generator for EShop SUT (HW06 §7, Bloom-AI G9.5)
Author: Nguyễn Lê Hữu Điền (23120233)

Architecture: 6-Stage Human-in-the-Loop Pipeline
  Stage 1: Spec Ingestion & Normalization (OpenAPI 3.0 + SRS -> EndpointAST)
  Stage 2: 4-Dimension Test Planner (Domain/BVA, State, Security SEC-01..07, Schema)
  Stage 3: Controlled Step-by-Step LLM Generation (with anti-hallucination guardrails)
  Stage 4: Automated Static Validator & Self-Critique Gate
  Stage 5: Artifact Emitter (Markdown + Postman v2.1 + AI-02 Audit Stub)
  Stage 6: Newman Execution & Bug/Audit Sync Loop
"""

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple


# ==============================================================================
# DATA MODELS
# ==============================================================================

@dataclass
class ParamConstraint:
    name: str
    location: str                  # "query" | "path" | "body" | "header"
    data_type: str                 # "string" | "integer" | "number" | "array" | "object"
    required: bool = False
    min_val: Optional[float] = None
    exclusive_min: Optional[float] = None
    max_len: Optional[int] = None
    pattern: Optional[str] = None
    enum_values: List[Any] = field(default_factory=list)


@dataclass
class EndpointAST:
    method: str
    path: str
    summary: str
    auth_required: bool
    required_role: Optional[str]   # None | "user" | "admin"
    params: List[ParamConstraint]
    response_schemas: Dict[str, Dict[str, Any]]
    related_state_endpoints: List[str]


@dataclass
class TestCase:
    tc_id: str
    dimension: str                 # "Domain" | "State" | "Security" | "Schema"
    title: str
    method: str
    url_path: str
    headers: Dict[str, str]
    body: Optional[Any]
    expected_status: List[int]
    assertions: List[str]
    sec_tag: Optional[str] = None
    audit_verdict: str = "PENDING_HUMAN_AUDIT"
    quality_flags: List[str] = field(default_factory=list)


# ==============================================================================
# STAGE 1: SPEC INGESTION & NORMALIZATION
# ==============================================================================

def parse_openapi_to_ast(openapi_yaml_path: str, target_method: str, target_path: str) -> EndpointAST:
    """Parse OpenAPI 3.0.3 YAML + vendor extensions (x-required-role) into EndpointAST."""
    spec = load_yaml(openapi_yaml_path)
    op = spec["paths"][target_path][target_method.lower()]

    auth_required = bool(op.get("security"))
    required_role = op.get("x-required-role")  # e.g., "admin" for FR-12 / SEC-03
    params: List[ParamConstraint] = []

    for p in op.get("parameters", []):
        p = resolve_ref(spec, p)
        if p["name"].lower() == "x-student-id":
            continue
        schema = resolve_ref(spec, p.get("schema", {}))
        params.append(ParamConstraint(
            name=p["name"],
            location=p["in"],
            data_type=schema.get("type", "string"),
            required=p.get("required", False),
            max_len=schema.get("maxLength"),
            pattern=schema.get("pattern"),
        ))

    if "requestBody" in op:
        body_schema = resolve_ref(spec, op["requestBody"]["content"]["application/json"]["schema"])
        params.extend(extract_body_constraints(spec, body_schema))

    return EndpointAST(
        method=target_method.upper(),
        path=target_path,
        summary=op.get("summary", ""),
        auth_required=auth_required,
        required_role=required_role,
        params=params,
        response_schemas=extract_response_schemas(spec, op.get("responses", {})),
        related_state_endpoints=infer_related_endpoints(spec, target_path),
    )


# ==============================================================================
# STAGE 2: 4-DIMENSION TEST PLANNER
# ==============================================================================

def build_test_plan(ast: EndpointAST) -> Dict[str, List[Dict[str, Any]]]:
    """Deterministically plan all 4 test dimensions before invoking any LLM."""
    plan = {"Domain": [], "State": [], "Security": [], "Schema": []}

    # 1. Domain Partitions & BVA (ISTQB FL §4.2-4.3)
    for p in ast.params:
        plan["Domain"].extend(derive_ep_bva_matrix(p))

    # 2. State Transitions (ISTQB FL §4.4)
    plan["State"].extend(derive_state_transitions(ast))

    # 3. Security Matrix (SEC-01..SEC-07 + OWASP API Top 10)
    if ast.auth_required:
        plan["Security"].extend([
            {"sec": "SEC-02", "case": "missing_jwt", "expected": [401]},
            {"sec": "SEC-02", "case": "invalid_jwt", "expected": [403]},
            {"sec": "SEC-02", "case": "tampered_jwt_signature", "expected": [403]},
        ])
    if ast.required_role == "admin":
        # CRITICAL guardrail: never miss SEC-03 Role Escalation!
        plan["Security"].append({
            "sec": "SEC-03",
            "case": "valid_non_admin_user_jwt_role_escalation",
            "expected": [403],
        })
    plan["Security"].extend([
        {"sec": "SEC-04", "case": "xss_script_and_img_onerror"},
        {"sec": "SEC-05", "case": "sqli_or_union_error_and_like_wildcards"},
        {"sec": "SEC-06", "case": "mass_assignment_and_price_tampering"},
        {"sec": "OWASP-API8", "case": "malformed_json_and_wrong_content_type"},
    ])

    # 4. Schema Validation (RFC 8259 / Ajv Strict Mode)
    for status_code, schema in ast.response_schemas.items():
        plan["Schema"].append({"status": status_code, "strict_ajv": True, "schema": schema})

    return plan


# ==============================================================================
# STAGE 3: CONTROLLED STEP-BY-STEP LLM GENERATION
# ==============================================================================

def generate_cases_step_by_step(
    ast: EndpointAST,
    plan: Dict[str, List[Dict[str, Any]]],
    llm_client: Any,
    student_id: str,
) -> Tuple[List[TestCase], List[Dict[str, str]]]:
    """Drive LLM in 4 isolated prompts (1 per dimension) and log verbatim transcripts."""
    all_cases: List[TestCase] = []
    prompt_logs: List[Dict[str, str]] = []

    for dimension in ("Domain", "State", "Security", "Schema"):
        prompt = render_structured_prompt(
            ast=ast,
            dimension=dimension,
            planned_items=plan[dimension],
            rules=[
                "No ambiguous expected status codes (must cite RFC/SRS).",
                "All negative tests MUST verify Content-Type: application/json and no HTML stack trace.",
                "State tests MUST use isolated test accounts to avoid test pollution.",
                f"Every request MUST carry X-Student-Id: {student_id}.",
            ],
        )
        raw_output = llm_client.generate_json(prompt)
        prompt_logs.append({
            "timestamp": now_iso(),
            "dimension": dimension,
            "prompt": prompt,
            "raw_output": raw_output,
        })
        all_cases.extend(parse_llm_test_cases(raw_output, dimension))

    return all_cases, prompt_logs


# ==============================================================================
# STAGE 4: AUTOMATED STATIC VALIDATOR & SELF-CRITIQUE GATE
# ==============================================================================

def run_static_quality_gate(ast: EndpointAST, cases: List[TestCase]) -> Tuple[List[TestCase], List[str]]:
    """Deterministic validator catching common LLM blind spots BEFORE human audit."""
    warnings: List[str] = []
    deduped: List[TestCase] = []
    seen_signatures = set()

    for tc in cases:
        sig = (tc.method, tc.url_path, str(tc.body), tc.headers.get("Authorization", ""))
        if sig in seen_signatures:
            warnings.append(f"[DEDUP] Removed duplicate test case: {tc.tc_id}")
            continue
        seen_signatures.add(sig)

        # Enforce JSON error contract on every negative test
        if any(code >= 400 for code in tc.expected_status):
            if not any("application/json" in a for a in tc.assertions):
                tc.assertions.append("Assert Content-Type includes application/json (no HTML stack trace)")
                tc.quality_flags.append("AUTO_ADDED_JSON_ERROR_CONTRACT")

        deduped.append(tc)

    # Gate 1: Minimum coverage target (§6.1: >= 35 per API)
    if len(deduped) < 35:
        warnings.append(f"[COVERAGE] Only {len(deduped)} cases generated (< 35 minimum). Needs expansion.")

    # Gate 2: SEC-03 Role Escalation mandatory check for Admin APIs
    if ast.required_role == "admin":
        has_bfla = any(tc.sec_tag == "SEC-03" for tc in deduped)
        if not has_bfla:
            warnings.append("[CRITICAL GAP] Missing SEC-03 non-admin JWT Role Escalation test case!")

    # Gate 3: BVA max_len + 1 check
    for p in ast.params:
        if p.max_len and not any(str(p.max_len + 1) in tc.title for tc in deduped):
            warnings.append(f"[BVA GAP] Parameter '{p.name}' missing upper-bound+1 ({p.max_len + 1}) test.")

    return deduped, warnings


# ==============================================================================
# STAGE 5 & 6: ARTIFACT EMITTER + NEWMAN EXECUTION FEEDBACK LOOP
# ==============================================================================

def run_pipeline(openapi_path: str, method: str, endpoint: str, student_id: str, out_dir: str) -> None:
    ast = parse_openapi_to_ast(openapi_path, method, endpoint)
    plan = build_test_plan(ast)
    raw_cases, prompt_logs = generate_cases_step_by_step(ast, plan, llm_client=LLMClient(), student_id=student_id)
    validated_cases, warnings = run_static_quality_gate(ast, raw_cases)

    # Stage 5: Emit synchronized artifacts (Markdown + Postman Collection v2.1 + AI-02 Audit Stub)
    emit_markdown_test_plan(validated_cases, warnings, f"{out_dir}/test_cases_draft.md")
    emit_postman_collection_v21(ast, validated_cases, student_id, f"{out_dir}/postman_skeleton.json")
    emit_ai02_audit_stub(prompt_logs, validated_cases, student_id, f"{out_dir}/ai02_audit_stub.md")

    # Stage 6: Execute via Newman (after human audit sign-off) & map FAILs -> draft Bug Reports
    # newman_json = run_newman(f"{out_dir}/postman_skeleton.json", env="EShop_Local.postman_environment.json")
    # export_excel_and_bug_drafts(newman_json, validated_cases, out_dir)
