# BUG-API-13 — POST /api/admin/import-products âm thầm ép category_id=0 thành 1, chấp nhận category_id=9999 không tồn tại và trả 200 OK khi inserted=0

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-13` |
| **API / Endpoint** | API 3 — POST /api/admin/import-products |
| **Yêu cầu liên quan** | FR-15, FR-16, RFC 9110 §15.5.1 |
| **Mức độ nghiêm trọng (Severity)** | **Medium** |
| **Độ ưu tiên (Priority)** | **P2** |
| **Nguồn phát hiện** | Human-Extended (`TC-IMP-43`, `TC-IMP-44`) + Human Audit Fix (`TC-IMP-08`, `TC-IMP-09`) |
| **Test Case minh chứng chính** | `TC-IMP-44` |
| **Tất cả Test Case FAIL liên quan (4)** | `TC-IMP-08`, `TC-IMP-09`, `TC-IMP-43`, `TC-IMP-44` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:223` viết `row.category_id || 1` khiến `category_id: 0` (falsy trong JS) bị âm thầm đổi thành `1`; backend không đối chiếu `category_id` với bảng `categories` (nên `9999` vẫn lọt); và dòng `235` luôn trả HTTP `200 OK` kể cả khi `inserted === 0` và mọi dòng đều lỗi.

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-IMP-44` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -i -X POST -H "Authorization: Bearer <ADMIN_JWT>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"products":[{"name":"HW06_CatZero","price":10000,"category_id":0},{"name":"HW06_Cat9999","price":10000,"category_id":9999}]}' http://localhost:3000/api/admin/import-products
   ```

## 3. Kết quả mong đợi (Expected Result)

Từ chối `400 Bad Request` `{error}` nếu `category_id` không phải số nguyên dương tồn tại trong bảng `categories` (FR-15), và không bao giờ trả `200 OK` cho batch có lỗi / `inserted === 0`.

## 4. Kết quả thực tế quan sát được (Actual Result — Từ Newman Run thật)

- **Primary Request:** `POST http://localhost:3000/api/admin/import-products`
- **HTTP Status:** `200 OK`
- **Content-Type:** `application/json; charset=utf-8`
- **Response Body (trích thực tế):**
  ```
  {"message":"Import hoàn tất: 2/2 sản phẩm được thêm","inserted":2,"errors":[]}
  ```
- **Newman Assertion thất bại:**
  - `Status code is 400 Bad Request`: expected [ 400 ] to include 200
  - `Error response is JSON with {error: string} and no HTML stack trace`: expected { …(3) } to have property 'error'

## 5. Đề xuất khắc phục (Recommended Fix)

Truy vấn tập `SELECT id FROM categories` trước khi import để kiểm tra khóa ngoại chặt cho `category_id`, và trả `400 Bad Request` cho mọi batch có lỗi validation.

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-13](../evidence/bugs/BUG-API-13.png)
