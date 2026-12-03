# [AI-02 & AI-03] FIT@HCMUS — AI Audit Report & AI Use Disclosure Form

> **Khoa Công nghệ Thông tin (FIT) – Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM (HCMUS)**
> **Môn học:** CS423 / CSC13003 – Software Testing (AI-augmented · 2026)
> **Biểu mẫu áp dụng:** `[AI-02] AI Audit Report (2026 v1.0)` kết hợp `[AI-03] AI Use Disclosure Form` (Adapted from Med Kharbach, PhD, 2026).

---

## 1. Student Information (Thông tin Sinh viên)

| Field | Value |
| :--- | :--- |
| **Student name (printed):** | Nguyễn Lê Hữu Điền |
| **Student ID:** | `23120233` |
| **Class / Cohort:** | 23CLC / K2023 — FIT@HCMUS |
| **Assignment ID:** | `HW06-AI` (HW06 – API Testing) |
| **Assignment date:** | `02/12/2026` |
| **AI tools used:** | `[x] Yes   [ ] No` — Gemini 2.5 Pro (Antigravity IDE Agent) |
| **AI Use Category (AI-03):** | Category 4 — AI-First with Mandatory Human Audit, Extension & Verification (Open Policy) |

**Mandatory §9 Declaration:** *"I use AI tools for the following tasks:"* chuyển đổi nháp OpenAPI 3.0.3 từ `api_specification.md`, sinh test case theo từng bước (step-by-step) cho 3 API đã chọn (`GET /api/products`, `POST /api/cart`, `POST /api/admin/import-products`), hỗ trợ sinh script đóng gói Postman/Newman/Excel/PDF và hiện thực khung script cho Agent Skill. Toàn bộ kết quả AI đều đã qua kiểm định từng hạng mục và kiểm chứng thực thi thật trên EShop SUT.

---

## 2. Audit Methodology (Phương pháp Kiểm định)

Mọi artifact do AI sinh ra được kiểm định từng dòng (xem bảng chi tiết từng test case tại `HW06/api1-products-search/02-human-audit.md`, `HW06/api2-cart/02-human-audit.md`, `HW06/api3-admin-import/02-human-audit.md` và `HW06/openapi/openapi-audit.md`) và tổng hợp vào bảng 5 cột chuẩn `[AI-02]` dưới đây. Mỗi phán quyết `VALID / INVALID / INCOMPLETE` đều viện dẫn chuẩn kỹ thuật cụ thể (**ISTQB Foundation Level Syllabus v4.0**, **OWASP API Security Top 10 2023**, **RFC 9110 / 7519 / 8259 / 3986 / 4180**, và **EShop SRS `README.md`**).

---

## 3. Audit Table — One Row per AI-Generated Artifact (10 Artifacts chính)

