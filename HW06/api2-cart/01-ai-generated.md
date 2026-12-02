# API 2 — Bước 1: Sinh Test Case với AI (`POST /api/cart` — FR-07)

- **Endpoint:** `POST /api/cart` (đối chiếu trạng thái qua `GET /api/cart` & `POST /api/checkout`)
- **Pool / Feature:** Pool B — `FR-07: Giỏ hàng (Shopping Cart)` (liên quan `FR-06`, `FR-08`)
- **Chiến lược Prompting:** Step-by-step (4 lượt prompt riêng biệt theo 4 chiều kiểm thử §6.1).
- **Công cụ AI sử dụng:** Gemini 2.5 Pro (qua Antigravity IDE Agent)
- **Thời điểm sinh:** `2026-12-02 17:38 (GMT+7)`
- **Tổng số Test Case AI sinh:** **38** (`TC-CART-01` → `TC-CART-38`)

---

## Lượt Prompt 1 — Domain Partitions cho 4 tham số `id`, `name`, `price`, `quantity` (18 TCs)

> **Prompt nguyên văn:**
> *"Dựa trên `api_specification.md` (mục 4.2 `POST /api/cart` với body `{id, name, price, quantity}` và header JWT) cùng `README.md` (FR-06, FR-07), hãy áp dụng Phân vùng tương đương & Phân tích giá trị biên sinh 18 test case cho từng tham số (`id`, `quantity`, `price`, `name`)."*

| TC ID | Phân vùng / Kịch bản (AI Output) | Request Body | Expected Result (AI Output) |
| :--- | :--- | :--- | :--- |
| `TC-CART-01` | Hợp lệ — biên dưới `quantity = 1` | `{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1}` | `200 OK`, `{"message":"Added to cart"}`. |
| `TC-CART-02` | Hợp lệ — `quantity = 2` | `{"id":2,"name":"Samsung Galaxy S24 Ultra","price":28000000,"quantity":2}` | `200 OK`, thêm thành công. |
| `TC-CART-03` | Hợp lệ — biên lớn `quantity = 99` | `{"id":3,"name":"MacBook Pro M3","price":45000000,"quantity":99}` | `200 OK`, thêm thành công. |
| `TC-CART-04` | `id` không tồn tại (`999999`) | `{"id":999999,"name":"Ghost","price":100000,"quantity":1}` | `400 Bad Request`. |
| `TC-CART-05` | `id` biên bằng `0` | `{"id":0,"name":"Zero","price":100000,"quantity":1}` | `400 Bad Request`, `{error}`. |
| `TC-CART-06` | `id` số âm (`-1`) | `{"id":-1,"name":"Neg","price":100000,"quantity":1}` | `400 Bad Request`, `{error}`. |
| `TC-CART-07` | `id` sai kiểu chuỗi (`"abc"`) | `{"id":"abc","name":"StrId","price":100000,"quantity":1}` | `400 Bad Request`, `{error}`. |
| `TC-CART-08` | Thiếu trường `id` | `{"name":"iPhone 15 Pro Max","price":30000000,"quantity":1}` | `400 Bad Request`, `{error}`. |
| `TC-CART-09` | `quantity` biên `0` (không hợp lệ) | `{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":0}` | `400 Bad Request`, `{error}`. |
| `TC-CART-10` | `quantity` âm (`-5`) | `{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":-5}` | `400 Bad Request`, `{error}`. |
| `TC-CART-11` | `quantity` sai kiểu chuỗi (`"abc"`) | `{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":"abc"}` | `400 Bad Request`, `{error}`. |
| `TC-CART-12` | Thiếu trường `quantity` | `{"id":1,"name":"iPhone 15 Pro Max","price":30000000}` | `400 Bad Request`, `{error}`. |
| `TC-CART-13` | `price` biên `0` | `{"id":1,"name":"iPhone 15 Pro Max","price":0,"quantity":1}` | `200 OK` (giả định cho phép sản phẩm miễn phí 0₫). |
| `TC-CART-14` | `price` âm (`-100000`) | `{"id":1,"name":"iPhone 15 Pro Max","price":-100000,"quantity":1}` | `400 Bad Request`, `{error}`. |
| `TC-CART-15` | `price` sai kiểu chuỗi (`"free"`) | `{"id":1,"name":"iPhone 15 Pro Max","price":"free","quantity":1}` | `400 Bad Request`, `{error}`. |
| `TC-CART-16` | `name` rỗng (`""`) | `{"id":1,"name":"","price":30000000,"quantity":1}` | `400 Bad Request`, `{error}`. |
| `TC-CART-17` | `name` chuỗi dài | `{"id":1,"name":"chuỗi rất dài...","price":30000000,"quantity":1}` | `400 Bad Request`, `{error}`. |
| `TC-CART-18` | Hợp lệ — sản phẩm phụ kiện `id = 4` | `{"id":4,"name":"Tai nghe AirPods Pro 2","price":6000000,"quantity":3}` | `200 OK`, thêm thành công. |

---

## Lượt Prompt 2 — State Transitions của Giỏ hàng (6 TCs)

> **Prompt nguyên văn:**
> *"Sinh 6 test case chuyển đổi trạng thái cho luồng giỏ hàng: giỏ trống → thêm SP 1 → xác nhận trạng thái 1 SP → thêm SP 2 khác loại → xác nhận trạng thái 2 SP → thực hiện `POST /api/checkout`."*

