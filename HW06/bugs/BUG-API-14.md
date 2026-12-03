# BUG-API-14 — Stored XSS trên POST /api/admin/import-products — lưu nguyên thẻ <script>, <img onerror> và URL javascript:alert(1) vào CSDL

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-14` |
| **API / Endpoint** | API 3 — POST /api/admin/import-products |
| **Yêu cầu liên quan** | FR-16, SEC-04 |
| **Mức độ nghiêm trọng (Severity)** | **Medium** |
| **Độ ưu tiên (Priority)** | **P2** |
| **Nguồn phát hiện** | AI (Security Prompt — SEC-04) + Human Audit (chặn javascript: URI scheme) |
| **Test Case minh chứng chính** | `TC-IMP-28` |
| **Tất cả Test Case FAIL liên quan (3)** | `TC-IMP-28`, `TC-IMP-29`, `TC-IMP-30` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:218-224` lưu trực tiếp `row.name`, `row.description`, `row.imageUrl` vào bảng `products` mà không sanitize HTML tags hay kiểm tra giao thức URL (`http://`/`https://`).

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-IMP-28` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -i -X POST -H "Authorization: Bearer <ADMIN_JWT>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"products":[{"name":"<script>alert('xss')</script>","price":10000,"category_id":1}]}' http://localhost:3000/api/admin/import-products
   ```

## 3. Kết quả mong đợi (Expected Result)

Từ chối `400 Bad Request` `{error: string}` (hoặc sanitize nghiêm ngặt) khi `name`/`description` chứa payload HTML/XSS (`<script>`, `onerror=`) hoặc `imageUrl` dùng scheme nguy hiểm (`javascript:`, `data:`) theo **SEC-04**.

## 4. Kết quả thực tế quan sát được (Actual Result — Từ Newman Run thật)

- **Primary Request:** `POST http://localhost:3000/api/admin/import-products`
- **HTTP Status:** `200 OK`
- **Content-Type:** `application/json; charset=utf-8`
- **Response Body (trích thực tế):**
  ```
  {"message":"Import hoàn tất: 1/1 sản phẩm được thêm","inserted":1,"errors":[]}
  ```
- **Newman Assertion thất bại:**
  - `Status code is 400 Bad Request`: expected [ 400 ] to include 200
  - `Error response is JSON with {error: string} and no HTML stack trace`: expected { …(3) } to have property 'error'

## 5. Đề xuất khắc phục (Recommended Fix)

Kiểm tra regex chặn thẻ HTML/script trong `name` & `description`, và chỉ chấp nhận `imageUrl` rỗng hoặc bắt đầu bằng `http://`/`https://`.

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-14](../evidence/bugs/BUG-API-14.png)
