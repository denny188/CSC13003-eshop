# Danh sách 8 Tính năng Postman Đã Áp dụng (`HW06` — `23120233`)

- **Sinh viên:** Nguyễn Lê Hữu Điền (`23120233`)
- **Collection chính:** `HW06/postman/EShop_HW06_23120233.postman_collection.json` (`135` Test Cases + `14` Setup requests = `149` items)
- **Collection Data-Driven:** `HW06/postman/EShop_HW06_DataDriven.postman_collection.json` + `HW06/postman/data/api_data_driven.csv` (`30` dòng dữ liệu)
- **Environments:** `HW06/postman/EShop_Local.postman_environment.json` & `HW06/postman/EShop_CI.postman_environment.json`

---

## Tổng hợp 8 Tính năng Postman & Bằng chứng Thực thi

| # | Tính năng Postman | Cách áp dụng trong HW06 | Artifact / Minh chứng |
| :-: | :--- | :--- | :--- |
| **1** | **Workspaces** | Tổ chức toàn bộ Collections, Environments, Mock Server và Monitor trong Workspace riêng `HW06-EShop-API-23120233` trên Postman Desktop để đồng bộ quản lý và phân tách rõ với các dự án khác. | Ảnh chụp Workspace (`HW06/evidence/postman/postman-workspace.png` — *chụp từ Postman Desktop*) |
| **2** | **Collections & Folders** | Phân cấp rõ ràng 4 thư mục trong `EShop_HW06_23120233.postman_collection.json`: `00 - Setup & Auth` (14 requests tạo token & cô lập user), `01 - API 1: GET /api/products` (45 TCs), `02 - API 2: POST /api/cart` (45 TCs), `03 - API 3: POST /api/admin/import-products` (45 TCs). | `HW06/postman/EShop_HW06_23120233.postman_collection.json` |
| **3** | **Variables (Collection, Environment & Dynamic)** | Sử dụng Collection Variables (`baseUrl`, `studentId = 23120233`), Environment Variables (`adminEmail`, `adminPassword`, `userEmail`, `userPassword`) và Runtime Dynamic Variables (`adminToken`, `userToken`, `cartValidToken`, `cartStateToken`, `cartMergeToken`, `stateProductId`, `preImportCount`) để xâu chuỗi request (request chaining) và cô lập dữ liệu kiểm thử. | `HW06/postman/EShop_Local.postman_environment.json`, `EShop_HW06_23120233.postman_collection.json` |
| **4** | **Environments (Local & CI)** | Tách biệt 2 file môi trường `EShop_Local` (chạy thủ công trên máy cục bộ `http://localhost:3000`) và `EShop_CI` (chạy tự động trong GitHub Actions workflow `.github/workflows/api-tests.yml`). | `HW06/postman/EShop_Local.postman_environment.json`, `HW06/postman/EShop_CI.postman_environment.json` |
| **5** | **Pre-request Scripts & Test Scripts (`Ajv` JSON Schema + `pm.sendRequest`)** | • **Collection-level Pre-request Script** tự động gắn header `X-Student-Id: 23120233` vào **100% request** (`0` request thiếu header trên tổng `162` lượt gọi HTTP) và in log chi tiết ra Postman Console.<br>• **Test Scripts** tích hợp `require('ajv')` kiểm tra JSON Schema chặt (`additionalProperties: false`), `pm.sendRequest()` để thiết lập & xác minh hậu điều kiện CSDL (Atomic Rollback FR-16, Duplicate Merge FR-07, CRUD State Transitions FR-05). | `HW06/newman/newman-report-full.html`, `HW06/newman/newman-cli-output.txt`, `HW06/evidence/postman/postman-console-x-student-id.png` |
| **6** | **Data-Driven Runs (Collection Runner / Newman `-d`)** | Tách bộ dữ liệu CSV 30 dòng (`api_data_driven.csv`) phủ cả 3 API (tìm kiếm hợp lệ/Unicode/wildcard/SQLi, giỏ hàng biên số lượng/Price Tampering/XSS, import biên giá/danh mục/XSS), kết hợp `pm.iterationData.get(...)` và `pm.execution.skipRequest()`, thực thi bằng `newman run ... -d HW06/postman/data/api_data_driven.csv`. | `HW06/postman/data/api_data_driven.csv`, `HW06/newman/newman-report-datadriven.html` |
| **7** | **Mock Servers (Saved Examples)** | Định nghĩa sẵn **12 Saved Examples** đại diện cho các mã `200`, `400`, `401`, `403`, `404` trên cả 3 API trong Collection (`GET /api/products`, `POST /api/cart`, `POST /api/admin/import-products`) và khởi tạo Postman Mock Server thật tại `https://55337d59-3132-4ec6-9bc0-b7a0245acbae.mock.pstmn.io` (xác minh `GET /api/products` trả `200 OK` không cần bật backend local). | Saved Examples trong `EShop_HW06_23120233.postman_collection.json`, ảnh chụp Mock Server (`HW06/evidence/postman/postman-mock-server.png`) |
| **8** | **Monitors** | Cấu hình Postman Monitor `EShop-HW06-Monitor-23120233` chạy trên Postman Cloud (region `US East`) kết hợp Environment `EShop_Mock (23120233)` thực thi `162` requests, minh họa cơ chế chạy định kỳ & cảnh báo trạng thái *Unhealthy* tự động khi các bước stateful `[SETUP]` đòi DB thật không khả dụng trên Mock tĩnh. | Ảnh chụp Postman Monitor (`HW06/evidence/postman/postman-monitor.png`) |

---

## Tóm tắt Kết quả Chạy Newman trên SUT Nguyên bản (`http://localhost:3000`)

- **Hostname xác thực (§11 Anti-AI-Cheat):** `http://localhost:3000`
- **Tỷ lệ gắn header `X-Student-Id: 23120233`:** `162 / 162` HTTP requests (**100.0%**)
- **Bộ chính (Full Suite — 135 Test Cases):**
  - `00 - Setup & Auth`: 14/14 PASS
  - `API 1 (GET /api/products)`: **30 PASS / 15 FAIL** (tổng 45 TCs)
  - `API 2 (POST /api/cart)`: **21 PASS / 24 FAIL** (tổng 45 TCs)
  - `API 3 (POST /api/admin/import-products)`: **26 PASS / 19 FAIL** (tổng 45 TCs)
  - **Tổng cộng:** **77 PASS / 58 FAIL** (tổng 135 TCs, 0 script errors — 58 ca FAIL xác minh trung thực 14 lỗ hổng thật `BUG-API-01..14`).
- **Bộ Data-Driven (`api_data_driven.csv` — 30 Iterations):**
  - `30` iterations (`60` requests thực thi, `70` assertions): **50 PASS / 20 FAIL** (0 script errors — toàn bộ 20 assertion fail tương ứng chính xác với các dòng dữ liệu biên/tấn công vi phạm đặc tả trên SUT nguyên bản).
