# BUG-API-12 — Unhandled TypeError gây crash HTTP 500 & lộ Stack Trace đường dẫn máy chủ khi gửi {products:[null]}, text/plain hoặc malformed JSON

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-12` |
| **API / Endpoint** | API 3 — POST /api/admin/import-products |
| **Yêu cầu liên quan** | FR-16, OWASP API8:2023 |
| **Mức độ nghiêm trọng (Severity)** | **High** |
| **Độ ưu tiên (Priority)** | **P1** |
| **Nguồn phát hiện** | Human-Extended (`TC-IMP-42` [null] crash) + AI/Human Audit (`TC-IMP-32`, `TC-IMP-33`) |
| **Test Case minh chứng chính** | `TC-IMP-42` |
| **Tất cả Test Case FAIL liên quan (3)** | `TC-IMP-32`, `TC-IMP-33`, `TC-IMP-42` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:200` destructure `req.body` không kiểm tra null/undefined (`Content-Type: text/plain` gây `TypeError: Cannot destructure property 'products'`) và dòng `214` đọc `row.name` không kiểm tra `row && typeof row === 'object'` (`[null]` gây `TypeError: Cannot read properties of null` trả HTTP 500 HTML chứa đường dẫn ổ đĩa tuyệt đối + rò rỉ `stmt` chưa finalize).

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-IMP-42` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -i -X POST -H "Authorization: Bearer <ADMIN_JWT>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"products":[null]}' http://localhost:3000/api/admin/import-products
   ```

## 3. Kết quả mong đợi (Expected Result)

Mọi phần tử không phải object (`null`, primitive), sai `Content-Type` hoặc JSON lỗi cú pháp phải được xử lý sạch sẽ bằng HTTP `400` / `415` dạng `application/json` `{error: string}`, không crash `500` và không lộ stack trace.

## 4. Kết quả thực tế quan sát được (Actual Result — Từ Newman Run thật)

- **Primary Request:** `POST http://localhost:3000/api/admin/import-products`
- **HTTP Status:** `500 Internal Server Error`
- **Content-Type:** `text/html; charset=utf-8`
- **Response Body (trích thực tế):**
  ```
  <!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Error</title>
</head>
<body>
<pre>TypeError: Cannot read properties of null (reading &#39;name&#39;)<br> &nbsp; &nbsp;at C:\Users\MSI GF63\.gemini\antigravity\worktrees\CSC13003-eshop\hw06_23120233\backend\server.js:214:14<br> &nbsp; &nbsp;at Array.forEach (&lt;anonymous&gt;)<br> &nbsp; &nbsp;at C:\Users\MSI GF63\.gemini\antigravity\worktrees\CSC13003-eshop\hw06_23120233\backend\server.js:213:8<br> &nbsp; &nbsp;at Layer.handleRequest (C:\Users\MSI GF63\.gemini\antigravity\worktrees\CSC13003-eshop\hw06_23120233\backend\node_modules\router\lib\layer.js:152:17)<br> &nbsp; &nbsp;at next (C:\Users\MSI GF63\.gemini\antigravity\w
  ```
- **Newman Assertion thất bại:**
  - `Status code is 400 Bad Request JSON`: expected [ 400 ] to include 500
  - `Error response is JSON with {error: string} and no HTML stack trace`: expected 'text/html; charset=utf-8' to include 'application/json'

## 5. Đề xuất khắc phục (Recommended Fix)

Kiểm tra `req.is('application/json')`, kiểm tra từng phần tử `if (!row || typeof row !== 'object' || Array.isArray(row))` trước khi `db.prepare`, và gắn Express JSON error handler.

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-12](../evidence/bugs/BUG-API-12.png)
