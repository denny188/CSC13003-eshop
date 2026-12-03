# BUG-API-06 — POST /api/cart thiếu kiểm tra hợp lệ cho id và quantity (chấp nhận id không tồn tại, âm, chuỗi SQLi, quantity <= 0 và số thập phân 1.5)

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-06` |
| **API / Endpoint** | API 2 — POST /api/cart |
| **Yêu cầu liên quan** | FR-06, FR-07, SEC-05 |
| **Mức độ nghiêm trọng (Severity)** | **High** |
| **Độ ưu tiên (Priority)** | **P1** |
| **Nguồn phát hiện** | AI (basic invalid id/qty) + Human-Extended (float 1.5, SQLi id '1 OR 1=1') |
| **Test Case minh chứng chính** | `TC-CART-42` |
| **Tất cả Test Case FAIL liên quan (11)** | `TC-CART-04`, `TC-CART-05`, `TC-CART-06`, `TC-CART-07`, `TC-CART-08`, `TC-CART-09`, `TC-CART-10`, `TC-CART-11`, `TC-CART-12`, `TC-CART-31`, `TC-CART-42` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:290-295` hoàn toàn không có bất kỳ bước validation nào trên `req.body.id` và `req.body.quantity`.

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-CART-42` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -i -X POST -H "Authorization: Bearer <TOKEN>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1.5}' http://localhost:3000/api/cart
   ```

## 3. Kết quả mong đợi (Expected Result)

Theo **FR-06** (*"Số lượng chỉ nhận số nguyên dương, tối thiểu là 1"*), phải kiểm tra `Number.isInteger(id) && id >= 1` tồn tại trong bảng `products` (404 nếu không thấy) và `Number.isInteger(quantity) && quantity >= 1` (400 nếu sai).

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

Validate chặt `Number.isInteger(id) && id >= 1`, kiểm tra tồn tại trong bảng `products`, và validate `Number.isInteger(quantity) && quantity >= 1` trước khi ghi giỏ hàng.

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-06](../evidence/bugs/BUG-API-06.png)
