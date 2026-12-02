# API 3 — Bước 1: Sinh Test Case với AI (`POST /api/admin/import-products` — FR-16)

- **Endpoint:** `POST /api/admin/import-products`
- **Pool / Feature:** Pool C — `FR-16: Import Sản phẩm từ CSV (JSON Array)` (liên quan `FR-12`, `FR-15`)
- **Chiến lược Prompting:** Step-by-step (4 lượt prompt riêng biệt theo 4 chiều kiểm thử §6.1).
- **Công cụ AI sử dụng:** Gemini 2.5 Pro (qua Antigravity IDE Agent)
- **Thời điểm sinh:** `2026-12-02 17:41 (GMT+7)`
- **Tổng số Test Case AI sinh:** **38** (`TC-IMP-01` → `TC-IMP-38`)

---

## Lượt Prompt 1 — Domain Partitions (Cấp mảng `products[]` & Cấp từng trường sản phẩm — 19 TCs)

> **Prompt nguyên văn:**
> *"Dựa trên `api_specification.md` (mục 6.3 `POST /api/admin/import-products` nhận `{products: [{name, price, description, imageUrl, category_id}]}`) và `README.md` (FR-15, FR-16), hãy áp dụng EP và BVA sinh 19 test case bao phủ cả cấu trúc mảng `products` lẫn giá trị biên của 5 trường bên trong."*

| TC ID | Phân vùng / Kịch bản (AI Output) | Request Body (`products`) | Expected Result (AI Output) |
| :--- | :--- | :--- | :--- |
| `TC-IMP-01` | Import hợp lệ 1 sản phẩm | `{"products":[{"name":"HW06 Single SP","price":150000,"description":"Mô tả 1","imageUrl":"https://placehold.co/300x300","category_id":1}]}` | `200 OK`, `inserted: 1, errors: []`. |
| `TC-IMP-02` | Import hợp lệ batch 3 sản phẩm | `{"products":[sp1, sp2, sp3]}` | `200 OK`, `inserted: 3, errors: []`. |
| `TC-IMP-03` | Thiếu khóa `products` (`{}`) | `{}` | `400 Bad Request`, `{error}`. |
| `TC-IMP-04` | `products` là `null` | `{"products":null}` | `400 Bad Request`, `{error}`. |
| `TC-IMP-05` | `products` là chuỗi `"invalid"` | `{"products":"invalid"}` | `400 Bad Request`, `{error}`. |
| `TC-IMP-06` | `products` là object thay vì array | `{"products":{"name":"SP","price":10000}}` | `400 Bad Request`, `{error}`. |
| `TC-IMP-07` | `products` là mảng rỗng `[]` | `{"products":[]}` | `400 Bad Request`, `{error}`. |
| `TC-IMP-08` | Phần tử thiếu trường `name` | `{"products":[{"price":50000,"category_id":1}]}` | `200 OK`, `inserted: 0`, `errors` có 1 thông báo thiếu tên. |
| `TC-IMP-09` | Phần tử có `name` rỗng `""` | `{"products":[{"name":"","price":50000,"category_id":1}]}` | `200 OK`, `inserted: 0`, `errors` có 1 thông báo. |
| `TC-IMP-10` | Biên dưới hợp lệ: `name` 1 ký tự `"A"`, `price = 1` | `{"products":[{"name":"A","price":1,"category_id":1}]}` | `200 OK`, `inserted: 1, errors: []`. |
| `TC-IMP-11` | Biên trên hợp lệ: `name` đúng 255 ký tự | `{"products":[{"name":"B".repeat(255),"price":10000,"category_id":1}]}` | `200 OK`, `inserted: 1, errors: []`. |
| `TC-IMP-12` | `description` chứa dấu phẩy & ngoặc kép (RFC 4180) | `{"products":[{"name":"HW06 RFC4180","price":200000,"description":"Mô tả \"cao cấp\", bản 2026","category_id":2}]}` | `200 OK`, `inserted: 1, errors: []`. |
| `TC-IMP-13` | `name` dài quá giới hạn (> 255 ký tự) | `{"products":[{"name":"chuỗi tên rất dài...","price":10000,"category_id":1}]}` | `400 Bad Request`, `{error}`. |
| `TC-IMP-14` | Biên `price = 0` | `{"products":[{"name":"SP Free","price":0,"category_id":1}]}` | `200 OK`, `inserted: 1` (hàng tặng 0₫). |
| `TC-IMP-15` | `price` âm (`-5000`) | `{"products":[{"name":"SP Am","price":-5000,"category_id":1}]}` | `400 Bad Request`, `{error}`. |
| `TC-IMP-16` | `price` sai kiểu chuỗi (`"abc"`) | `{"products":[{"name":"SP Chuoi","price":"abc","category_id":1}]}` | `400 Bad Request`, `{error}`. |
| `TC-IMP-17` | Thiếu / `null` trường `price` | `{"products":[{"name":"SP NullPrice","price":null,"category_id":1}]}` | `400 Bad Request`, `{error}`. |
| `TC-IMP-18` | `description` và `imageUrl` rỗng (tùy chọn) | `{"products":[{"name":"HW06 Optional Empty","price":99000,"description":"","imageUrl":"","category_id":1}]}` | `200 OK`, `inserted: 1, errors: []`. |
| `TC-IMP-19` | `category_id` hợp lệ = `2` (Laptop) | `{"products":[{"name":"HW06 Cat2","price":15000000,"category_id":2}]}` | `200 OK`, `inserted: 1, errors: []`. |

