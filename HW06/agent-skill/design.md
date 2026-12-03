# Thiết kế Agent Skill — AI-Driven API Test Generator (`HW06` · §7 · Bloom-AI G9.5)

- **Sinh viên thiết kế:** Nguyễn Lê Hữu Điền (`23120233`)
- **Mục tiêu (Bloom-AI G9.5 — Create):** Thiết kế và hiện thực hóa một bộ sinh test case API tự động có định hướng AI (*AI-Driven API Test Generator*) cho hệ thống EShop SUT (và có thể tái sử dụng cho mọi REST API có đặc tả OpenAPI 3.0 / Markdown), khắc phục các điểm yếu thực tế đã phát hiện trong quá trình kiểm thử thủ công 3 API ở HW06.

---

## 1. Kiến trúc 6 Giai đoạn (6-Stage Pipeline Architecture)

![Sơ đồ Kiến trúc UML AI-Driven API Test Generator](architecture_diagram.png)

*(Mã nguồn sơ đồ có thể chỉnh sửa trực tiếp tại [`architecture_diagram.mmd`](architecture_diagram.mmd) và [`architecture_diagram.svg`](architecture_diagram.svg).)*

### Giai đoạn 1 — Spec Ingestion & Normalization (`SpecParser`)
- **Đầu vào:** Đặc tả OpenAPI 3.0 (`eshop-openapi.yaml`) kết hợp quy tắc nghiệp vụ SRS (`README.md`) và danh mục bảo mật `SEC-01..SEC-07`.
- **Chức năng:** Phân tích cú pháp thành **Canonical Endpoint AST** gồm: `method`, `path`, `parameters` (query/path/header), `requestSchema` (kiểu dữ liệu, `required`, `minimum`, `exclusiveMinimum`, `maxLength`, `pattern`, `enum`), `responseSchemas` (`200/400/401/403/404/500`), `authRequired`, `requiredRole` (`x-required-role`), và `sideEffects` (CRUD/stateful endpoints liên đới).
- **Quyết định thiết kế:** Gộp thông tin từ SRS (`README.md`) ngay ở đầu pipeline để tránh hội chứng *Spec-Centric Blindness* (tài liệu `api_specification.md` gốc thiếu ràng buộc biên & phân quyền).

### Giai đoạn 2 — 4-Dimension Test Planner (`DimensionPlanner`)
- Sinh **Ma trận Bao phủ 4 Chiều (Coverage Plan)** theo đúng §6.1 trước khi gọi LLM:
  1. **Domain Partitions & BVA (ISTQB FL §4.2–4.3):** Với từng tham số, tự động liệt kê phân vùng hợp lệ, phân vùng biên dưới (`min`, `min - 1`), biên trên (`max`, `max + 1`), rỗng/khoảng trắng, sai kiểu (`string` vs `number`, `float` vs `integer`), thiếu trường, `null`, Unicode tiếng Việt.
  2. **State Transition Graph (ISTQB FL §4.4):** Xác định các cặp chuyển đổi trạng thái hợp lệ & bất hợp lệ (ví dụ: Create → Read → Update → Delete; Add duplicate → Merge; Checkout → Clear Cart; Batch mixed → Atomic Rollback).
  3. **Security Matrix (`SEC-01..SEC-07` & OWASP API Top 10):** Tự động sinh nhánh kiểm thử cho:
     - `SEC-02`: Thiếu JWT, token rác, token giả chữ ký.
     - **`SEC-03` (BFLA — bắt buộc nếu `requiredRole == "admin"`):** **JWT hợp lệ của user thường (`role = "user"`) gọi API Admin** (vá trực tiếp điểm mù lớn nhất của AI ở `BUG-API-09`!).
     - `SEC-04`: Stored/Reflected XSS (`<script>`, `<img onerror>`, `javascript:` URI).
     - `SEC-05`: SQLi classic, boolean, error-based (`'`), `UNION SELECT`, `LIKE` wildcard `%`/`_`.
     - `SEC-06`: Mass Assignment (`role: "admin"`, `discount: 100`), Price Tampering.
  4. **Strict JSON Schema Validation:** Khung kiểm tra Ajv với `additionalProperties: false`, `Content-Type: application/json`, không rò rỉ HTML stack trace (`<pre>`, `SQLITE_ERROR`).

