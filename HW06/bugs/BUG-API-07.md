# BUG-API-07 — POST /api/cart đẩy trực tiếp req.body vào RAM gây Mass Assignment, Stored XSS, chấp nhận {} và text/plain, lỗi JSON trả HTML stack trace

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-07` |
| **API / Endpoint** | API 2 — POST /api/cart |
| **Yêu cầu liên quan** | FR-07, SEC-04, SEC-06, OWASP API3/API8 |
| **Mức độ nghiêm trọng (Severity)** | **High** |
| **Độ ưu tiên (Priority)** | **P1** |
| **Nguồn phát hiện** | Human-Extended (Mass Assignment, empty {}) + AI (XSS, malformed JSON/Content-Type) |
| **Test Case minh chứng chính** | `TC-CART-43` |
| **Tất cả Test Case FAIL liên quan (7)** | `TC-CART-16`, `TC-CART-17`, `TC-CART-30`, `TC-CART-32`, `TC-CART-33`, `TC-CART-43`, `TC-CART-45` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:293` thực hiện `userCarts[userId].push(req.body)` mà không whitelist thuộc tính, không kiểm tra `Content-Type: application/json`, không kiểm tra XSS/độ dài `name`, và không có JSON error-handling middleware cho `body-parser` (gây lộ HTML `<pre>SyntaxError...` stack trace).

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-CART-43` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -i -X POST -H "Authorization: Bearer <TOKEN>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1,"discount":100,"role":"admin"}' http://localhost:3000/api/cart
   ```

## 3. Kết quả mong đợi (Expected Result)

Từ chối `400 Bad Request` (hoặc `415` với `text/plain`) dạng JSON `{error: string}` đối với trường lạ (`discount`, `role`), payload rỗng `{}`, `name` rỗng/quá 255 ký tự/chứa `<script>`, và JSON sai cú pháp không được trả HTML stack trace.

## 4. Kết quả thực tế quan sát được (Actual Result — Từ Newman Run thật)

- **Primary Request:** `POST http://localhost:3000/api/cart`
- **HTTP Status:** `200 OK`
- **Content-Type:** `application/json; charset=utf-8`
- **Response Body (trích thực tế):**
  ```
  {"message":"Added to cart"}
  ```
- **Newman Assertion thất bại:**
  - `Status code is 400 Bad Request`: expected [ 400 ] to include 200
  - `Error response is JSON with {error: string} and no HTML stack trace`: expected { message: 'Added to cart' } to have property 'error'

## 5. Đề xuất khắc phục (Recommended Fix)

Whitelist chặt 4 trường `{id, name, price, quantity}`, kiểm tra `req.is('application/json')`, chặn HTML/script tags, và thêm Express error middleware trả JSON cho `SyntaxError`.

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-07](../evidence/bugs/BUG-API-07.png)
