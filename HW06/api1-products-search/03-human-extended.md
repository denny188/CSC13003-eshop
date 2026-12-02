# API 1 — Bước 3: Bổ sung Test Case Nâng cao của Sinh viên (`GET /api/products` — Human Extended)

- **Endpoint:** `GET /api/products` (`FR-05`)
- **Người thiết kế:** Nguyễn Lê Hữu Điền (`23120233`)
- **Số Test Case bổ sung:** **7** (`TC-PROD-39` → `TC-PROD-45`, vượt ngưỡng tối thiểu ≥ 5 của §6.3)
- **Tổng quy mô cuối cùng API 1:** `38 (AI sau audit) + 7 (Human-Extended) = 45 Test Cases`

---

## 1. Danh sách 7 Test Case Bổ sung

| TC ID | Danh mục | Kịch bản & Dữ liệu đầu vào | Expected Result (Oracle theo Đặc tả) | Lỗi thực tế phát hiện |
| :--- | :---: | :--- | :--- | :---: |
| `TC-PROD-39` | Security (`SEC-05` + `SEC-01`) | **6-Column `UNION SELECT` Credential Exfiltration:** `GET /api/products?search=xyz' UNION SELECT id, email, password, role, name, 1 FROM users--` | `200 OK`, `application/json`, trả về `[]`; tuyệt đối **không** chứa `admin@eshop.com`, `Admin123!`, `test@eshop.com`. | `BUG-API-01` *(Critical)* |
| `TC-PROD-40` | Security / Domain (`SEC-05`) | **SQL `LIKE` Wildcard `%` Injection:** `GET /api/products?search=%25` (ký tự `%` literal) | `200 OK`, `application/json`, trả về `[]` (không có sản phẩm nào tên chứa `%`; không được dump toàn bộ 5 sản phẩm). | `BUG-API-03` *(Medium)* |
| `TC-PROD-41` | Security / Domain (`SEC-05`) | **SQL `LIKE` Single-Character Wildcard `_` Injection:** `GET /api/products?search=_` | `200 OK`, `application/json`, trả về `[]` (ký tự `_` phải được escape literal, không khớp mọi sản phẩm). | `BUG-API-03` *(Medium)* |
| `TC-PROD-42` | Domain / Unicode (`FR-05`) | **Tìm kiếm không phân biệt hoa/thường tiếng Việt có dấu (Unicode Case-Insensitivity):** `GET /api/products?search=B%C3%80N%20PH%C3%8DM` (`BÀN PHÍM`) | `200 OK`, trả về 1 sản phẩm `Bàn phím cơ Keychron Q1` (tìm kiếm tiếng Việt phải case-insensitive cho cả ký tự có dấu `À/à`, `Í/í`). | `BUG-API-03` *(Medium)* |
| `TC-PROD-43` | Security (`SEC-04` + Schema) | **Reflected HTML/XSS trong trang lỗi SQL 500:** `GET /api/products?search=' "<img src=x onerror=alert(1)>"` | `200 OK`, `Content-Type: application/json`, trả về `[]`; **không** trả HTTP `500` dạng `text/html` và **không** phản chiếu thẻ `<img src=x onerror=alert(1)>` thô. | `BUG-API-02` *(High)* |
| `TC-PROD-44` | Domain / BVA (`FR-05`) | **Trim khoảng trắng đầu/cuối từ khóa tìm kiếm:** `GET /api/products?search=%20iPhone%20` | `200 OK`, tự động `.trim()` khoảng trắng thừa hai đầu và trả về `iPhone 15 Pro Max`. | `BUG-API-03` *(Medium)* |
| `TC-PROD-45` | Security / Robustness (`RFC 9110`) | **HTTP Parameter Pollution (HPP — lặp tham số `search`):** `GET /api/products?search=iPhone&search=Samsung` | `400 Bad Request` (`application/json`, `{error: string}`) từ chối tham số lặp thay vì âm thầm ép kiểu mảng Express sang chuỗi `"iPhone,Samsung"`. | `BUG-API-03` *(Medium)* |

---

## 2. Phân tích Nguyên nhân AI Bỏ sót (Why AI Missed These Cases — §6.3)

1. **Giới hạn mô hình theo mẫu sách giáo khoa (*Textbook Bias*) — `TC-PROD-39`, `TC-PROD-43`:**
   - Khi nhắc tới SQL Injection, AI chỉ sinh các payload phổ biến chung chung như `' OR '1'='1` hoặc `'`, mà không tự suy luận cấu trúc **6 cột của bảng `products`** để ghép `UNION SELECT id, email, password, role, name, 1 FROM users--` khai thác trực tiếp bảng `users` (chứng minh đồng thời lỗ hổng `SEC-05` và `SEC-01`).
   - Tương tự, với XSS trên API JSON (`TC-PROD-26`), AI mặc định API chỉ trả JSON nên chỉ thử `<script>alert(1)</script>` (không chứa dấu nháy đơn nên không kích hoạt lỗi). AI không nhận ra khi kết hợp dấu nháy đơn + chuỗi HTML (`' "<img src=x onerror=alert(1)>"`), Express chuyển sang nhánh trả `res.status(500).send(\`<h1>Database Error</h1><p>${err.message}</p>\`)` với `Content-Type: text/html`, gây **Reflected HTML/XSS thực sự**!
2. **Đặc thù CSDL SQLite & Framework Express (*Technology-Specific Blind Spots*) — `TC-PROD-40`, `TC-PROD-41`, `TC-PROD-42`, `TC-PROD-45`:**
   - AI chỉ đọc `api_specification.md` (không nắm hành vi nội tại của SQLite `LIKE`) nên bỏ sót việc SQLite chỉ hỗ trợ case-insensitive với ký tự **ASCII** (`A-Z`), khiến tìm kiếm chữ hoa tiếng Việt có dấu (`BÀN PHÍM`) thất bại hoàn toàn dù tìm chữ thường (`bàn phím`) lại chạy đúng.
   - AI cũng bỏ sót việc toán tử `LIKE` diễn giải `%` và `_` như ký tự đại diện (wildcard) khi thiếu mệnh đề `ESCAPE`, và bỏ sót cơ chế phân giải query của Express 5 khi nhận tham số trùng lặp (`?search=a&search=b` trở thành `Array` và bị template string ép thành `"a,b"`).
3. **Chất lượng đặc tả & phạm vi prompt (*Spec Ambiguity*) — `TC-PROD-44`:**
   - Đặc tả `api_specification.md` chỉ ghi một dòng ngắn `?search=keyword`, không quy định quy tắc chuẩn hóa khoảng trắng đầu/cuối; vì thế AI không tự đặt mình vào hành vi thực tế của người dùng copy-paste từ khóa dính khoảng trắng (`" iPhone "`).
