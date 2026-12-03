# BUG-API-03 — Tìm kiếm GET /api/products bị lỗi LIKE wildcard (%, _), phân biệt hoa/thường tiếng Việt Unicode, không trim khoảng trắng và lỗi HPP

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | `BUG-API-03` |
| **API / Endpoint** | API 1 — GET /api/products |
| **Yêu cầu liên quan** | FR-05, SEC-05, RFC 9110 |
| **Mức độ nghiêm trọng (Severity)** | **Medium** |
| **Độ ưu tiên (Priority)** | **P2** |
| **Nguồn phát hiện** | Human-Extended (100% AI missed) |
| **Test Case minh chứng chính** | `TC-PROD-42` |
| **Tất cả Test Case FAIL liên quan (6)** | `TC-PROD-03`, `TC-PROD-40`, `TC-PROD-41`, `TC-PROD-42`, `TC-PROD-44`, `TC-PROD-45` |
| **Môi trường kiểm thử** | `http://localhost:3000` (EShop Backend `85af3ba`, Node.js + SQLite 3, Header `X-Student-Id: 23120233`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

`backend/server.js:142-144` không kiểm tra `Array.isArray(req.query.search)`, không `.trim()` từ khóa, không escape `%`/`_` trong `LIKE`, và phụ thuộc hoàn toàn vào toán tử `LIKE` mặc định của SQLite (chỉ case-insensitive cho ASCII `A-Z`, thất bại với chữ hoa tiếng Việt có dấu như `BÀN PHÍM`).

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (`cd backend && node server.js`) tại `http://localhost:3000`.
2. Thực thi yêu cầu sau (hoặc chạy test case `TC-PROD-42` trong bộ `EShop_HW06_23120233.postman_collection.json`):
   ```bash
   curl -i -H "X-Student-Id: 23120233" "http://localhost:3000/api/products?search=B%C3%80N%20PH%C3%8DM"
   ```

## 3. Kết quả mong đợi (Expected Result)

Từ khóa `%`/`_` được tìm theo nghĩa literal (`[]`); tìm kiếm tiếng Việt `BÀN PHÍM` khớp `Bàn phím cơ Keychron Q1`; từ khóa dính khoảng trắng (`" iPhone "`, `"   "`) được `.trim()` chuẩn hóa; tham số lặp `?search=iPhone&search=Samsung` bị từ chối `400 Bad Request`.

## 4. Kết quả thực tế quan sát được (Actual Result — Từ Newman Run thật)

- **Primary Request:** `GET http://localhost:3000/api/products?search=B%C3%80N%20PH%C3%8DM`
- **HTTP Status:** `200 OK`
- **Content-Type:** `application/json; charset=utf-8`
- **Response Body (trích thực tế):**
  ```
  []
  ```
- **Newman Assertion thất bại:**
  - `Vietnamese uppercase 'BÀN PHÍM' matches 'Bàn phím cơ Keychron Q1'`: expected false to be true

## 5. Đề xuất khắc phục (Recommended Fix)

Từ chối `Array.isArray(req.query.search)` bằng `400`, chuẩn hóa `search.trim().toLocaleLowerCase('vi-VN')`, escape `%`/`_` hoặc lọc Unicode chuẩn trên kết quả an toàn.

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng BUG-API-03](../evidence/bugs/BUG-API-03.png)
