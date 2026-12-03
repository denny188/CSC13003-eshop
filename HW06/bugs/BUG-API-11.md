# BUG-API-11 — POST /api/admin/import-products không validate price (> 0, kiểu số) và name (khoảng trắng, vượt 255 ký tự)

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-11` |
| **API / Endpoint** | API 3 — POST /api/admin/import-products |
| **Yêu cầu liên quan** | FR-15, FR-16 |
| **Mức độ nghiêm trọng (Severity)** | **High** |
| **Độ ưu tiên (Priority)** | **P1** |
| **Nguồn phát hiện** | AI (negative/string/null price, >255 name) + Human Audit/Extended (price=0, whitespace name, exact 256 BVA) |
| **Test Case minh chứng chính** | `TC-IMP-13` |
| **Tất cả Test Case FAIL liên quan (6)** | `TC-IMP-13`, `TC-IMP-14`, `TC-IMP-15`, `TC-IMP-16`, `TC-IMP-17`, `TC-IMP-45` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:214` chỉ kiểm tra `if (!row.name)` — hoàn toàn bỏ qua `row.name.trim().length === 0`, `row.name.length > 255`, và bỏ qua hoàn toàn kiểm tra `row.price` (nên `0`, `-5000`, `"abc"`, `null` đều được chèn thẳng vào SQLite).

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-IMP-13` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -i -X POST -H "Authorization: Bearer <ADMIN_JWT>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"products":[{"name":"'$(python -c 'print("X"*256)')'","price":10000,"category_id":1}]}' http://localhost:3000/api/admin/import-products
   ```

## 3. Kết quả mong đợi (Expected Result)

Theo **FR-15 & FR-16**: `name` bắt buộc là chuỗi không rỗng sau `.trim()`, dài tối đa `255` ký tự; `price` bắt buộc là số thực/nguyên dương (`typeof price === 'number' && Number.isFinite(price) && price > 0`). Mọi vi phạm phải bị từ chối `400 Bad Request`.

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

Thêm kiểm tra chặt `typeof row.name === 'string' && row.name.trim().length >= 1 && row.name.trim().length <= 255` và `typeof row.price === 'number' && Number.isFinite(row.price) && row.price > 0`.

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-11](../evidence/bugs/BUG-API-11.png)
