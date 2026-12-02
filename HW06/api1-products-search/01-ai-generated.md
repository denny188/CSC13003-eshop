# API 1 — Bước 1: Sinh Test Case với AI (`GET /api/products` — FR-05)

- **Endpoint:** `GET /api/products` (kèm query tùy chọn `?search=<keyword>`)
- **Pool / Feature:** Pool A — `FR-05: Xem danh sách & Tìm kiếm sản phẩm`
- **Chiến lược Prompting:** Step-by-step (4 lượt prompt riêng biệt theo 4 chiều kiểm thử §6.1, không dùng một prompt chung duy nhất).
- **Công cụ AI sử dụng:** Gemini 2.5 Pro (qua Antigravity IDE Agent)
- **Thời điểm sinh:** `2026-12-02 17:35 (GMT+7)`
- **Tổng số Test Case AI sinh:** **38** (`TC-PROD-01` → `TC-PROD-38`)

---

## Lượt Prompt 1 — Domain Partitions cho tham số `search` (14 TCs)

> **Prompt nguyên văn:**
> *"Dựa trên `api_specification.md` (mục 3.1 `GET /api/products?search=keyword`) và `README.md` (FR-05), hãy áp dụng kỹ thuật Phân vùng tương đương (Equivalence Partitioning) và Phân tích giá trị biên (Boundary Value Analysis) để sinh 14 test case cho tham số truy vấn `search` (bao gồm bỏ trống, rỗng, khoảng trắng, khớp chính xác, khớp một phần, không khớp, hoa/thường, tiếng Việt có dấu, ký tự đặc biệt, chuỗi dài, URL-encoded, tham số lạ)."*

| TC ID | Phân vùng / Kịch bản (AI Output) | Request | Expected Result (AI Output) |
| :--- | :--- | :--- | :--- |
| `TC-PROD-01` | Không truyền tham số `search` | `GET /api/products` | `200 OK`, trả về mảng JSON toàn bộ sản phẩm seed (≥ 5 sản phẩm). |
| `TC-PROD-02` | `search` rỗng (`""`) | `GET /api/products?search=` | `200 OK`, trả về toàn bộ danh sách sản phẩm (≥ 5). |
| `TC-PROD-03` | `search` chỉ gồm khoảng trắng | `GET /api/products?search=%20%20%20` | `200 OK`, trả về mảng rỗng `[]`. *(AI giả định không trim)* |
| `TC-PROD-04` | Khớp chính xác tên sản phẩm | `GET /api/products?search=iPhone%2015%20Pro%20Max` | `200 OK`, mảng gồm đúng 1 sản phẩm `iPhone 15 Pro Max`. |
| `TC-PROD-05` | Khớp một phần (substring) | `GET /api/products?search=Pro` | `200 OK`, mảng chứa 3 sản phẩm có chữ `Pro` (`iPhone 15 Pro Max`, `MacBook Pro M3`, `Tai nghe AirPods Pro 2`). |
| `TC-PROD-06` | Từ khóa không khớp sản phẩm nào | `GET /api/products?search=NonExistentXYZ999` | `200 OK`, trả về mảng rỗng `[]`. |
| `TC-PROD-07` | Chữ thường ASCII | `GET /api/products?search=iphone` | `200 OK`, tìm thấy `iPhone 15 Pro Max` (không phân biệt hoa thường). |
| `TC-PROD-08` | Chữ hoa ASCII | `GET /api/products?search=MACBOOK` | `200 OK`, tìm thấy `MacBook Pro M3`. |
| `TC-PROD-09` | Tiếng Việt có dấu | `GET /api/products?search=B%C3%A0n%20ph%C3%ADm` | `200 OK`, tìm thấy `Bàn phím cơ Keychron Q1`. |
| `TC-PROD-10` | Từ khóa toàn chữ số | `GET /api/products?search=15` | `200 OK`, tìm thấy `iPhone 15 Pro Max`. |
| `TC-PROD-11` | Ký tự đặc biệt không phải SQL meta | `GET /api/products?search=!@$^&*()` | `200 OK`, trả về mảng rỗng `[]`, không lỗi 500. |
| `TC-PROD-12` | Khoảng trắng URL-encoded giữa từ | `GET /api/products?search=MacBook%20Pro` | `200 OK`, tìm thấy `MacBook Pro M3`. |
| `TC-PROD-13` | Chuỗi tìm kiếm rất dài (500 ký tự `'a'`) | `GET /api/products?search=aaa...(500)` | `200 OK`, trả về mảng rỗng `[]`, không crash. |
| `TC-PROD-14` | Kèm tham số query lạ không khai báo | `GET /api/products?foo=bar&page=1` | `200 OK`, bỏ qua tham số lạ và trả về toàn bộ danh sách sản phẩm. |