---

## Lượt Prompt 2 — State Transitions & Persistence (5 TCs)

> **Prompt nguyên văn:**
> *"Sinh 5 test case kiểm thử sự thay đổi trạng thái dữ liệu trong CSDL trước và sau khi import sản phẩm bằng `POST /api/admin/import-products` đối chiếu qua `GET /api/products`."*

| TC ID | Kịch bản trạng thái (AI Output) | Request | Expected Result (AI Output) |
| :--- | :--- | :--- | :--- |
| `TC-IMP-20` | Đo trạng thái ban đầu trước import | `GET /api/products` | `200 OK`, lưu số lượng sản phẩm hiện tại `preImportCount`. |
| `TC-IMP-21` | Import batch 2 sản phẩm có tên định danh | `POST /api/admin/import-products` (`HW06_ImpBatch_01`, `HW06_ImpBatch_02`) | `200 OK`, `inserted: 2, errors: []`. |
| `TC-IMP-22` | Kiểm chứng sản phẩm đã lưu vào DB | `GET /api/products` | `200 OK`, tổng số sản phẩm > 5. |
| `TC-IMP-23` | Tìm kiếm sản phẩm vừa import có `imageUrl` hợp lệ | Import `HW06_ImpImg` → `GET /api/products?search=HW06_ImpImg` | `200 OK`, trả về đúng sản phẩm với `imageUrl` khớp. |
| `TC-IMP-24` | Import batch lớn (15 sản phẩm hợp lệ) | `POST /api/admin/import-products` (15 items) | `200 OK`, `inserted: 15, errors: []`, latency `< 2000ms`. |

---

## Lượt Prompt 3 — Security Testing theo `SEC-01`..`SEC-07` (9 TCs)

> **Prompt nguyên văn:**
> *"Sinh 9 test case bảo mật cho `POST /api/admin/import-products` bao gồm xác thực JWT (`SEC-02`), Stored XSS (`SEC-04`), SQL Injection (`SEC-05`), JSON sai cú pháp và Content-Type sai."*

| TC ID | Mã SEC | Kịch bản bảo mật (AI Output) | Request | Expected Result (AI Output) |
| :--- | :---: | :--- | :--- | :--- |
| `TC-IMP-25` | `SEC-02` | Thiếu header `Authorization` | `POST /api/admin/import-products` (no auth) | `401 Unauthorized`, `{error}`. |
| `TC-IMP-26` | `SEC-02` | JWT rác sai định dạng | `Authorization: Bearer bad.jwt.token` | `403 Forbidden`, `{error}`. |
| `TC-IMP-27` | `SEC-02` | JWT giả chữ ký | `Authorization: Bearer <tampered_jwt>` | `403 Forbidden`, `{error}`. |
| `TC-IMP-28` | `SEC-04` | Stored XSS trong `name` | `name: "<script>alert('xss')</script>"` | `400 Bad Request`. |
| `TC-IMP-29` | `SEC-04` | Stored XSS trong `description` | `description: "<img src=x onerror=alert(1)>"` | `400 Bad Request`, `{error}`. |
| `TC-IMP-30` | `SEC-04` | `javascript:` URI trong `imageUrl` | `imageUrl: "javascript:alert(1)"` | `400 Bad Request`. |
| `TC-IMP-31` | `SEC-05` | SQL Injection trong trường `name` | `name: "HW06_SQLi', 1, '', '', 1); DROP TABLE products;--"` | `400 Bad Request` (từ chối ký tự SQL). |
| `TC-IMP-32` | `SEC-04` | Malformed JSON syntax | Raw `{"products":[{"name":"Broken"` | `400 Bad Request`. |
| `TC-IMP-33` | `SEC-04` | Sai `Content-Type: text/plain` | Raw `"name,price\nSP,1000"` | `400 Bad Request`. |

---

## Lượt Prompt 4 — Schema Validation (5 TCs)

> **Prompt nguyên văn:**
> *"Sinh 5 test case xác nhận JSON Schema phản hồi thành công, phản hồi lỗi 400/401/403, header `X-Student-Id`, và cấu trúc sản phẩm sau khi import."*

| TC ID | Hạng mục Schema (AI Output) | Request | Expected Result (AI Output) |
| :--- | :--- | :--- | :--- |
| `TC-IMP-34` | Schema phản hồi thành công `200 OK` | `POST /api/admin/import-products` hợp lệ | `200 OK`, `application/json`, khớp `{message: string, inserted: number, errors: array}`. |
| `TC-IMP-35` | Schema lỗi `400` khi mảng rỗng | `{"products":[]}` | `400`, `application/json`, khớp `{error: string}`. |
| `TC-IMP-36` | Schema lỗi `401` khi thiếu token | Không gửi `Authorization` | `401`, `application/json`, khớp `{error: string}`. |
| `TC-IMP-37` | Schema lỗi `403` khi sai token | Token rác | `403`, `application/json`, khớp `{error: string}`. |
| `TC-IMP-38` | Header `X-Student-Id: 23120233` & đối chiếu schema bản ghi đã lưu | Import `HW06_SchemaCheck` → kiểm tra qua `GET /api/products` | Header có `X-Student-Id: 23120233`; bản ghi đọc ra khớp strict schema `Product`. |
