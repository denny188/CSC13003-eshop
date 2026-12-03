# BUG-API-04 — POST /api/cart không cộng dồn số lượng khi thêm trùng sản phẩm mà tạo dòng trùng lặp (vi phạm FR-07)

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-04` |
| **API / Endpoint** | API 2 — POST /api/cart |
| **Yêu cầu liên quan** | FR-07 (State Transition) |
| **Mức độ nghiêm trọng (Severity)** | **High** |
| **Độ ưu tiên (Priority)** | **P1** |
| **Nguồn phát hiện** | Human-Extended (AI missed duplicate-item merge state transition) |
| **Test Case minh chứng chính** | `TC-CART-39` |
| **Tất cả Test Case FAIL liên quan (1)** | `TC-CART-39` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:293` chỉ gọi `userCarts[userId].push(req.body)` mà không tìm kiểm tra xem `product.id` đã tồn tại trong `userCarts[userId]` hay chưa.

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-CART-39` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -X POST -H "Authorization: Bearer <TOKEN>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1}' http://localhost:3000/api/cart && curl -X POST ... -d '{"id":1,...,"quantity":2}' http://localhost:3000/api/cart && curl -H "Authorization: Bearer <TOKEN>" http://localhost:3000/api/cart
   ```

## 3. Kết quả mong đợi (Expected Result)

Theo **FR-07** (*"Thêm cùng một sản phẩm vào giỏ sẽ tăng số lượng, không tạo dòng mới"*), `GET /api/cart` phải trả về đúng **1 phần tử** với `id: 1, quantity: 3`.

## 4. Kết quả thực tế quan sát được (Actual Result — Từ Newman Run thật)

- **Primary Request:** `POST http://localhost:3000/api/cart`
- **Post-Condition Verification Request:** `GET http://localhost:3000/api/cart`
- **HTTP Status:** `200 OK`
- **Content-Type:** `application/json; charset=utf-8`
- **Response Body (trích thực tế):**
  ```
  [{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1},{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":2}]
  ```
- **Newman Assertion thất bại:**
  - `FR-07: Duplicate item merged into single entry with quantity === 3`: expected [ { id: 1, …(3) }, { id: 1, …(3) } ] to have a length of 1 but got 2

## 5. Đề xuất khắc phục (Recommended Fix)

Tìm `const existing = userCarts[userId].find(i => i.id === product.id);` — nếu đã có thì `existing.quantity += quantity;`, chỉ `.push(...)` khi chưa tồn tại.

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-04](../evidence/bugs/BUG-API-04.png)