| (1) Prompt + Tool + Date/Time | (2) AI Output (Tóm tắt nguyên gốc) | (3) Verdict | (4) Reasoning (ISTQB / OWASP / RFC / Spec) | (5) Student Fix (Chỉnh sửa của Sinh viên) |
| :--- | :--- | :---: | :--- | :--- |
| **Artifact #1 — OpenAPI 3.0.3 Spec**<br>Tool: Gemini 2.5 Pro<br>Time: `17:31 02/12/2026`<br>Prompt: *"Chuyển đổi `api_specification.md` sang OpenAPI 3.0.3 YAML kèm schemas & securitySchemes..."* | Sinh 23 endpoints từ `api_specification.md`, chỉ khai báo response `200 OK`, không có `minimum`/`exclusiveMinimum`/`maxLength`, không tách quyền `admin`, bỏ qua `/api/coupon-usage`. | **INCOMPLETE** | **RFC 9110 §15**, **OpenAPI 3.0.3** (`exclusiveMinimum` dạng boolean đi kèm `minimum: 0`), **ISTQB FL §4.3 (BVA)** và **OWASP API5/API9:2023**: thiếu error schema `400/401/403/404/500`, thiếu ràng buộc `price > 0` / `quantity >= 1` / `name <= 255`, thiếu `x-required-role: admin` (FR-12) và Shadow API `/api/coupon-usage`. | Bổ sung `ErrorResponse`, đầy đủ mã lỗi `4xx/5xx`, ràng buộc chuẩn OpenAPI 3.0.3 (`minimum: 0` + `exclusiveMinimum: true`), `additionalProperties: false`, `x-required-role: admin`, header `X-Student-Id` và path `/api/coupon-usage` (`HW06/openapi/openapi-audit.md`). |
| **Artifact #2 — API 1 Domain & State TCs (`TC-PROD-01..20`)**<br>Tool: Gemini 2.5 Pro<br>Time: `17:35 02/12/2026`<br>Prompt: *"Áp dụng EP & BVA sinh 14 TC cho `search` và 6 TC State Transition CRUD cho `GET /api/products`..."* | Sinh 20 TCs: `TC-PROD-03` kỳ vọng `?search=%20%20%20` trả `[]`; `TC-PROD-11` không URL-encode `&`; `TC-PROD-16/17/19` thiếu Admin JWT khi gọi setup CRUD. | **INCOMPLETE** | **RFC 3986 §3.4** (`&` tách tham số query), **FR-05** (chuỗi trắng sau trim phải tương đương rỗng), và **FR-12** (`POST/PUT/DELETE /api/products` yêu cầu quyền Admin). | Đổi oracle `TC-PROD-03` sang trả đủ danh sách `>= 5`; URL-encode `TC-PROD-11` thành `%21%40%24%5E%26%2A%28%29`; thêm `Authorization: Bearer {{adminToken}}` vào `TC-PROD-16/17/19`. |
| **Artifact #3 — API 1 Security TCs (`TC-PROD-21..32`)**<br>Tool: Gemini 2.5 Pro<br>Time: `17:36 02/12/2026`<br>Prompt: *"Đối chiếu `SEC-01..SEC-07`, sinh 12 TC bảo mật cho `GET /api/products`..."* | Sinh `TC-PROD-24` dùng `iPhone'--` và `TC-PROD-30` dùng `''';`; `TC-PROD-23` đặt oracle mơ hồ `"400 hoặc 200"`; không có `UNION SELECT`, `LIKE` wildcard `%`/`_` hay Reflected HTML/XSS 500. | **INVALID** | **ISTQB FL §4.2** (âm tính giả): `LIKE '%iPhone'--%'` trả `[]` kể cả khi dính SQLi vì `'iPhone 15 Pro Max'` không kết thúc bằng `iPhone`; `''';` bị SQLite diễn giải là escape quote hợp lệ. **OWASP API8:2023** yêu cầu cấm rò rỉ `SQLITE_ERROR` và `text/html`. | Sửa `TC-PROD-24` thành `Max'--`, `TC-PROD-30` thành `' AND (`, chuẩn hóa oracle `200 application/json []`, và tự mở rộng 7 TC (`TC-PROD-39..45`: 6-col `UNION SELECT`, `%`, `_`, `BÀN PHÍM`, Reflected `<img onerror>`, trim, HPP). |
| **Artifact #4 — API 1 Schema TCs (`TC-PROD-33..38`)**<br>Tool: Gemini 2.5 Pro<br>Time: `17:36 02/12/2026`<br>Prompt: *"Sinh 6 TC kiểm tra JSON Schema, kiểu dữ liệu, header và hiệu năng cho `GET /api/products`."* | Sinh 6 TCs kiểm tra mảng JSON, kiểu `price` chẵn/lẻ, `X-Student-Id`, `O'Reilly`, nhưng `TC-PROD-34` thiếu `additionalProperties: false` và `exclusiveMinimum: 0`. | **INCOMPLETE** | Tuân thủ **RFC 8259** và JSON Schema Draft-07, phát hiện tốt `O'Reilly` (`TC-PROD-38`), nhưng `TC-PROD-34` thiếu kiểm tra thuộc tính dư thừa & ràng buộc `price > 0` (**ISTQB FL §4.3**). | Bổ sung `additionalProperties: false`, `exclusiveMinimum: 0` vào Ajv schema của `TC-PROD-34` (khớp nhãn `INCOMPLETE` tại `api1-products-search/02-human-audit.md`). |
| **Artifact #5 — API 2 Domain & State TCs (`TC-CART-01..24`)**<br>Tool: Gemini 2.5 Pro<br>Time: `17:38 02/12/2026`<br>Prompt: *"Sinh 18 TC EP/BVA cho `{id, name, price, quantity}` và 6 TC State Transition cho `POST /api/cart`..."* | `TC-CART-13` kỳ vọng `price = 0` trả `200 OK`; `TC-CART-17` không ghi độ dài cụ thể; `TC-CART-19` dùng chung user `test@eshop.com` bị nhiễm dữ liệu từ các TC trước. | **INVALID** | Trực tiếp vi phạm **FR-15** (`price > 0`), **OWASP API6:2023** (Price Zeroing), **ISTQB FL §4.3** (BVA thiếu ngưỡng `255+1`), và **ISTQB FL §5.2** (Test Isolation — ô nhiễm trạng thái). | Sửa `TC-CART-13` thành `400 Bad Request`; cố định `TC-CART-17` = `260` ký tự; tạo các tài khoản cô lập (`cartValid`, `cartNeg`, `cartState`, `cartMerge`, `cartIsoA/B`) và mở rộng `TC-CART-39..45` (FR-07 merge, FR-08 clear cart, Price Tampering `price:1`, float `1.5`, Mass Assignment, `{}`). |
| **Artifact #6 — API 2 Security & Schema TCs (`TC-CART-25..38`)**<br>Tool: Gemini 2.5 Pro<br>Time: `17:39 02/12/2026`<br>Prompt: *"Sinh 9 TC bảo mật (`SEC-02/04/05`) và 5 TC JSON Schema cho `POST /api/cart`."* | `TC-CART-31` chấp nhận `200 OK` cho payload SQLi vì nghĩ lưu in-memory; `TC-CART-32` chỉ kiểm tra status `400` mà không kiểm tra `application/json` (bỏ lọt HTML stack trace). | **INCOMPLETE** | **SEC-05** (Defense-in-Depth), **OWASP API8:2023** (Information Disclosure qua body-parser `<pre>SyntaxError`), và **RFC 9110 §15.5.16** (`415` cho `text/plain`). | Đổi `TC-CART-31` sang `id: "1 OR 1=1"` kỳ vọng `400`; thêm kiểm tra `Content-Type: application/json` & không có `<pre>` vào `TC-CART-32/33`; chạy `TC-CART-35` trên `cartValidToken` với `additionalProperties: false`. |
| **Artifact #7 — API 3 Domain & State TCs (`TC-IMP-01..24`)**<br>Tool: Gemini 2.5 Pro<br>Time: `17:41 02/12/2026`<br>Prompt: *"Sinh 19 TC EP/BVA và 5 TC State Transition cho `POST /api/admin/import-products`..."* | `TC-IMP-08/09` kỳ vọng `200 OK` với `inserted: 0`; `TC-IMP-14` kỳ vọng `200 OK` cho `price = 0`; `TC-IMP-22` chỉ kiểm tra yếu `length > 5` thay vì `preImportCount + 2`. | **INVALID** | Vi phạm **FR-16** (*giao dịch nguyên tử all-or-nothing*), **FR-15** (`price > 0`), **RFC 9110 §15.5.1** (batch lỗi phải trả `400`), và **ISTQB FL §4.3** (`256` ký tự cho `TC-IMP-13`). | Sửa `TC-IMP-08/09/14` kỳ vọng `400`; chốt `TC-IMP-13` đúng `256` ký tự; sửa `TC-IMP-22` đối chiếu chính xác `preImportCount + 2`; mở rộng `TC-IMP-39..45` (Role Escalation, Rollback, `[null]` crash, `category_id: 0/9999`, `"   "`). |
| **Artifact #8 — API 3 Security & Schema TCs (`TC-IMP-25..38`)**<br>Tool: Gemini 2.5 Pro<br>Time: `17:41 02/12/2026`<br>Prompt: *"Sinh 9 TC bảo mật và 5 TC JSON Schema cho `POST /api/admin/import-products`."* | Kiểm tra tốt `SEC-02` (missing/invalid/tampered JWT) và `SEC-04` (XSS `name`/`description`), nhưng **quên hoàn toàn `SEC-03` (User thường gọi Admin API)** và hiểu sai `SEC-05` parameterized insert (`TC-IMP-31`). | **INCOMPLETE** | **FR-12**, **SEC-03**, **OWASP API5:2023 (BFLA)**: kiểm tra JWT tồn tại là chưa đủ, phải thử token hợp lệ của `role = "user"`. Với `TC-IMP-31`, `db.prepare` an toàn có thể trả `200` miễn bảng không bị ảnh hưởng. | Bổ sung `TC-IMP-39` (phát hiện lỗi Critical `BUG-API-09`), chuẩn hóa `TC-IMP-31` kiểm chứng bảng `products` nguyên vẹn, thêm kiểm tra JSON không stack trace cho `TC-IMP-32/33`, siết `errors: maxItems 0` ở `TC-IMP-34`. |
| **Artifact #9 — Postman Collection Builder & Data-Driven CSV**<br>Tool: Gemini 2.5 Pro<br>Time: `17:42 02/12/2026`<br>Prompt: *"Viết script dựng Postman Collection v2.1 (135 TC + `X-Student-Id` + Ajv + Saved Examples) và CSV 30 dòng..."* | Sinh script build trọn bộ 135 TC + 14 Setup + 11 Saved Examples + 30 dòng CSV. Chạy thử thực tế đạt `0` script errors, `162/162` requests mang `X-Student-Id: 23120233`. | **VALID** | Đáp ứng đầy đủ §6.4, §11 Anti-AI-Cheat và toàn bộ 8 tính năng Postman; được xác minh trực tiếp qua 2 lần chạy Newman thật (Original SUT & Patched CI). | Viết bổ sung `compact_newman.js` nén `newman-results.json` từ `14.3 MB` xuống `356 KB` (giữ nguyên 100% query string & `primaryRequest`) đảm bảo gói nộp `< 20 MB` theo `Homework_Policies.pdf`. |
| **Artifact #10 — Reusable Agent Skill (`generate_api_tests.py`)**<br>Tool: Gemini 2.5 Pro<br>Time: `17:52 02/12/2026`<br>Prompt: *"Hiện thực hóa Agent Skill `hw06-api-test-generator` theo kiến trúc 6 giai đoạn và kiểm chứng trên `POST /api/reset-password`."* | Bản đầu chạy trên `POST /api/reset-password` nhưng kiểm thử chéo 31 operations & chạy live Newman lộ nhiều lỗi: bỏ qua path/array/query params, thiếu `require('ajv')`, gửi `raw_body` Malformed JSON không gắn `Content-Type: application/json`, gửi `body: null` trên public POST `SEC-02`, trùng tiền tố `TC-ID-*` trên `/{id}`, và lỗi 4xx bodyless auth endpoint. | **INCOMPLETE** | **ISTQB FL §4.3 (BVA)**, **OpenAPI 3.0.3** (`path_item.parameters`, `items.$ref`, boolean `exclusiveMinimum`), **RFC 9110** (`Content-Type` bắt buộc để kích hoạt `express.json()`) và **JSON Schema Draft-07**. | Vá triệt để toàn bộ lỗi trong `generate_api_tests.py` (đệ quy `$ref` có giới hạn độ sâu, chuẩn hóa OpenAPI 3.0.3 -> Ajv Draft-07, gắn `Content-Type` & `base_body` cho `SEC-02`/Malformed JSON, tiền tố tài nguyên chuẩn, 401 cho bodyless auth), kiểm thử stress-test sạch 100% cả **31/31 operations** trong `eshop-openapi.yaml` (`0` lỗi) và chạy Newman trực tiếp trên `POST /api/reset-password` (`44` TCs / `0` warnings). |

