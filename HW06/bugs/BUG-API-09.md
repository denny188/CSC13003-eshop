# BUG-API-09 — Lỗ hổng Leo thang Đặc quyền (Role Escalation — SEC-03): User thường gọi được POST /api/admin/import-products

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-09` |
| **API / Endpoint** | API 3 — POST /api/admin/import-products |
| **Yêu cầu liên quan** | FR-12, FR-16, SEC-03, OWASP API5:2023 |
| **Mức độ nghiêm trọng (Severity)** | **Critical** |
| **Độ ưu tiên (Priority)** | **P0** |
| **Nguồn phát hiện** | Human-Extended (100% AI missed — AI only tested missing/invalid JWT, never non-admin valid JWT) |
| **Test Case minh chứng chính** | `TC-IMP-39` |
| **Tất cả Test Case FAIL liên quan (1)** | `TC-IMP-39` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:199` chỉ gắn middleware `authenticateToken` (xác thực chữ ký JWT) mà KHÔNG có middleware kiểm tra phân quyền `req.user.role === 'admin'`.

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-IMP-39` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -i -X POST -H "Authorization: Bearer <NORMAL_USER_JWT>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"products":[{"name":"HW06_UserEscalation_Attempt","price":10000,"category_id":1}]}' http://localhost:3000/api/admin/import-products
   ```

## 3. Kết quả mong đợi (Expected Result)

Theo **FR-12** và **SEC-03** (*"API Admin phải kiểm tra `role = 'admin'` trong Token, không chỉ kiểm tra sự tồn tại của Token"*), hệ thống bắt buộc từ chối bằng `403 Forbidden` `{error: string}` và không chèn bất kỳ sản phẩm nào.

## 4. Kết quả thực tế quan sát được (Actual Result — Từ Newman Run thật)

- **Primary Request:** `POST http://localhost:3000/api/admin/import-products`
- **HTTP Status:** `200 OK`
- **Content-Type:** `application/json; charset=utf-8`
- **Response Body (trích thực tế):**
  ```
  {"message":"Import hoàn tất: 1/1 sản phẩm được thêm","inserted":1,"errors":[]}
  ```
- **Newman Assertion thất bại:**
  - `Status code is 403 Forbidden (Admin Only)`: expected [ 403 ] to include 200
  - `Error response is JSON with {error: string} and no HTML stack trace`: expected { …(3) } to have property 'error'

## 5. Đề xuất khắc phục (Recommended Fix)

Tạo middleware `requireAdmin = (req, res, next) => req.user?.role === 'admin' ? next() : res.status(403).json({ error: 'Forbidden: Admin access required' });` và gắn vào toàn bộ `/api/admin/*`.

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-09](../evidence/bugs/BUG-API-09.png)
