# Phụ lục A — Nhật ký Prompt & Phản hồi AI Nguyên văn (`prompt_log.md`)

- **Sinh viên:** Nguyễn Lê Hữu Điền (`23120233`)
- **Bài tập:** HW06 – API Testing (`HW06-AI`)
- **Công cụ AI sử dụng:** Gemini 2.5 Pro (qua Antigravity IDE Agent)
- **Tuyên bố bắt buộc (§9):** *"I use AI tools for the following tasks:"* chuyển đổi đặc tả OpenAPI 3.0.3 nháp, sinh test case theo từng bước (step-by-step) cho 3 API đã chọn (`GET /api/products`, `POST /api/cart`, `POST /api/admin/import-products`), hỗ trợ khung kịch bản Postman/Newman, tạo bộ sinh Excel/PDF, và dựng khung script cho Agent Skill. Toàn bộ kết quả AI đều đã được sinh viên kiểm định (`VALID / INVALID / INCOMPLETE`), chỉnh sửa, bổ sung test case nâng cao, và thực thi xác minh trực tiếp trên EShop SUT.

---

## Tương tác #1 — Chuyển đổi `api_specification.md` sang OpenAPI 3.0.3
- **Tool:** Gemini 2.5 Pro (Antigravity IDE)
- **Date & Time:** `2026-12-02 17:31 (GMT+7)`
- **Prompt nguyên văn:**
  > *"Hãy chuyển đổi toàn bộ các endpoint trong `api_specification.md` của hệ thống EShop sang chuẩn OpenAPI 3.0.3 YAML (`HW06/openapi/eshop-openapi.yaml`), bao gồm `components.schemas`, `securitySchemes` (`bearerAuth`), phân nhóm tags theo 7 phân hệ và đặc biệt mô tả chi tiết cho 3 API mục tiêu: `GET /api/products`, `POST /api/cart`, và `POST /api/admin/import-products`."*
- **AI Output (tóm tắt & trích dẫn):** Sinh tài liệu YAML OpenAPI 3.0.3 gồm 23 path theo đúng `api_specification.md`. Tuy nhiên bản nháp ban đầu chỉ mô tả response `200 OK`, thiếu error schema `400/401/403/404/500`, thiếu ràng buộc `price > 0` / `quantity >= 1` / `name <= 255`, không tách quyền `x-required-role: admin`, thiếu endpoint ẩn `/api/coupon-usage`, và thiếu header `X-Student-Id`. Sinh viên đã bổ sung đầy đủ và ghi nhận tại `HW06/openapi/openapi-audit.md`.

---

## Tương tác #2 — API 1 (`GET /api/products`): Lượt 1 — Domain Partitions (14 TCs)
- **Tool:** Gemini 2.5 Pro (Antigravity IDE)
- **Date & Time:** `2026-12-02 17:35 (GMT+7)`
- **Prompt nguyên văn:**
  > *"Dựa trên `api_specification.md` (mục 3.1 `GET /api/products?search=keyword`) và `README.md` (FR-05), hãy áp dụng kỹ thuật Phân vùng tương đương (Equivalence Partitioning) và Phân tích giá trị biên (Boundary Value Analysis) để sinh 14 test case cho tham số truy vấn `search` (bao gồm bỏ trống, rỗng, khoảng trắng, khớp chính xác, khớp một phần, không khớp, hoa/thường, tiếng Việt có dấu, ký tự đặc biệt, chuỗi dài, URL-encoded, tham số lạ)."*
- **AI Output:** Sinh `TC-PROD-01` → `TC-PROD-14` (lưu chi tiết tại `HW06/api1-products-search/01-ai-generated.md`). Lỗi phát hiện khi audit: `TC-PROD-03` kỳ vọng sai `[]` cho chuỗi khoảng trắng (`INVALID`), `TC-PROD-11` không URL-encode ký tự `&` (`INCOMPLETE`).

---

## Tương tác #3 — API 1 (`GET /api/products`): Lượt 2 — State Transitions (6 TCs)
- **Tool:** Gemini 2.5 Pro (Antigravity IDE)
- **Date & Time:** `2026-12-02 17:35 (GMT+7)`
- **Prompt nguyên văn:**
  > *"Tiếp tục với `GET /api/products` (FR-05), hãy sinh 6 test case kiểm thử chuyển đổi trạng thái dữ liệu (State Transitions & CRUD Consistency) khi danh sách sản phẩm thay đổi qua các thao tác `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` và kiểm tra tính idempotent."*