---

## 4. Summary of AI Accuracy (Tổng hợp Độ chính xác của AI)

### 4.1. Cấp độ Từng Test Case (114 AI-Generated Test Cases trên 3 API)

| Metric | API 1 (`GET /api/products`) | API 2 (`POST /api/cart`) | API 3 (`POST /api/admin/import-products`) | **Total Count** | **Percentage** |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Total AI-generated test cases audited** | 38 | 38 | 38 | **114** | **100.0%** |
| **VALID** *(correct, accepted as-is)* | 27 | 28 | 27 | **82** | **71.9%** |
| **INCOMPLETE** *(acceptable after edits)* | 9 | 8 | 8 | **25** | **21.9%** |
| **INVALID** *(wrong; rejected & rewritten)* | 2 | 2 | 3 | **7** | **6.1%** |

### 4.2. Cấp độ Nhóm Artifact (10 Artifacts trong Bảng Mục 3)

| Metric | Count | Percentage |
| :--- | :---: | :---: |
| **Total AI-generated artifacts audited** | **10** | **100.0%** |
| **VALID (correct, accepted as-is)** | **1** | **10.0%** |
| **INVALID (wrong; rejected / major rewrite)** | **3** | **30.0%** |
| **INCOMPLETE (acceptable after edits)** | **6** | **60.0%** |

