# BUG-API-08 — Giỏ hàng không được xóa sau khi POST /api/checkout thành công (vi phạm FR-08 State Transition)

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-08` |
| **API / Endpoint** | API 2 — POST /api/cart (đối chiếu POST /api/checkout) |
| **Yêu cầu liên quan** | FR-08, FR-07 (State Transition) |
| **Mức độ nghiêm trọng (Severity)** | **Medium** |
| **Độ ưu tiên (Priority)** | **P2** |
| **Nguồn phát hiện** | Human-Extended (100% AI missed post-checkout GET /api/cart verification) |
| **Test Case minh chứng chính** | `TC-CART-40` |
| **Tất cả Test Case FAIL liên quan (1)** | `TC-CART-40` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:297-309` sau khi chèn đơn hàng vào bảng `orders` thành công chỉ gọi `res.json(...)` mà quên xóa `userCarts[userId] = []`. Ngoài ra giỏ lưu thuần trong RAM sẽ mất khi server khởi động lại.

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-CART-40` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -i -H "Authorization: Bearer <TOKEN_AFTER_CHECKOUT>" -H "X-Student-Id: 23120233" http://localhost:3000/api/cart
   ```

## 3. Kết quả mong đợi (Expected Result)

Theo **FR-08** (*"Sau thanh toán thành công, giỏ hàng được xóa"*), gọi `GET /api/cart` sau `POST /api/checkout` phải trả về `200 OK` với mảng rỗng `[]`.

## 4. Kết quả thực tế quan sát được (Actual Result — Từ Newman Run thật)

- **Primary Request:** `GET http://localhost:3000/api/cart`
- **HTTP Status:** `200 OK`
- **Content-Type:** `application/json; charset=utf-8`
- **Response Body (trích thực tế):**
  ```
  [{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1},{"id":2,"name":"Samsung Galaxy S24 Ultra","price":28000000,"quantity":2}]
  ```
- **Newman Assertion thất bại:**
  - `FR-08: Cart is empty [] after checkout`: expected [ { id: 1, …(3) }, { id: 2, …(3) } ] to have a length of +0 but got 2

## 5. Đề xuất khắc phục (Recommended Fix)

Đặt `userCarts[userId] = [];` ngay trong callback thành công của `INSERT INTO orders` (và về dài hạn lưu giỏ hàng vào bảng SQLite thay vì biến RAM).

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-08](../evidence/bugs/BUG-API-08.png)