- **AI Output:** Sinh `TC-PROD-15` → `TC-PROD-20`. Thiếu sót phát hiện khi audit: các bước setup/cleanup `POST/PUT/DELETE /api/products` thiếu `Authorization: Bearer {{adminToken}}` theo FR-12 (`INCOMPLETE`).

---

## Tương tác #4 — API 1 (`GET /api/products`): Lượt 3 — Security `SEC-01..SEC-07` (12 TCs)
- **Tool:** Gemini 2.5 Pro (Antigravity IDE)
- **Date & Time:** `2026-12-02 17:36 (GMT+7)`
- **Prompt nguyên văn:**
  > *"Đối chiếu `SEC-01` đến `SEC-07` trong `README.md`, hãy sinh 12 test case bảo mật cho `GET /api/products` tập trung vào SQL Injection (`SEC-05`), XSS (`SEC-04`), xác thực/phân quyền (`SEC-02`, `SEC-03`), và rò rỉ dữ liệu nhạy cảm (`SEC-01`)."*
- **AI Output:** Sinh `TC-PROD-21` → `TC-PROD-32`. Lỗi nghiêm trọng phát hiện khi audit: `TC-PROD-24` (`iPhone'--`) bị âm tính giả trên SQLite `LIKE` (`INVALID`); `TC-PROD-30` (`''';`) bị SQLite hiểu nhầm là escape quote hợp lệ (`INCOMPLETE`); AI bỏ sót hoàn toàn 6-column `UNION SELECT` lộ bảng `users`, `LIKE` wildcard `%`/`_`, Reflected HTML/XSS trong lỗi 500, và Unicode tiếng Việt `BÀN PHÍM`.

---

## Tương tác #5 — API 1 (`GET /api/products`): Lượt 4 — Schema Validation (6 TCs)
- **Tool:** Gemini 2.5 Pro (Antigravity IDE)
- **Date & Time:** `2026-12-02 17:36 (GMT+7)`
- **Prompt nguyên văn:**
  > *"Cuối cùng, hãy sinh 6 test case kiểm tra chặt chẽ cấu trúc JSON Schema, kiểu dữ liệu, header phản hồi và hiệu năng cơ bản cho `GET /api/products`."*
- **AI Output:** Sinh `TC-PROD-33` → `TC-PROD-38`. Thiếu `additionalProperties: false` và `exclusiveMinimum: 0` trong `TC-PROD-34` (`INCOMPLETE`).

---

## Tương tác #6 — API 2 (`POST /api/cart`): Lượt 1–4 Step-by-Step (38 TCs)
- **Tool:** Gemini 2.5 Pro (Antigravity IDE)
- **Date & Time:** `2026-12-02 17:38 (GMT+7)`
- **Prompts nguyên văn (4 lượt tuần tự):**
  1. *"Dựa trên `api_specification.md` (mục 4.2 `POST /api/cart` với body `{id, name, price, quantity}` và header JWT) cùng `README.md` (FR-06, FR-07), hãy áp dụng Phân vùng tương đương & Phân tích giá trị biên sinh 18 test case cho từng tham số (`id`, `quantity`, `price`, `name`)."*
  2. *"Sinh 6 test case chuyển đổi trạng thái cho luồng giỏ hàng: giỏ trống → thêm SP 1 → xác nhận trạng thái 1 SP → thêm SP 2 khác loại → xác nhận trạng thái 2 SP → thực hiện `POST /api/checkout`."*
  3. *"Sinh 9 test case bảo mật cho `POST /api/cart` bám sát `SEC-02` (JWT), `SEC-04` (XSS), `SEC-05` (SQLi), cùng lỗi định dạng JSON / Content-Type."*
  4. *"Sinh 5 test case kiểm tra JSON Schema phản hồi thành công, cấu trúc phần tử trong `GET /api/cart`, schema lỗi 401/403, và header `X-Student-Id` cho `POST /api/cart`."*