---

## Lượt Prompt 2 — State Transitions & Tính nhất quán Dữ liệu (6 TCs)

> **Prompt nguyên văn:**
> *"Tiếp tục với `GET /api/products` (FR-05), hãy sinh 6 test case kiểm thử chuyển đổi trạng thái dữ liệu (State Transitions & CRUD Consistency) khi danh sách sản phẩm thay đổi qua các thao tác `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` và kiểm tra tính idempotent."*

| TC ID | Kịch bản chuyển trạng thái (AI Output) | Chuỗi thao tác / Request | Expected Result (AI Output) |
| :--- | :--- | :--- | :--- |
| `TC-PROD-15` | Trạng thái khởi tạo (Seed Baseline) | `GET /api/products` | `200 OK`, tồn tại đủ 5 sản phẩm seed ban đầu. |
| `TC-PROD-16` | Trạng thái sau `POST /api/products` | Tạo `HW06_StateProd_Alpha` → `GET /api/products?search=HW06_StateProd_Alpha` | `200 OK`, danh sách trả về sản phẩm mới tạo đúng tên & giá. |
| `TC-PROD-17` | Trạng thái sau `PUT /api/products/:id` (tên mới) | Sửa tên thành `HW06_StateProd_Beta` → `GET /api/products?search=HW06_StateProd_Beta` | `200 OK`, tìm thấy sản phẩm với tên mới `HW06_StateProd_Beta`. |
| `TC-PROD-18` | Trạng thái sau `PUT /api/products/:id` (tên cũ) | Sau bước 17 → `GET /api/products?search=HW06_StateProd_Alpha` | `200 OK`, trả về mảng rỗng `[]` (tên cũ không còn tồn tại). |
| `TC-PROD-19` | Trạng thái sau `DELETE /api/products/:id` | Xóa sản phẩm vừa tạo → `GET /api/products?search=HW06_StateProd_Beta` | `200 OK`, trả về mảng rỗng `[]`. |
| `TC-PROD-20` | Tính Idempotent của `GET` | Gọi `GET /api/products?search=Samsung` 2 lần liên tiếp | Cả 2 lần trả về `200 OK` với số lượng và nội dung giống hệt nhau. |

---

## Lượt Prompt 3 — Security Testing theo `SEC-01`..`SEC-07` (12 TCs)

> **Prompt nguyên văn:**
> *"Đối chiếu `SEC-01` đến `SEC-07` trong `README.md`, hãy sinh 12 test case bảo mật cho `GET /api/products` tập trung vào SQL Injection (`SEC-05`), XSS (`SEC-04`), xác thực/phân quyền (`SEC-02`, `SEC-03`), và rò rỉ dữ liệu nhạy cảm (`SEC-01`)."*

