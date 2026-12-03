# BUG-API-10 — POST /api/admin/import-products thiếu giao dịch nguyên tử (Atomic Rollback) — batch hỗn hợp vẫn ghi một phần vào CSDL (vi phạm FR-16)

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-10` |
| **API / Endpoint** | API 3 — POST /api/admin/import-products |
| **Yêu cầu liên quan** | FR-16 (All-or-Nothing Atomicity) |
| **Mức độ nghiêm trọng (Severity)** | **High** |
| **Độ ưu tiên (Priority)** | **P1** |
| **Nguồn phát hiện** | Human-Extended (100% AI missed mixed-batch rollback + DB post-condition check) |
| **Test Case minh chứng chính** | `TC-IMP-40` |
| **Tất cả Test Case FAIL liên quan (2)** | `TC-IMP-40`, `TC-IMP-41` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:209-240` duyệt `rows.forEach` và gọi `stmt.run(...)` ngay lập tức mà không kiểm tra toàn bộ mảng trước và không bọc trong SQLite `BEGIN TRANSACTION` / `ROLLBACK` / `COMMIT`.

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-IMP-40` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -i -X POST -H "Authorization: Bearer <ADMIN_JWT>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"products":[{"name":"HW06_RollbackMarker_A","price":50000,"category_id":1},{"price":60000,"category_id":1}]}' http://localhost:3000/api/admin/import-products
   ```

## 3. Kết quả mong đợi (Expected Result)

Theo **FR-16** (*"Nếu có lỗi ở bất kỳ dòng nào, toàn bộ import phải được rollback — giao dịch nguyên tử all-or-nothing"*), API phải trả `400 Bad Request` và `HW06_RollbackMarker_A` tuyệt đối không tồn tại trong `GET /api/products`.

## 4. Kết quả thực tế quan sát được (Actual Result — Từ Newman Run thật)

- **Primary Request:** `POST http://localhost:3000/api/admin/import-products`
- **Post-Condition Verification Request:** `GET http://localhost:3000/api/products?search=HW06_RollbackMarker_A`
- **HTTP Status:** `200 OK`
- **Content-Type:** `application/json; charset=utf-8`
- **Response Body (trích thực tế):**
  ```
  [{"id":46,"name":"HW06_RollbackMarker_A","price":50000,"description":"","imageUrl":"","category_id":1}]
  ```
- **Newman Assertion thất bại:**
  - `Status code is 400 Bad Request (Rollback)`: expected [ 400 ] to include 200
  - `Error response is JSON with {error: string} and no HTML stack trace`: expected { …(3) } to have property 'error'
  - `FR-16 Atomic Rollback: HW06_RollbackMarker_A was NOT committed to DB`: expected [ { id: 46, …(5) } ] to have a length of +0 but got 1

## 5. Đề xuất khắc phục (Recommended Fix)

Validate toàn bộ `rows` trước khi mở giao dịch; nếu có bất kỳ lỗi nào trả `400` kèm mảng `errors` ngay lập tức; khi ghi DB dùng `BEGIN TRANSACTION ... COMMIT` và `ROLLBACK` nếu có lỗi SQL.

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-10](../evidence/bugs/BUG-API-10.png)