- **AI Output:** Sinh `TC-CART-01` → `TC-CART-38` (`HW06/api2-cart/01-ai-generated.md`). Lỗi phát hiện khi audit: `TC-CART-13` (`price=0` kỳ vọng `200 OK` — `INVALID`), `TC-CART-31` (bỏ qua phòng thủ SQLi trên `id` — `INVALID`), `TC-CART-19`/`35` bị Test Pollution do dùng chung tài khoản (`INCOMPLETE`), `TC-CART-32` thiếu kiểm tra JSON chống stack trace HTML (`INCOMPLETE`); AI bỏ sót hoàn toàn FR-07 gộp sản phẩm trùng, FR-08 xóa giỏ sau checkout, Price Tampering `price: 1`, `quantity: 1.5`, Mass Assignment, và body `{}`.

---

## Tương tác #7 — API 3 (`POST /api/admin/import-products`): Lượt 1–4 Step-by-Step (38 TCs)
- **Tool:** Gemini 2.5 Pro (Antigravity IDE)
- **Date & Time:** `2026-12-02 17:41 (GMT+7)`
- **Prompts nguyên văn (4 lượt tuần tự):**
  1. *"Dựa trên `api_specification.md` (mục 6.3 `POST /api/admin/import-products` nhận `{products: [{name, price, description, imageUrl, category_id}]}`) và `README.md` (FR-15, FR-16), hãy áp dụng EP và BVA sinh 19 test case bao phủ cả cấu trúc mảng `products` lẫn giá trị biên của 5 trường bên trong."*
  2. *"Sinh 5 test case kiểm thử sự thay đổi trạng thái dữ liệu trong CSDL trước và sau khi import sản phẩm bằng `POST /api/admin/import-products` đối chiếu qua `GET /api/products`."*
  3. *"Sinh 9 test case bảo mật cho `POST /api/admin/import-products` bao gồm xác thực JWT (`SEC-02`), Stored XSS (`SEC-04`), SQL Injection (`SEC-05`), JSON sai cú pháp và Content-Type sai."*
  4. *"Sinh 5 test case xác nhận JSON Schema phản hồi thành công, phản hồi lỗi 400/401/403, header `X-Student-Id`, và cấu trúc sản phẩm sau khi import."*
- **AI Output:** Sinh `TC-IMP-01` → `TC-IMP-38` (`HW06/api3-admin-import/01-ai-generated.md`). Lỗi phát hiện khi audit: `TC-IMP-08`, `TC-IMP-09` kỳ vọng `200 OK` khi `inserted: 0` (`INVALID`), `TC-IMP-14` kỳ vọng `200 OK` khi `price = 0` (`INVALID`); đặc biệt AI bỏ sót hoàn toàn **Role Escalation (`SEC-03`)**, **Atomic Rollback (FR-16)**, **Crash 500 `[null]`**, **`category_id: 0/9999`**, và **`name: "   "`**.

---

## Tương tác #8 — Hỗ trợ Dựng Script Postman Collection, Excel & Agent Skill
- **Tool:** Gemini 2.5 Pro (Antigravity IDE)
- **Date & Time:** `2026-12-02 17:42 – 17:55 (GMT+7)`
- **Prompt nguyên văn:**
  > *"Hãy hỗ trợ viết script Node.js xây dựng bộ Postman Collection v2.1 (đã kiểm định 135 TC + Collection Pre-request Script gắn `X-Student-Id: 23120233` + Ajv JSON Schema + Saved Examples + bộ CSV Data-Driven 30 dòng), script Python đọc trực tiếp `newman-results-compact.json` để xuất Excel 5 sheet đồng bộ 100%, và script Python hiện thực hóa Agent Skill `hw06-api-test-generator` theo kiến trúc 6 giai đoạn đã thiết kế."*
- **AI Output & Student Verification:** Toàn bộ script được kiểm thử thực thi thật bằng `newman 6.2.3` trên `http://localhost:3000` (`162/162` requests gắn `X-Student-Id: 23120233`, `0` script errors), xác minh trên GitHub Actions (Run `#46866280963` ALL PASS & Run `#46866460247` 1 FAIL), và kiểm chứng Agent Skill trên 5 endpoint OpenAPI khác nhau (`POST /api/reset-password`: 44 test cases, 0 gate warnings, tích hợp Ajv schema validation; `POST /api/admin/import-products`: 48 TCs; `POST /api/cart`: 45 TCs; `GET /api/products`: 27 TCs; `GET /api/products/{id}`: 18 TCs).
