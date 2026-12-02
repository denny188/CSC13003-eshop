# HW06 – Xác định Phạm vi Kiểm thử API (API Scope Selection)

- **Bài tập:** HW06 – API Testing (`HW06-AI`)
- **Môn học:** CSC13003 / CS423 – Kiểm thử Phần mềm (*Software Testing — AI-augmented · 2026*)
- **Sinh viên thực hiện:** Nguyễn Lê Hữu Điền (`23120233`)
- **Email:** `23120233@student.hcmus.edu.vn`
- **GitHub Repository:** [`https://github.com/denny188/CSC13003-eshop`](https://github.com/denny188/CSC13003-eshop) (nhánh `hw06-23120233`)
- **Hệ thống thử nghiệm (SUT):** EShop Backend API (`http://localhost:3000`, Node.js + Express 5 + SQLite 3)
- **Header định danh bắt buộc (§6.4 & §11):** `X-Student-Id: 23120233`

---

## 1. Ba API Được Chọn (Mỗi Pool 1 API — Không Trùng Lặp Trong Nhóm)

| STT | Pool | Tính năng (FR) | Endpoint chính | Endpoint đối chiếu | Trọng tâm kiểm thử & Rủi ro chính |
| :-: | :---: | :---: | :--- | :--- | :--- |
| **API 1** | **Pool A** | **FR-05** *(Product Listing & Search)* | `GET /api/products` (kèm `?search=`) | `POST/PUT/DELETE /api/products` | Phân vùng tham số `search`, đồng nhất trạng thái CRUD, **SQL Injection (`SEC-05`)** + `UNION SELECT` rò rỉ bảng `users` (`SEC-01`), Reflected HTML/XSS trong lỗi 500 (`SEC-04`), wildcard `LIKE` (`%`, `_`), phân biệt hoa/thường tiếng Việt Unicode, JSON Schema. |
| **API 2** | **Pool B** | **FR-07** *(Shopping Cart)* | `POST /api/cart` | `GET /api/cart`, `POST /api/checkout` | Phân vùng 4 tham số (`id`, `name`, `price`, `quantity`), chuyển đổi trạng thái **cộng dồn sản phẩm trùng (`FR-07`)** & **xóa giỏ sau checkout (`FR-08`)**, cách ly giỏ giữa các user, **Price Tampering**, Mass Assignment, Stored XSS (`SEC-04`), xác thực JWT (`SEC-02`), JSON Schema. |
| **API 3** | **Pool C** | **FR-16** *(Import Products from CSV/JSON)* | `POST /api/admin/import-products` | `GET /api/products`, `DELETE /api/products/:id` | Phân vùng mảng `products[]` & 5 trường mỗi phần tử, **tính nguyên tử All-or-Nothing Rollback (`FR-16`)**, **Role Escalation (`SEC-03` / `FR-12`)**, kiểm tra ràng buộc `price > 0` / `name <= 255` / `category_id` hợp lệ (`FR-15`), xử lý crash `[null]`, Stored XSS (`SEC-04`), SQLi (`SEC-05`), JSON Schema. |

---

## 2. Xác minh Không Trùng Lặp với Thành Viên Nhóm (§5)

| Thành viên | Pool A | Pool B | Pool C | Trùng lặp với `23120233` |
| :--- | :--- | :--- | :--- | :---: |
| **Trần Trung Hiếu** | `POST /api/login` (FR-02) | `POST /api/checkout` (FR-08) | `PUT /api/admin/orders/:id/status` (FR-18) | **0%** |
| **Trọng Hòa** | `PUT /api/users/me` (FR-04) | `PUT /api/orders/:id/cancel` (FR-10) | `POST /api/products` (FR-15) | **0%** |
| **Xuân Thu** | `POST /api/register` (FR-01) | `POST /api/apply-coupon` (FR-09) | `POST /api/admin/coupons` (FR-17) | **0%** |
| **Nguyễn Lê Hữu Điền (`23120233`)** | **`GET /api/products` (FR-05)** | **`POST /api/cart` (FR-07)** | **`POST /api/admin/import-products` (FR-16)** | **Độc lập hoàn toàn** |

---

## 3. Bản đồ Ánh xạ Yêu cầu Bảo mật (`SEC-01` – `SEC-07`)

| Mã SEC | Mô tả yêu cầu | Phạm vi kiểm thử trong 3 API đã chọn |
| :---: | :--- | :--- |
| `SEC-01` | Mật khẩu không lưu plaintext | Chứng minh gián tiếp qua lỗ hổng `UNION SELECT` tại API 1 (`GET /api/products`) làm lộ mật khẩu plaintext `Admin123!`, `Test1234!` từ bảng `users`. |
| `SEC-02` | API bảo mật bắt buộc JWT hợp lệ | Kiểm thử thiếu header `Authorization`, sai định dạng, JWT rác/giả chữ ký tại API 2 (`POST /api/cart`) & API 3 (`POST /api/admin/import-products`); kiểm thử public read & token rác không gây crash tại API 1. |
| `SEC-03` | API Admin bắt buộc kiểm tra `role = 'admin'` | Trọng tâm tại API 3 (`POST /api/admin/import-products`): gửi JWT hợp lệ của `test@eshop.com` (`role: "user"`) để phát hiện lỗi leo thang đặc quyền (Role Escalation). |
| `SEC-04` | Escape dữ liệu đầu vào, chống XSS | Reflected HTML/XSS trong phản hồi lỗi 500 dạng `text/html` tại API 1; Stored XSS qua trường `name` tại API 2; Stored XSS qua `name`, `description`, `imageUrl` (`javascript:`) tại API 3. |
| `SEC-05` | Parameterized Query, chống SQL Injection | Trọng tâm tại API 1 (`' OR 1=1--`, Error-based `'`, Boolean-based, `UNION SELECT`, Stacked query); kiểm chứng parameterized query tại API 2 & API 3. |
| `SEC-06` | Không cho client tự thay đổi `role` / thuộc tính nhạy cảm | Kiểm thử Mass Assignment & Prototype Pollution (`role: "admin"`, `discount: 100`, `__proto__`) trong body của API 2 (`POST /api/cart`) & API 3. |
| `SEC-07` | OTP entropy & vô hiệu hóa | Đánh giá trong phạm vi OpenAPI Audit (API `/api/forgot-password` & `/api/reset-password` thuộc phần bonus OpenAPI và demo Agent Skill). |
