# BUG-API-02 — GET /api/products trả lỗi HTTP 500 dạng text/html lộ SQLITE_ERROR và phản chiếu HTML/XSS thô (Reflected XSS)

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-02` |
| **API / Endpoint** | API 1 — GET /api/products |
| **Yêu cầu liên quan** | FR-05, SEC-04, SEC-05 |
| **Mức độ nghiêm trọng (Severity)** | **High** |
| **Độ ưu tiên (Priority)** | **P1** |
| **Nguồn phát hiện** | AI (single quote 500) + Human-Extended (Reflected <img onerror> HTML/XSS) |
| **Test Case minh chứng chính** | `TC-PROD-43` |
| **Tất cả Test Case FAIL liên quan (4)** | `TC-PROD-23`, `TC-PROD-30`, `TC-PROD-38`, `TC-PROD-43` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:146-149` trả lỗi SQL bằng ``res.status(500).send(`<h1>Database Error</h1><p>${err.message}</p>`)`` với `Content-Type: text/html` không escape HTML. Khi input chứa dấu nháy đơn kèm thẻ HTML (`' "<img src=x onerror=alert(1)>"`), SQLite phản chiếu nguyên thẻ HTML vào `err.message`.

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-PROD-43` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -i -H "X-Student-Id: 23120233" "http://localhost:3000/api/products?search=%27%20%22%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E%22"
   ```

## 3. Kết quả mong đợi (Expected Result)

Truy vấn tham số hóa không sinh lỗi cú pháp với ký tự `'` (`O'Reilly`, `'`, HTML); nếu xảy ra lỗi máy chủ thật, API bắt buộc trả JSON `Content-Type: application/json` với thông điệp lỗi chung `{"error": "Internal server error"}`, không trả `text/html` và không lộ `SQLITE_ERROR` (`SEC-04`, OWASP API8:2023).

## 4. Kết quả thực tế quan sát được (Actual Result — Từ Newman Run thật)

- **Primary Request:** `GET http://localhost:3000/api/products?search='%20%22%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E%22`
- **HTTP Status:** `500 Internal Server Error`
- **Content-Type:** `text/html; charset=utf-8`
- **Response Body (trích thực tế):**
  ```
  <h1>Database Error</h1><p>SQLITE_ERROR: near ""<img src=x onerror=alert(1)>"": syntax error</p>
  ```
- **Newman Assertion thất bại:**
  - `Status code is 200 OK`: expected response to have status code 200 but got 500
  - `Content-Type is application/json`: expected 'text/html; charset=utf-8' to include 'application/json'
  - `Response is safe empty JSON array [] with no SQL/HTML leakage`: expected '<h1>Database Error</h1><p>SQLITE_ERRO…' to not include 'SQLITE_ERROR'

## 5. Đề xuất khắc phục (Recommended Fix)

Sử dụng Parameterized Query và thay nhánh lỗi thành `res.status(500).json({ error: 'Internal server error' })`.

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-02](../evidence/bugs/BUG-API-02.png)
