# API 3 — Bước 3: Bổ sung Test Case Nâng cao của Sinh viên (`POST /api/admin/import-products` — Human Extended)

- **Endpoint:** `POST /api/admin/import-products` (`FR-16`, `FR-12`, `FR-15`)
- **Người thiết kế:** Nguyễn Lê Hữu Điền (`23120233`)
- **Số Test Case bổ sung:** **7** (`TC-IMP-39` → `TC-IMP-45`, vượt ngưỡng tối thiểu ≥ 5 của §6.3)
- **Tổng quy mô cuối cùng API 3:** `38 (AI sau audit) + 7 (Human-Extended) = 45 Test Cases`

---

## 1. Danh sách 7 Test Case Bổ sung

| TC ID | Danh mục | Kịch bản & Dữ liệu đầu vào | Expected Result (Oracle theo Đặc tả) | Lỗi thực tế phát hiện |
| :--- | :---: | :--- | :--- | :---: |
| `TC-IMP-39` | Security (`SEC-03` / `FR-12` — **CRITICAL**) | **Role Escalation — User thường gọi API Admin:** Dùng JWT hợp lệ của tài khoản `test@eshop.com` (`role: "user"`) gọi `POST /api/admin/import-products` với 1 sản phẩm hợp lệ. | `403 Forbidden`, `{"error": string}` — bắt buộc kiểm tra `role === 'admin'` trong JWT theo **FR-12**, **SEC-03** và **OWASP API5:2023 (BFLA)**. | `BUG-API-09` *(Critical)* |
| `TC-IMP-40` | State Transition / Atomicity (`FR-16`) | **Atomic Rollback — Batch hỗn hợp `[Hợp lệ, Thiếu name]`:** Gửi `[{name:"HW06_RollbackMarker_A", price:50000, category_id:1}, {price:60000, category_id:1}]`, sau đó truy vấn `GET /api/products?search=HW06_RollbackMarker_A`. | `400 Bad Request` **VÀ** `HW06_RollbackMarker_A` **KHÔNG** được phép tồn tại trong CSDL (toàn bộ giao dịch phải rollback theo FR-16). | `BUG-API-10` *(High)* |
| `TC-IMP-41` | State Transition / Atomicity (`FR-16`) | **Atomic Rollback — Batch hỗn hợp `[Hợp lệ, Giá âm]`:** Gửi `[{name:"HW06_RollbackMarker_B", price:50000, category_id:1}, {name:"HW06_BadPrice", price:-999, category_id:1}]`, sau đó kiểm tra `GET /api/products?search=HW06_RollbackMarker_B`. | `400 Bad Request` **VÀ** `HW06_RollbackMarker_B` **KHÔNG** tồn tại trong CSDL (rollback nguyên tử). | `BUG-API-10` *(High)* |
| `TC-IMP-42` | Security / Stability (`OWASP API8`) | **Null Element Server Crash (`{"products":[null]}`):** Gửi mảng chứa phần tử `null` với Admin JWT. | `400 Bad Request`, `Content-Type: application/json`, `{error: string}` — **không** được gây `500 Internal Server Error` (`TypeError: Cannot read properties of null`) làm lộ stack trace đường dẫn hệ thống! | `BUG-API-12` *(High)* |
| `TC-IMP-43` | Schema / Semantics (`RFC 9110`) | **Batch lỗi 100% (2 dòng đều thiếu/rỗng `name`):** Gửi `{"products":[{"price":10000},{"name":"","price":20000}]}`. | `400 Bad Request`, `{error: string}` — tuyệt đối **không** trả `200 OK` với `inserted: 0` gây đánh lừa client/CI rằng import thành công. | `BUG-API-13` *(Medium)* |
| `TC-IMP-44` | Domain / Referential Integrity (`FR-15`) | **`category_id: 0` Silent Coercion & `category_id: 9999` không tồn tại:** Gửi batch gồm 2 sản phẩm có `category_id: 0` và `category_id: 9999`. | `400 Bad Request`, `{error: string}` — không được âm thầm ép `0 -> 1` bằng toán tử `|| 1` và phải kiểm tra khóa ngoại tồn tại trong bảng `categories`. | `BUG-API-13` *(Medium)* |
| `TC-IMP-45` | Domain / Validation (`FR-15`, `FR-16`) | **Tên sản phẩm chỉ gồm khoảng trắng (`name: "   "`):** Gửi `{"products":[{"name":"   ","price":50000,"category_id":1}]}`. | `400 Bad Request`, `{error: string}` — kiểm tra `!row.name.trim()` để chặn chuỗi trắng vượt qua kiểm tra truthy sơ sài `!row.name`. | `BUG-API-11` *(High)* |

---

## 2. Phân tích Nguyên nhân AI Bỏ sót (Why AI Missed These Cases — §6.3)

1. **Nhầm lẫn giữa Xác thực (Authentication — `SEC-02`) và Phân quyền (Authorization — `SEC-03`) — `TC-IMP-39`:**
   - Đây là điểm mù kinh điển và nguy hiểm nhất của LLM khi kiểm thử bảo mật API (**OWASP API5:2023 Broken Function Level Authorization**): AI chỉ sinh đủ 3 test `SEC-02` (thiếu token, token rác, token giả chữ ký) mà **quên hoàn toàn kịch bản dùng JWT hợp lệ của User thường (`test@eshop.com`, `role: "user"`) gọi vào endpoint `/api/admin/*`**. Chính test case bổ sung này đã phanh phui lỗi **Critical `BUG-API-09` (Role Escalation)**.
2. **Bỏ sót Kiểm chứng Hậu điều kiện CSDL (*Post-Condition DB Verification*) — `TC-IMP-40`, `TC-IMP-41`:**
   - AI dừng lại ở việc kiểm tra mã phản hồi đơn lẻ cho các trường hợp lỗi toàn phần, không nghĩ tới kịch bản **batch hỗn hợp `[dòng hợp lệ, dòng lỗi]`** kết hợp truy vấn ngược `GET /api/products` để chứng minh tính nguyên tử (*All-or-Nothing Rollback*) của FR-16 bị phá vỡ (`BUG-API-10`).
3. **Bỏ sót Idiom Lập trình JavaScript & Ngoại lệ Runtime (*JS Falsy / Null Dereference Blind Spots*) — `TC-IMP-42`, `TC-IMP-44`, `TC-IMP-45`:**
   - AI không kiểm thử phần tử `null` bên trong mảng JSON hợp lệ (`{"products": [null]}`) — thứ đánh sập Express bằng lỗi 500 `TypeError` và lộ nguyên đường dẫn ổ đĩa cục bộ (`BUG-API-12`).
   - AI cũng không nhận ra 2 bẫy truthy/falsy đặc thù của JavaScript trong backend: `"   "` là truthy (vượt qua `if (!row.name)`) và `0` là falsy (bị `row.category_id || 1` âm thầm biến thành danh mục `1`), cũng như việc SQLite mặc định tắt `PRAGMA foreign_keys` nên `category_id: 9999` không tự bị từ chối.