### Giai đoạn 3 — Controlled Step-by-Step LLM Generator (`ControlledGenerator`)
- **Không bao giờ dùng 1 prompt tổng quát ("generate all tests")!** Gọi LLM tuần tự theo 4 lượt prompt có cấu trúc JSON đầu ra bắt buộc tương ứng 4 chiều của Stage 2.
- **Anti-Hallucination Guardrails:**
  - Kẹp ngữ cảnh chính xác của AST endpoint + mẫu dữ liệu seed (không để AI bịa endpoint hay trường không tồn tại).
  - Yêu cầu sinh đồng thời `oracle` rõ ràng (mã HTTP cụ thể, không chấp nhận `"200 hoặc 400"` mơ hồ).
  - Bắt buộc tách user/tài khoản cô lập cho chuỗi State Transition tránh Test Pollution.

### Giai đoạn 4 — Automated Static Validator & Self-Critique Gate (`QualityGate`)
- Trước khi cho phép xuất artifact, bộ kiểm tra tĩnh (không cần LLM) kiểm toán tự động danh sách test case theo 7 luật cứng:
  1. **Minimum Target Check:** Tổng số TC ≥ 35 / API.
  2. **Deduplication:** Loại bỏ các TC trùng lặp `(method, path, payload, query)`.
  3. **BVA Completeness:** Nếu trường có `maxLength: N` hoặc `exclusiveMinimum: 0`, bắt buộc phải có TC `N+1` và `0` / `-1`.
  4. **Role Escalation Gate (`SEC-03`):** Nếu `requiredRole == "admin"` mà thiếu TC gửi JWT `role = "user"` → tự động gắn cờ `NEEDS_HUMAN_REVIEW` & chèn TC cảnh báo.
  5. **Atomicity / State Post-Condition Gate:** Nếu endpoint nhận mảng batch hoặc có state mutation → bắt buộc có bước kiểm chứng hậu điều kiện (read-back GET).
  6. **Strict Error Schema Gate:** Mọi negative test phải kiểm tra `Content-Type: application/json` (tránh bỏ lọt 400/500 HTML stack trace).
  7. **Human Audit Checkpoint:** Gắn trường `audit_status = "PENDING_HUMAN_AUDIT"` để sinh viên trực tiếp duyệt `VALID / INVALID / INCOMPLETE`.

### Giai đoạn 5 — Artifact Emitter (`ArtifactEmitter`)
- Xuất đồng bộ 3 tạo phẩm chuẩn hóa từ cùng một mô hình dữ liệu (Single Source of Truth):
  1. `test_cases_draft.md` (bảng đặc tả test case 4 chiều + cảnh báo từ QualityGate).
  2. `postman_skeleton.json` (Postman Collection v2.1 có sẵn Collection-level Pre-request Script gắn `X-Student-Id: {{studentId}}` và Ajv Schema test snippet).
  3. `ai02_audit_stub.md` (khung báo cáo AI Audit chuẩn FIT@HCMUS `AI-02` sẵn timestamp, prompt và bảng 5 cột).

### Giai đoạn 6 — Execution, Bug Draft & Audit Sync (`RunnerFeedbackLoop`)
- Thực thi Collection qua `newman run ... -r cli,htmlextra,json`, nhóm kết quả theo từng TC ID duy nhất, tự động tổng hợp bảng Excel/Summary và sinh bản nháp Bug Report cho mọi assertion FAIL để sinh viên kiểm chứng nguyên nhân gốc và mở GitHub Issue.

---

## 2. Triển khai Thực tế Thành Reusable Agent Skill

Thiết kế trên đã được đóng gói thành một **Reusable Agent Skill** thực thụ trong dự án:
- **Định nghĩa Skill:** [`.agent/skills/hw06-api-test-generator/SKILL.md`](../../.agent/skills/hw06-api-test-generator/SKILL.md)
- **Script thực thi Python:** [`.agent/skills/hw06-api-test-generator/scripts/generate_api_tests.py`](../../.agent/skills/hw06-api-test-generator/scripts/generate_api_tests.py)
- **Minh chứng chạy thử (Demo Output trên API thứ 4 — `POST /api/reset-password`):** [`HW06/agent-skill/demo_output/`](demo_output/)
  - `test_cases_draft.md` (tự động sinh 44 test cases 4 chiều + kết quả Static Validator Gate)
  - `postman_skeleton.json` (Postman Collection v2.1 sẵn sàng import + header `X-Student-Id: 23120233` + kiểm tra `Ajv` JSON Schema Draft-07)
  - `ai02_audit_stub.md` (mẫu nhật ký AI-02 FIT@HCMUS tự động)