| TC ID | Kịch bản trạng thái (AI Output) | Request | Expected Result (AI Output) |
| :--- | :--- | :--- | :--- |
| `TC-CART-19` | Trạng thái giỏ trống ban đầu | `GET /api/cart` (dùng token `test@eshop.com`) | `200 OK`, trả về `[]`. |
| `TC-CART-20` | Chuyển trạng thái Trống → 1 sản phẩm | `POST /api/cart` (`id: 1, qty: 1`) | `200 OK`, `{"message":"Added to cart"}`. |
| `TC-CART-21` | Kiểm chứng trạng thái 1 sản phẩm | `GET /api/cart` | `200 OK`, mảng có đúng 1 phần tử (`id: 1, quantity: 1`). |
| `TC-CART-22` | Chuyển trạng thái 1 SP → 2 SP khác nhau | `POST /api/cart` (`id: 2, qty: 2`) | `200 OK`, thêm SP 2 thành công. |
| `TC-CART-23` | Kiểm chứng trạng thái 2 sản phẩm | `GET /api/cart` | `200 OK`, mảng có 2 phần tử (`id: 1` và `id: 2`). |
| `TC-CART-24` | Đặt hàng từ giỏ đang có hàng | `POST /api/checkout` (`{total_amount: 86000000, shipping_address: "227 Nguyen Van Cu, Q5"}`) | `200 OK`, trả về `{message, orderId}`. |

---

## Lượt Prompt 3 — Security Testing theo `SEC-01`..`SEC-07` (9 TCs)

> **Prompt nguyên văn:**
> *"Sinh 9 test case bảo mật cho `POST /api/cart` bám sát `SEC-02` (JWT), `SEC-04` (XSS), `SEC-05` (SQLi), cùng lỗi định dạng JSON / Content-Type."*

| TC ID | Mã SEC | Kịch bản bảo mật (AI Output) | Request | Expected Result (AI Output) |
| :--- | :---: | :--- | :--- | :--- |
| `TC-CART-25` | `SEC-02` | Thiếu header `Authorization` | `POST /api/cart` (không gửi token) | `401 Unauthorized`, `{error}`. |
| `TC-CART-26` | `SEC-02` | Header `Authorization: Bearer` rỗng token | `POST /api/cart` (`Authorization: Bearer `) | `401 Unauthorized`, `{error}`. |
| `TC-CART-27` | `SEC-02` | Token rác sai cấu trúc JWT | `POST /api/cart` (`Authorization: Bearer invalid.token.xyz`) | `403 Forbidden`, `{error}`. |
| `TC-CART-28` | `SEC-02` | JWT giả chữ ký (ký bằng secret sai) | `POST /api/cart` (`Authorization: Bearer <tampered_jwt>`) | `403 Forbidden`, `{error}`. |
| `TC-CART-29` | `SEC-02` | Sai scheme `Basic` thay vì `Bearer` | `POST /api/cart` (`Authorization: Basic dXNlcjpwYXNz`) | `401 Unauthorized`. |
| `TC-CART-30` | `SEC-04` | Stored XSS trong trường `name` | `{"id":1,"name":"<script>alert(1)</script>","price":30000000,"quantity":1}` | `400 Bad Request`. |
| `TC-CART-31` | `SEC-05` | SQL Injection trong trường `name` | `{"id":1,"name":"' OR 1=1--","price":30000000,"quantity":1}` | `200 OK` (do giỏ lưu in-memory nên không lỗi SQL). |
| `TC-CART-32` | `SEC-04` | Gửi JSON sai cú pháp (`{"id": 1, "quantity":`) | Raw malformed JSON, `Content-Type: application/json` | `400 Bad Request`. |
| `TC-CART-33` | `SEC-04` | Sai `Content-Type: text/plain` body `"hello"` | Raw text `"hello"` | `400 Bad Request`. |

---

## Lượt Prompt 4 — Schema Validation (5 TCs)

> **Prompt nguyên văn:**
> *"Sinh 5 test case kiểm tra JSON Schema phản hồi thành công, cấu trúc phần tử trong `GET /api/cart`, schema lỗi 401/403, và header `X-Student-Id` cho `POST /api/cart`."*

| TC ID | Hạng mục Schema (AI Output) | Request | Expected Result (AI Output) |
| :--- | :--- | :--- | :--- |
| `TC-CART-34` | Schema phản hồi `200 OK` của `POST /api/cart` | `POST /api/cart` hợp lệ | `200 OK`, `application/json`, khớp `{message: string}`. |
| `TC-CART-35` | Schema phần tử lưu trong `GET /api/cart` | `GET /api/cart` (user đang test) | `200 OK`, mỗi phần tử có `{id, name, price, quantity}` đúng kiểu. |
| `TC-CART-36` | Schema phản hồi lỗi `401` | `POST /api/cart` không token | `401`, `application/json`, khớp `{error: string}`. |
| `TC-CART-37` | Schema phản hồi lỗi `403` | `POST /api/cart` token sai | `403`, `application/json`, khớp `{error: string}`. |
| `TC-CART-38` | Xác nhận header `X-Student-Id: 23120233` & latency | `POST /api/cart` hợp lệ | `200 OK`, có header `X-Student-Id: 23120233`, thời gian `< 1000ms`. |