| TC ID | Mã SEC | Kịch bản bảo mật (AI Output) | Request | Expected Result (AI Output) |
| :--- | :---: | :--- | :--- | :--- |
| `TC-PROD-21` | `SEC-05` | SQL Injection classic `' OR '1'='1` | `GET /api/products?search=' OR '1'='1` | `200 OK`, trả về `[]` (không trả toàn bộ danh sách). |
| `TC-PROD-22` | `SEC-05` | Boolean-based SQL Injection | `GET /api/products?search=iPhone' OR 1=1--` | `200 OK`, trả về `[]`, không bypass bộ lọc. |
| `TC-PROD-23` | `SEC-05` | Error-based SQLi bằng dấu nháy đơn `'` | `GET /api/products?search='` | `400 Bad Request` hoặc `200 OK` trả về `[]`, không lỗi `500`. |
| `TC-PROD-24` | `SEC-05` | SQL Comment Injection | `GET /api/products?search=iPhone'--` | `200 OK`, trả về `[]`. |
| `TC-PROD-25` | `SEC-05` | Stacked Query SQLi (`DROP TABLE`) | `GET /api/products?search='; DROP TABLE products;--` | `200 OK` `[]`, bảng `products` vẫn nguyên vẹn. |
| `TC-PROD-26` | `SEC-04` | XSS payload cơ bản `<script>` | `GET /api/products?search=<script>alert(1)</script>` | `200 OK`, `Content-Type: application/json`, trả về `[]`. |
| `TC-PROD-27` | `SEC-02` | Public read không cần JWT | `GET /api/products` (không có `Authorization`) | `200 OK`, trả về danh sách sản phẩm công khai. |
| `TC-PROD-28` | `SEC-02` | Truyền JWT rác vào endpoint public | `GET /api/products` (`Authorization: Bearer invalid.jwt.token`) | `200 OK` (hoặc bỏ qua token rác), không crash `500`. |
| `TC-PROD-29` | `SEC-01` | Kiểm tra không rò rỉ trường nhạy cảm | `GET /api/products` | Response không chứa `password`, `reset_token`, `login_attempts`. |
| `TC-PROD-30` | `SEC-05` | Chuỗi nháy đơn lặp gây lỗi cú pháp SQL | `GET /api/products?search=''';` | `200 OK`, `[]`, không lộ thông báo lỗi CSDL. |
| `TC-PROD-31` | `SEC-02` | Gọi với JWT hợp lệ của User thường | `GET /api/products` (`Authorization: Bearer {{userToken}}`) | `200 OK`, trả về danh sách sản phẩm hợp lệ. |
| `TC-PROD-32` | `SEC-03` | Gọi với JWT hợp lệ của Admin | `GET /api/products` (`Authorization: Bearer {{adminToken}}`) | `200 OK`, trả về đúng cấu trúc công khai không dư trường nội bộ. |

---

## Lượt Prompt 4 — Schema Validation (6 TCs)

> **Prompt nguyên văn:**
> *"Cuối cùng, hãy sinh 6 test case kiểm tra chặt chẽ cấu trúc JSON Schema, kiểu dữ liệu, header phản hồi và hiệu năng cơ bản cho `GET /api/products`."*

| TC ID | Hạng mục Schema (AI Output) | Request | Expected Result (AI Output) |
| :--- | :--- | :--- | :--- |
| `TC-PROD-33` | Header `Content-Type` và cấu trúc mảng gốc | `GET /api/products` | `200 OK`, `Content-Type` chứa `application/json`, root là JSON Array. |
| `TC-PROD-34` | Strict JSON Schema từng phần tử Product | `GET /api/products` | Mỗi item thỏa mãn `{id: int>=1, name: string, price: number>0, description: string, imageUrl: string, category_id: int>=1}`, không thừa trường. |
| `TC-PROD-35` | Schema khi kết quả rỗng | `GET /api/products?search=NoSuchItem999` | `200 OK`, `Content-Type: application/json`, body chính xác là `[]`. |
| `TC-PROD-36` | Tính đồng nhất kiểu dữ liệu `price` (ID chẵn/lẻ) | `GET /api/products` | Mọi sản phẩm (kể cả ID chẵn 2, 4) có `typeof price === "number"`. |
| `TC-PROD-37` | Kiểm tra header định danh & thời gian phản hồi | `GET /api/products` (`X-Student-Id: 23120233`) | `200 OK`, thời gian phản hồi `< 1000ms`. |
| `TC-PROD-38` | Định dạng JSON khi từ khóa chứa dấu nháy đơn hợp lệ | `GET /api/products?search=O'Reilly` | `200 OK`, `Content-Type: application/json`, trả về `[]` (không trả HTML 500). |
