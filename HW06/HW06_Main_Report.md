# Báo cáo Chính — HW06: API Testing (`HW06-AI`)

> **Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM — Khoa Công nghệ Thông tin (FIT@HCMUS)**
> **Môn học:** CSC13003 / CS423 – Kiểm thử Phần mềm (*Software Testing — AI-augmented · 2026*)

---

## 1. Thông tin Chung & Liên kết Công khai

| Thông tin | Chi tiết |
| :--- | :--- |
| **Sinh viên thực hiện** | **Nguyễn Lê Hữu Điền** |
| **MSSV (`X-Student-Id`)** | `23120233` |
| **Email sinh viên** | `23120233@student.hcmus.edu.vn` |
| **Mã bài tập** | `HW06-AI` — API Testing (Bloom-AI G9.2 → G9.5) |
| **Hệ thống kiểm thử (SUT)** | EShop Backend API (`http://localhost:3000`, Node.js + Express 5 + SQLite 3, nguyên bản commit `85af3ba`) |
| **GitHub Repository công khai** | [`https://github.com/denny188/CSC13003-eshop/tree/hw06-23120233`](https://github.com/denny188/CSC13003-eshop/tree/hw06-23120233) |
| **GitHub Issues (14 Bugs `HW06`)** | [`https://github.com/denny188/CSC13003-eshop/issues?q=is%3Aissue+label%3AHW06`](https://github.com/denny188/CSC13003-eshop/issues?q=is%3Aissue+label%3AHW06) |
| **GitHub Actions CI/CD** | [`https://github.com/denny188/CSC13003-eshop/actions?query=branch%3Ahw06-23120233`](https://github.com/denny188/CSC13003-eshop/actions?query=branch%3Ahw06-23120233) |

### 1.1. Ba API Được Chọn (0% trùng lặp trong nhóm)

| STT | Pool | FR | Endpoint chính | Endpoint đối chiếu | Trọng tâm kiểm thử |
| :-: | :---: | :---: | :--- | :--- | :--- |
| **API 1** | Pool A | **FR-05** | `GET /api/products` | `POST/PUT/DELETE /api/products` | Phân vùng `search`, CRUD consistency, SQL Injection (`SEC-05`) + `UNION SELECT` lộ bảng `users` (`SEC-01`), Reflected HTML/XSS lỗi `500` (`SEC-04`), wildcard `%`/`_`, Unicode tiếng Việt `BÀN PHÍM`, HPP, JSON Schema. |
| **API 2** | Pool B | **FR-07** | `POST /api/cart` | `GET /api/cart`, `POST /api/checkout` | Phân vùng `{id, name, price, quantity}`, cộng dồn sản phẩm trùng (`FR-07`), xóa giỏ sau checkout (`FR-08`), cách ly giỏ đa người dùng, Price Tampering, Mass Assignment (`SEC-06`), Stored XSS (`SEC-04`), JWT (`SEC-02`), JSON Schema. |
| **API 3** | Pool C | **FR-16** | `POST /api/admin/import-products` | `GET /api/products` | Phân vùng mảng `products[]` & 5 trường (`FR-15`), **Role Escalation (`SEC-03` / `FR-12`)**, **Atomic Rollback All-or-Nothing (`FR-16`)**, crash `500` `[null]`, `category_id` FK & silent coercion, Stored XSS (`SEC-04`), SQLi (`SEC-05`), JSON Schema. |

*(Xác minh không trùng lặp hoàn toàn với 3 thành viên cùng nhóm: Trần Trung Hiếu, Trọng Hòa, Xuân Thu — xem chi tiết tại [`HW06/00-scope.md`](00-scope.md).)*

---

## 2. Bảng Tổng hợp Kết quả Kiểm thử *(Sao chép nguyên vẹn từ Sheet `Summary` — `HW06_API_TestCases_23120233.xlsx`)*

> Tuân thủ `Homework_Policies.pdf`, bảng tổng hợp từ workbook Excel `HW06_API_TestCases_23120233.xlsx` (sinh tự động trực tiếp từ `HW06/newman/newman-results-compact.json`) được đưa đầy đủ vào báo cáo này để đảm bảo đồng bộ số liệu 100%.

| API | Pool / FR | Endpoint | AI Generated | Audit: VALID | Audit: INCOMPLETE | Audit: INVALID | Human Extended | Total Executed | Passed | Failed | Pass Rate (%) | Verified Bugs |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **API 1** | Pool A / FR-05 | `GET /api/products` | 38 | 27 | 9 | 2 | 7 | **45** | **30** | **15** | 66.7% | **3** |
| **API 2** | Pool B / FR-07 | `POST /api/cart` | 38 | 28 | 8 | 2 | 7 | **45** | **21** | **24** | 46.7% | **5** |
| **API 3** | Pool C / FR-16 | `POST /api/admin/import-products` | 38 | 27 | 8 | 3 | 7 | **45** | **26** | **19** | 57.8% | **6** |
| **TOTAL** | **3 Pools / 3 FRs** | **3 Endpoints** | **114** | **82** *(71.9%)* | **25** *(21.9%)* | **7** *(6.1%)* | **21** | **135** | **77** | **58** | **57.0%** | **14** |

- **Xác thực Anti-AI-Cheat (§11):**
  - Hostname thực thi Newman: `http://localhost:3000` (EShop SUT nguyên bản commit `85af3ba`, `git diff 85af3ba -- backend/server.js` trống 100%).
  - Header định danh `X-Student-Id: 23120233`: có mặt trên **`162 / 162` HTTP requests (100.0%)** với `0` script errors.
  - Bộ Data-Driven CSV (`30` dòng): `30` iterations, `60` requests, `70` assertions (`50` PASS / `20` FAIL, `0` script errors).

---

## 3. Quy trình AI-First & Kết quả Chi tiết 3 API (§6.1 – §6.4)

Mỗi API được triển khai tuần tự theo đúng 4 bước có Git commit riêng cho từng bước: **(1) Generate step-by-step với AI (4 lượt prompt theo 4 chiều) → (2) Human Audit (`VALID/INVALID/INCOMPLETE`) → (3) Human Extend (+7 ca/API) → (4) Execute với Postman + Newman**.

### 3.1. API 1 — `GET /api/products` (`FR-05`)
- **Tài liệu nguồn:** [`01-ai-generated.md`](api1-products-search/01-ai-generated.md) (`38` TCs) → [`02-human-audit.md`](api1-products-search/02-human-audit.md) (`27 VALID / 9 INCOMPLETE / 2 INVALID`) → [`03-human-extended.md`](api1-products-search/03-human-extended.md) (`+7` TCs `TC-PROD-39..45`).
- **Điểm nổi bật khi Human Audit:** Phát hiện 2 ca **âm tính giả (False Negative)** nghiêm trọng do AI viết không sát cú pháp SQLite: `TC-PROD-24` (`iPhone'--` không khớp `'iPhone 15 Pro Max'` nên trả `[]` kể cả khi dính SQLi — đã sửa sang `Max'--`) và `TC-PROD-30` (`''';` bị SQLite coi là escape quote hợp lệ — đã sửa sang `' AND (`).
- **Điểm nổi bật khi Human Extend & Thực thi (`30 PASS / 15 FAIL`):**
  - `TC-PROD-39` (`UNION SELECT id, email, password, role, name, 1 FROM users--`) trích xuất trực tiếp toàn bộ bảng `users` gồm mật khẩu plaintext `Admin123!` & `Test1234!` (`BUG-API-01` — **Critical**).
  - `TC-PROD-43` (`' "<img src=x onerror=alert(1)>"`) kích hoạt HTTP `500` dạng `text/html` phản chiếu nguyên thẻ `<img onerror>` (`BUG-API-02` — **High**).
  - `TC-PROD-40..45` chứng minh lỗi wildcard `LIKE` (`%`, `_`), lỗi SQLite không hỗ trợ case-insensitive với chữ hoa tiếng Việt `BÀN PHÍM`, lỗi không trim `" iPhone "` và lỗi HTTP Parameter Pollution (`BUG-API-03` — **Medium**).

### 3.2. API 2 — `POST /api/cart` (`FR-07`)
- **Tài liệu nguồn:** [`01-ai-generated.md`](api2-cart/01-ai-generated.md) (`38` TCs) → [`02-human-audit.md`](api2-cart/02-human-audit.md) (`28 VALID / 8 INCOMPLETE / 2 INVALID`) → [`03-human-extended.md`](api2-cart/03-human-extended.md) (`+7` TCs `TC-CART-39..45`).
- **Điểm nổi bật khi Human Audit:** Bác bỏ `TC-CART-13` (AI sai nghiệp vụ khi chấp nhận `price = 0` trả `200 OK`), tách biệt 6 tài khoản sạch (`cartValid`, `cartNeg`, `cartState`, `cartMerge`, `cartIsoA/B`) để triệt tiêu Test Pollution mà AI mắc phải ở `TC-CART-19` và `TC-CART-35`, đồng thời bổ sung kiểm tra chống stack trace HTML `<pre>` ở `TC-CART-32`.
- **Điểm nổi bật khi Human Extend & Thực thi (`21 PASS / 24 FAIL`):**
  - Chứng minh **Price Tampering (`BUG-API-05` — Critical)**: gửi `id: 1` với `price: 1` (thay vì `30,000,000₫`) vẫn được chấp nhận `200 OK`.
  - Chứng minh **vi phạm FR-07 (`BUG-API-04` — High)**: thêm 2 lần cùng `id: 1` tạo 2 dòng riêng thay vì gộp `quantity = 3`.
  - Chứng minh **vi phạm FR-08 (`BUG-API-08` — Medium)**: sau `POST /api/checkout`, gọi `GET /api/cart` vẫn còn nguyên 2 sản phẩm.
  - Chứng minh thiếu validation `id`/`quantity` (chấp nhận `999999`, `0`, `-5`, `1.5`, `"1 OR 1=1"` — `BUG-API-06`) và Mass Assignment / Stored XSS / `{}` / `text/plain` (`BUG-API-07`).
  - Xác minh kiểm soát `SEC-02` (`401`/`403`) và cách ly giỏ giữa User A – User B (`TC-CART-44`) hoạt động đúng (PASS).

### 3.3. API 3 — `POST /api/admin/import-products` (`FR-16`)
- **Tài liệu nguồn:** [`01-ai-generated.md`](api3-admin-import/01-ai-generated.md) (`38` TCs) → [`02-human-audit.md`](api3-admin-import/02-human-audit.md) (`27 VALID / 8 INCOMPLETE / 3 INVALID`) → [`03-human-extended.md`](api3-admin-import/03-human-extended.md) (`+7` TCs `TC-IMP-39..45`).
- **Điểm nổi bật khi Human Audit:** Chỉnh sửa 3 ca `INVALID` (`TC-IMP-08`, `TC-IMP-09`, `TC-IMP-14`) mà AI hiểu nhầm thành `200 OK`, chuẩn hóa biên chính xác `256` ký tự ở `TC-IMP-13`, và nâng cấp `TC-IMP-22` kiểm chứng chính xác delta `preImportCount + 2`.
- **Điểm nổi bật khi Human Extend & Thực thi (`26 PASS / 19 FAIL`):**
  - **`BUG-API-09` (Critical — `SEC-03` / `FR-12` — AI bỏ sót 100%):** Dùng JWT hợp lệ của user thường (`test@eshop.com`, `role: "user"`) gọi `POST /api/admin/import-products` trả `200 OK` và chèn thành công sản phẩm vào DB!
  - **`BUG-API-10` (High — `FR-16` — AI bỏ sót 100%):** Batch hỗn hợp `[valid, missing name]` và `[valid, negative price]` vẫn ghi dòng hợp lệ vào DB thay vì rollback nguyên tử.
  - **`BUG-API-12` (High):** Gửi `{"products": [null]}` hoặc `Content-Type: text/plain` đánh sập Express bằng HTTP `500` `TypeError` lộ nguyên đường dẫn ổ đĩa hệ thống.
  - **`BUG-API-11`, `BUG-API-13`, `BUG-API-14`:** Thiếu kiểm tra `price > 0`, `name.trim()`, `name <= 255`; ép `category_id: 0 -> 1` và nhận `category_id: 9999`; trả `200 OK` khi `inserted: 0`; lưu Stored XSS (`<script>`, `javascript:alert(1)`).

---

## 4. Tám Tính năng Postman Đã Áp dụng & Kết quả Newman (§6, §11)

Chi tiết đầy đủ xem tại [`HW06/postman/postman-features.md`](postman/postman-features.md). Bộ kiểm thử vận dụng đồng thời **8 tính năng Postman**:

1. **Workspaces:** Workspace riêng `HW06-EShop-API-23120233` quản lý đồng bộ Collections, Environments, Mock Server và Monitor.
2. **Collections & Folders:** Phân cấu trúc 4 thư mục (`00 - Setup & Auth`, `01 - API 1`, `02 - API 2`, `03 - API 3`) với 149 items (14 Setup + 135 TCs).
3. **Variables:** Collection variables (`baseUrl`, `studentId = 23120233`), Environment variables và Runtime dynamic variables (`adminToken`, `userToken`, `cart*Token`, `stateProductId`, `preImportCount`).
4. **Environments:** Tách biệt `EShop_Local.postman_environment.json` (chạy cục bộ) và `EShop_CI.postman_environment.json` (chạy trên GitHub Actions).
5. **Pre-request & Test Scripts (`X-Student-Id` + Ajv + `pm.sendRequest`):** Collection-level Pre-request Script gắn `X-Student-Id: 23120233` lên 100% request và ghi log ra Console; Test Scripts dùng `require('ajv')` kiểm tra JSON Schema chặt và `pm.sendRequest` xác minh hậu điều kiện DB.
6. **Data-Driven Runs (CSV 30 dòng):** Chạy `EShop_HW06_DataDriven.postman_collection.json` kèm `HW06/postman/data/api_data_driven.csv` bằng `newman -d`.
7. **Mock Servers (Saved Examples):** Gắn sẵn 12 Saved Examples (`200/400/401/403/404`) trên cả 3 API và khởi tạo Mock Server tại `https://55337d59-3132-4ec6-9bc0-b7a0245acbae.mock.pstmn.io` (`GET /api/products` trả `200 OK`).
8. **Monitors:** Cấu hình Postman Monitor `EShop-HW06-Monitor-23120233` trên Postman Cloud (`US East`) gắn Environment `EShop_Mock (23120233)` thực thi `162` requests và xác minh cơ chế cảnh báo *Unhealthy*.

### 4.1. Ảnh chụp Báo cáo Newman HTML trên SUT Nguyên bản (`http://localhost:3000`)

![Báo cáo Newman Full Suite 135 TCs](evidence/newman/newman-full-summary.png)

![Báo cáo Newman Data-Driven 30 CSV Rows](evidence/newman/newman-datadriven-summary.png)

### 4.2. Bằng chứng Postman Desktop (Console `X-Student-Id: 23120233`, Mock Server & Monitor)

<!-- POSTMAN_DESKTOP_EVIDENCE_START -->
#### Postman Console hiển thị header `X-Student-Id: 23120233` từ Pre-request Script (`GET http://localhost:3000/api/products`)

![Postman Console hiển thị header `X-Student-Id: 23120233` từ Pre-request Script (`GET http://localhost:3000/api/products`)](evidence/postman/postman-console-x-student-id.png)

#### Postman Workspace `HW06-EShop-API-23120233`, Collections (`135 TCs` + `DataDriven`) và Environment `EShop_Local`

![Postman Workspace `HW06-EShop-API-23120233`, Collections (`135 TCs` + `DataDriven`) và Environment `EShop_Local`](evidence/postman/postman-workspace.png)

#### Postman Mock Server (`https://55337d59-3132-4ec6-9bc0-b7a0245acbae.mock.pstmn.io/api/products` → `200 OK`)

![Postman Mock Server (`https://55337d59-3132-4ec6-9bc0-b7a0245acbae.mock.pstmn.io/api/products` → `200 OK`)](evidence/postman/postman-mock-server.png)

#### Postman Monitor `EShop-HW06-Monitor-23120233` chạy trên Cloud US (East) kèm cảnh báo Unhealthy cho các bước stateful trên Mock tĩnh

![Postman Monitor `EShop-HW06-Monitor-23120233` chạy trên Cloud US (East) kèm cảnh báo Unhealthy cho các bước stateful trên Mock tĩnh](evidence/postman/postman-monitor.png)
<!-- POSTMAN_DESKTOP_EVIDENCE_END -->

---

## 5. Báo cáo Tích hợp CI/CD — GitHub Actions (§6)

Xem báo cáo đầy đủ tại [`HW06/cicd/CI_CD_Report.md`](cicd/CI_CD_Report.md) và cấu hình [`.github/workflows/api-tests.yml`](../.github/workflows/api-tests.yml).

| Mẫu CI | Commit SHA | Kết quả Actions | Thống kê Newman | Liên kết |
| :---: | :---: | :---: | :--- | :--- |
| **Sample 1 (ALL PASS)** | `505218c` | **✅ Success (`24s`)** | `162` requests, **`359/359` assertions PASS (`0` failed)** — `135/135` TCs PASS | [Run #46866280963](https://github.com/denny188/CSC13003-eshop/actions/runs/46866280963) |
| **Sample 2 (1 FAIL)** | `2778cfa` | **❌ Failure (`22s`)** | `162` requests, `357/359` PASS — **duy nhất `TC-IMP-13` (`name = 256 chars`) FAIL** | [Run #46866460247](https://github.com/denny188/CSC13003-eshop/actions/runs/46866460247) |
| **Restore SUT** | `a0159c1` | *(SUT sạch `85af3ba`)* | Khôi phục 100% nguyên bản `backend/server.js` | [Commit a0159c1](https://github.com/denny188/CSC13003-eshop/commit/a0159c1826e632f5f43e80e34968a5642789f9db) |

![GitHub Actions Run 1 ALL PASS](evidence/cicd/gh-actions-run1-all-pass.png)

![GitHub Actions Run 2 ONE FAIL](evidence/cicd/gh-actions-run2-one-fail.png)

---

## 6. Báo cáo Tổng hợp 14 Lỗi Thật & GitHub Issues (`#41` – `#54`) (§6.5)

Toàn bộ 14 lỗi đều đã được xác minh lặp lại 100% trên SUT nguyên bản, lưu chi tiết tại [`HW06/bugs/BUG_SUMMARY.md`](bugs/BUG_SUMMARY.md) (`BUG-API-01.md`..`BUG-API-14.md`) và đăng đầy đủ kèm ảnh chụp bằng chứng lên GitHub Issues (`#41` → `#54`):

| Bug ID | Issue | API | FR / SEC | Severity | Nguồn phát hiện | Số TC FAIL | Tóm tắt lỗi |
| :---: | :---: | :--- | :--- | :---: | :--- | :---: | :--- |
| `BUG-API-01` | [#41](https://github.com/denny188/CSC13003-eshop/issues/41) | `GET /api/products` | FR-05, SEC-05, SEC-01 | **Critical** | AI + Human (`UNION SELECT`) | 5 | SQL Injection lộ toàn bộ bảng `users` & mật khẩu plaintext |
| `BUG-API-02` | [#42](https://github.com/denny188/CSC13003-eshop/issues/42) | `GET /api/products` | FR-05, SEC-04, SEC-05 | **High** | AI + Human (Reflected XSS) | 4 | Lỗi SQL trả HTTP `500` `text/html` lộ `SQLITE_ERROR` & Reflected `<img onerror>` |
| `BUG-API-03` | [#43](https://github.com/denny188/CSC13003-eshop/issues/43) | `GET /api/products` | FR-05, SEC-05, RFC 9110 | **Medium** | **Human-Extended (100%)** | 6 | Wildcard `%`/`_`, phân biệt chữ hoa tiếng Việt `BÀN PHÍM`, không trim, HPP |
| `BUG-API-04` | [#44](https://github.com/denny188/CSC13003-eshop/issues/44) | `POST /api/cart` | FR-07 (State) | **High** | **Human-Extended (100%)** | 1 | Thêm trùng sản phẩm tạo 2 dòng thay vì cộng dồn `quantity` |
| `BUG-API-05` | [#45](https://github.com/denny188/CSC13003-eshop/issues/45) | `POST /api/cart` | FR-07, FR-08, OWASP API6 | **Critical** | AI (`-100k`/`"free"`) + Human (`price=1`/`0`) | 4 | Price Tampering: chấp nhận `price = 1₫`, `0₫`, `-100000₫`, `"free"` |
| `BUG-API-06` | [#46](https://github.com/denny188/CSC13003-eshop/issues/46) | `POST /api/cart` | FR-06, FR-07, SEC-05 | **High** | AI + Human (`1.5`, SQLi `id`) | 11 | Chấp nhận `id` không tồn tại/âm/chuỗi, `quantity <= 0` & số thập phân `1.5` |
| `BUG-API-07` | [#47](https://github.com/denny188/CSC13003-eshop/issues/47) | `POST /api/cart` | FR-07, SEC-04, SEC-06 | **High** | Human-Ext + AI | 7 | Mass Assignment (`role:"admin"`), Stored XSS, `{}`, `text/plain`, HTML stack trace |
| `BUG-API-08` | [#48](https://github.com/denny188/CSC13003-eshop/issues/48) | `POST /api/cart` | FR-08 (State) | **Medium** | **Human-Extended (100%)** | 1 | Giỏ hàng không được xóa sau khi `POST /api/checkout` thành công |
| `BUG-API-09` | [#49](https://github.com/denny188/CSC13003-eshop/issues/49) | `POST /api/admin/import-products` | FR-12, FR-16, SEC-03 | **Critical** | **Human-Extended (100%)** | 1 | Role Escalation: User thường (`role="user"`) gọi được API Admin Import |
| `BUG-API-10` | [#50](https://github.com/denny188/CSC13003-eshop/issues/50) | `POST /api/admin/import-products` | FR-16 (Atomicity) | **High** | **Human-Extended (100%)** | 2 | Thiếu Atomic Rollback: batch hỗn hợp vẫn ghi dòng hợp lệ vào DB |
| `BUG-API-11` | [#51](https://github.com/denny188/CSC13003-eshop/issues/51) | `POST /api/admin/import-products` | FR-15, FR-16 | **High** | AI + Human Audit/Ext | 6 | Không validate `price > 0`, `name` trắng `"   "` và `name > 255` ký tự |
| `BUG-API-12` | [#52](https://github.com/denny188/CSC13003-eshop/issues/52) | `POST /api/admin/import-products` | FR-16, OWASP API8 | **High** | Human-Ext (`[null]`) + AI | 3 | Unhandled `TypeError` gây crash HTTP `500` & lộ stack trace hệ thống |
| `BUG-API-13` | [#53](https://github.com/denny188/CSC13003-eshop/issues/53) | `POST /api/admin/import-products` | FR-15, FR-16, RFC 9110 | **Medium** | **Human-Ext + Audit `INVALID` (100%)** | 4 | Ép `category_id=0 -> 1`, nhận `9999` không tồn tại, trả `200 OK` khi `inserted=0` |
| `BUG-API-14` | [#54](https://github.com/denny188/CSC13003-eshop/issues/54) | `POST /api/admin/import-products` | FR-16, SEC-04 | **Medium** | AI + Human Audit | 3 | Lưu Stored XSS (`<script>`, `<img onerror>`) & `javascript:alert(1)` vào DB |

![Danh sách 14 GitHub Issues nhãn HW06](evidence/github-issues/gh-issues-hw06-list.png)

![Chi tiết Issue #41 kèm ảnh bằng chứng live](evidence/github-issues/gh-issue-41-bug-api-01.png)

---

## 7. Thiết kế & Hiện thực Agent Skill — AI-Driven API Test Generator (§7, Bloom-AI G9.5)

- **Tài liệu thiết kế & Pseudocode:** [`HW06/agent-skill/design.md`](agent-skill/design.md), [`HW06/agent-skill/pseudocode.py`](agent-skill/pseudocode.py), mã nguồn UML [`architecture_diagram.mmd`](agent-skill/architecture_diagram.mmd) & [`architecture_diagram.svg`](agent-skill/architecture_diagram.svg).
- **Reusable Agent Skill chạy thật:** [`.agent/skills/hw06-api-test-generator/SKILL.md`](../.agent/skills/hw06-api-test-generator/SKILL.md) và script Python [`.agent/skills/hw06-api-test-generator/scripts/generate_api_tests.py`](../.agent/skills/hw06-api-test-generator/scripts/generate_api_tests.py).
- **Kết quả kiểm chứng chạy thật trên API thứ 4 (`POST /api/reset-password`) & toàn bộ 31 operations OpenAPI:** Phân tích OpenAPI 3.0.3 YAML thành AST (`3` tham số), tự động sinh **`44` test cases** 4 chiều (Domain EP/BVA, State Transitions, Security `SEC-01..SEC-07`, Strict Ajv Draft-07 Schema) đạt **`0` cảnh báo Quality Gate**, xuất đồng bộ `test_cases_draft.md`, `postman_skeleton.json` (tích hợp thực sự `X-Student-Id: 23120233` và `require('ajv')` Draft-07 schema validation, đã chạy thử trực tiếp với Newman trên `http://localhost:3000`), và `ai02_audit_stub.md` tại [`HW06/agent-skill/demo_output/`](agent-skill/demo_output/). Đồng thời đã stress-test sạch 100% cả **31 / 31 operations** trong `eshop-openapi.yaml` (`0` lỗi URL/header/body/prefix/schema, bao gồm `POST /api/admin/import-products`: `48` TCs kèm `SEC-03` non-admin JWT; `POST /api/cart`: `45` TCs; `GET /api/products`: `27` TCs; `GET /api/products/{id}`: `18` TCs) và đường dẫn lỗi `GET /api/nonexistent` (thoát sạch mã `1`).

![Kiến trúc UML AI-Driven API Test Generator](agent-skill/architecture_diagram.png)

---

## 8. Đặc tả OpenAPI 3.0.3 & Human Audit (§14 Bonus)

Toàn bộ đặc tả API của EShop đã được chuyển đổi sang chuẩn **OpenAPI 3.0.3** hợp lệ (`24` paths, `10` schemas, đã xác thực bằng `PyYAML`) tại [`HW06/openapi/eshop-openapi.yaml`](openapi/eshop-openapi.yaml) và kiểm định đối chiếu 8 hạng mục tại [`HW06/openapi/openapi-audit.md`](openapi/openapi-audit.md) (`2 VALID`, `4 INCOMPLETE`, `2 INVALID`). Bản audit đã bổ sung `ErrorResponse`, đầy đủ mã lỗi `400/401/403/404/500`, ràng buộc `price > 0` / `quantity >= 1` / `name <= 255`, `x-required-role: admin`, header `X-Student-Id: 23120233`, và Shadow API `/api/coupon-usage`.

---

## 9. Tóm tắt AI Audit (`AI-02`/`AI-03`) & AI Critique (§9, §10)

- **AI Audit Report đầy đủ (Phụ lục A):** [`HW06/ai-audit/AI_Audit_Report.md`](ai-audit/AI_Audit_Report.md) (+ PDF) và nhật ký prompt nguyên văn [`HW06/ai-audit/prompt_log.md`](ai-audit/prompt_log.md).
  - Độ chính xác trên 114 AI-generated TCs: **82 VALID (71.9%)**, **25 INCOMPLETE (21.9%)**, **7 INVALID (6.1%)**.
  - Kết luận `AI-02` dài **125 từ** (đúng chuẩn `80–150` từ).
- **AI Critique bắt buộc (§10 — đúng chuẩn `200–300` từ, thực tế `251` từ):** Xem bản độc lập tại [`HW06/AI_Critique.md`](AI_Critique.md) (+ PDF):

> Trong quá trình kiểm thử ba API của EShop, AI bộc lộ ba sai lệch chính: thiên kiến theo mẫu sách giáo khoa, sai oracle nghiệp vụ và mù ngữ cảnh trạng thái. Tại `GET /api/products`, AI tạo payload `iPhone'--` gây âm tính giả trên `LIKE`, bỏ sót `UNION SELECT` 6 cột làm lộ bảng `users` kèm mật khẩu plaintext, bỏ qua Reflected HTML/XSS trong trang lỗi `500` và lỗi SQLite phân biệt chữ hoa tiếng Việt `BÀN PHÍM`. Ở `POST /api/cart`, AI chấp nhận `price = 0`, để test nhiễm trạng thái do dùng chung tài khoản, và bỏ sót lỗi giả mạo giá (`price = 1`), không gộp dòng trùng cùng việc không xóa giỏ sau thanh toán. Nghiêm trọng nhất ở `POST /api/admin/import-products`, AI chỉ kiểm tra thiếu hoặc sai JWT mà quên thử token hợp lệ của người dùng thường để bắt lỗ hổng leo thang đặc quyền `SEC-03`, đồng thời bỏ qua rollback nguyên tử và crash `500` khi mảng chứa `null`. Nguyên nhân cốt lõi là AI chỉ tối ưu từng request đơn lẻ từ đặc tả tóm lược, thiếu mô hình hóa trạng thái đa bước và không đối chiếu SRS với hành vi thật của SQLite/Express. Nguyên tắc cốt lõi tôi rút ra là "AI sinh nháp theo chiều, con người chốt oracle và kiểm chứng": chia prompt bốn chiều, đối chiếu chuẩn ISTQB/OWASP/RFC và chủ động mở rộng kịch bản phân quyền, toàn vẹn nghiệp vụ cùng hậu điều kiện dữ liệu.
