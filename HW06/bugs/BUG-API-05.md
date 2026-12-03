# BUG-API-05 — Price Tampering trên POST /api/cart — backend tin tưởng giá từ client (chấp nhận price = 1₫, 0₫, -100,000₫, 'free')

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-05` |
| **API / Endpoint** | API 2 — POST /api/cart |
| **Yêu cầu liên quan** | FR-07, FR-08, FR-15, OWASP API6 |
| **Mức độ nghiêm trọng (Severity)** | **Critical** |
| **Độ ưu tiên (Priority)** | **P0** |
| **Nguồn phát hiện** | AI (negative/string price: TC-CART-14/15) + Human-Extended (`TC-CART-41` price=1) & Human Audit (`TC-CART-13` price=0) |
| **Test Case minh chứng chính** | `TC-CART-41` |
| **Tất cả Test Case FAIL liên quan (4)** | `TC-CART-13`, `TC-CART-14`, `TC-CART-15`, `TC-CART-41` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:290-295` không truy vấn bảng `products` để đối chiếu giá thật và không kiểm tra `typeof price === 'number' && price > 0`, cho phép kẻ tấn công tự đặt `price: 1` hoặc `price: -100000` cho iPhone 15 Pro Max (giá gốc `30,000,000₫`).

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-CART-41` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -i -X POST -H "Authorization: Bearer <TOKEN>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"id":1,"name":"iPhone 15 Pro Max","price":1,"quantity":1}' http://localhost:3000/api/cart
   ```

## 3. Kết quả mong đợi (Expected Result)

Backend phải kiểm tra `price` là số dương khớp với giá sản phẩm trong bảng `products` (hoặc từ chối `400 Bad Request` nếu client gửi sai giá / `price <= 0` / không phải số).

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

Truy vấn `SELECT id, name, price FROM products WHERE id = ?`, từ chối `400` khi `price` client gửi không hợp lệ hoặc lệch với `dbProduct.price`, và chỉ lưu giá chính thức từ DB.

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-05](../evidence/bugs/BUG-API-05.png)