---

## 5. Conclusion — When should AI be used (or not)? *(80–150 words)*

<!-- WORD_COUNT_TARGET: 80-150 -->
Qua kiểm định 114 test case trên ba API, AI tỏ ra rất hiệu quả khi tạo nhanh cấu trúc khung: phân vùng đầu vào cơ bản, kiểm thử JWT thiếu hoặc sai định dạng, JSON Schema và mã khung Postman/Newman, giúp 71.9% ca đạt chuẩn VALID. Tuy nhiên, AI liên tục thất bại ở các rủi ro nghiệp vụ sâu và đặc thù công nghệ như leo thang đặc quyền bằng token user thường, rollback nguyên tử, giả mạo giá, cộng dồn giỏ hàng hay SQLite Unicode LIKE. Vì vậy, chỉ nên dùng AI làm trợ lý sinh nháp theo từng bước có ràng buộc rõ ràng, không giao phó chốt oracle hay bảo mật nâng cao nếu thiếu kiểm định của con người.
<!-- END_CONCLUSION -->

---

## 6. Mandatory Verbatim Disclosure (AI-02) & AI Use Disclosure Form (AI-03)

### 6.1. Mandatory Verbatim Disclosure (`AI-02` §6)

> *"OpenAPI 3.0.3 draft, initial test cases (`TC-PROD-01..38`, `TC-CART-01..38`, `TC-IMP-01..38`), and automation scaffolding scripts were initially generated by Gemini 2.5 Pro (Antigravity IDE Agent); I reviewed and modified every OpenAPI 3.0.3 schema gap, all 32 `INCOMPLETE`/`INVALID` test cases (`TC-PROD-03/11/16/17/19/21/23/24/25/30/34`, `TC-CART-04/13/17/19/29/30/31/32/33/35`, `TC-IMP-08/09/13/14/22/28/30/31/32/33/34`), and structural defects in `generate_api_tests.py`, added 21 advanced human-extended test cases (`TC-PROD-39..45`, `TC-CART-39..45`, `TC-IMP-39..45`) uncovering 6 genuine bugs with zero AI-VALID/INCOMPLETE detections (`BUG-API-03/04/08/09/10/13`, including Critical `BUG-API-09`) and deepening Critical `BUG-API-01` (6-column `UNION SELECT` users dump) & Critical `BUG-API-05` (positive Price Tampering `price=1₫` & `price=0₫`); the Human Audit verdicts, root-cause bug analyses, Agent Skill architecture decisions, AI-02 Conclusion, and the AI Critique were written and verified entirely by me. The detailed AI Audit Report is attached as Appendix A (`HW06/ai-audit/AI_Audit_Report.md` & `prompt_log.md`). I confirm I did not use AI to generate any artifact listed in the prohibited category."*

### 6.2. AI Use Disclosure Form (`AI-03`)

1. **AI tool(s) used:** Gemini 2.5 Pro (qua Antigravity IDE Agent).
2. **Stage(s) of the assignment where AI was used:** `[x] brainstorming` `[x] outlining` `[x] drafting` `[x] feedback` `[x] revision` `[x] coding` `[ ] data analysis` `[ ] visual design` `[x] other (OpenAPI YAML conversion & Newman/Excel helper scripts)`.
3. **Main prompts or tasks given to the AI (3 prompt có ảnh hưởng lớn nhất — nguyên văn; nhật ký đầy đủ 8 tương tác tại [`prompt_log.md`](prompt_log.md)):**
   - **Prompt #1 (API 1 — Security `SEC-01..SEC-07`):** *"Đối chiếu `SEC-01` đến `SEC-07` trong `README.md`, hãy sinh 12 test case bảo mật cho `GET /api/products` tập trung vào SQL Injection (`SEC-05`), XSS (`SEC-04`), xác thực/phân quyền (`SEC-02`, `SEC-03`), và rò rỉ dữ liệu nhạy cảm (`SEC-01`)."*
   - **Prompt #2 (API 2 — Domain Partitions & BVA):** *"Dựa trên `api_specification.md` (mục 4.2 `POST /api/cart` với body `{id, name, price, quantity}` và header JWT) cùng `README.md` (FR-06, FR-07), hãy áp dụng Phân vùng tương đương & Phân tích giá trị biên sinh 18 test case cho từng tham số (`id`, `quantity`, `price`, `name`)."*
   - **Prompt #3 (API 3 — Domain & Batch Import):** *"Dựa trên `api_specification.md` (mục 6.3 `POST /api/admin/import-products` nhận `{products: [{name, price, description, imageUrl, category_id}]}`) và `README.md` (FR-15, FR-16), hãy áp dụng EP và BVA sinh 19 test case bao phủ cả cấu trúc mảng `products` lẫn giá trị biên của 5 trường bên trong."*
4. **Specific parts of the work AI contributed to:** AI sinh nháp `eshop-openapi.yaml`, 38 test case ban đầu cho mỗi API (tổng 114 TC), và mã khung script tạo Postman/Excel/Agent Skill. Sinh viên trực tiếp rà soát và sửa 32 TC sai/thiếu, viết mới 21 TC nâng cao phát hiện các lỗi Critical/High mà AI bỏ sót, thiết kế kiến trúc 6 giai đoạn cho Agent Skill, tự viết phần đánh giá `AI Critique` và `AI-02 Conclusion`, và thực thi kiểm chứng toàn bộ trên `http://localhost:3000` lẫn GitHub Actions.
5. **How I reviewed, revised, or verified the AI output:** (a) Đối chiếu chéo từng TC với SRS `README.md`, `api_specification.md`, mã nguồn `backend/server.js`, ISTQB FL v4.0, OWASP API Top 10 (2023) và RFC 9110/7519/8259/3986; (b) Thực thi thật 135 TC + 30 dòng CSV bằng `newman 6.2.3` trên `http://localhost:3000` (kiểm chứng `162/162` requests có `X-Student-Id: 23120233`); (c) Kiểm chứng ngược 2 lần chạy GitHub Actions (`#46866280963` ALL PASS và `#46866460247` 1 FAIL `TC-IMP-13`); (d) Kiểm chứng script tự động đối chiếu số liệu 100% giữa Newman JSON, Excel, Bug Reports và Báo cáo chính.
6. **Citation (IEEE Style):**
   - Google DeepMind. (2026). *Gemini 2.5 Pro* [Large language model]. Available: https://deepmind.google/technologies/gemini/

### 6.3. Statement of Honesty & Signature

*By signing below, I confirm that the disclosure above is accurate and complete. I understand that undisclosed or false disclosure of AI use is treated as academic misconduct and may result in a 0 grade for the assignment and disciplinary referral.*

| Field | Value |
| :--- | :--- |
| **Student name (printed):** | Nguyễn Lê Hữu Điền |
| **Student ID:** | `23120233` |
| **Class / Cohort:** | 23CLC / K2023 |
| **Course:** | CS423 / CSC13003 – Software Testing |
| **Instructors:** | Dr. Lâm Quang Vũ / Dr. Trần Duy Hoàng / MSc. Trần Thị Bích Hạnh / MSc. Trương Phước Lộc / MSc. Hồ Tuấn Thanh |
| **Date:** | `02/12/2026` |
| **Signature:** | *Nguyễn Lê Hữu Điền* |
