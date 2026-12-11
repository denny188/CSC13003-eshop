# [BUG-HW04-FR15-02] Hệ thống chấp nhận tạo sản phẩm với tên chỉ gồm khoảng trắng ("     ")

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR15-02` |
| **Tính năng (Feature)** | FR-15 (Pool C — Quản lý Sản phẩm) |
| **Mức độ nghiêm trọng (Severity)** | **Medium** |
| **Độ ưu tiên (Priority)** | `P2` |
| **Tham chiếu SRS** | `FR-15` |
| **Test Case phát hiện** | `FR15-TC06` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-admin/src/App.jsx:105-119` & `backend/server.js:167-177` |
| **GitHub Issue HW04** | [#64](https://github.com/denny188/CSC13003-eshop/issues/64) |
| **Tham chiếu HW02** | [Issue #11 (HW02)](https://github.com/denny188/CSC13003-eshop/issues/11) |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Mở Web Admin → tab **Sản phẩm**.
2. Nhập 5 dấu cách (`"     "`) vào ô Tên sản phẩm, nhập Giá `100000` và bấm **"Lưu sản phẩm"**.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Hệ thống phải trim chuỗi và từ chối tên sản phẩm rỗng/toàn khoảng trắng.
- **Thực tế (Actual — SUT):** Thuộc tính HTML5 `required` không chặn chuỗi khoảng trắng và backend không gọi `.trim()`, tạo ra dòng sản phẩm không có tên trong bảng.

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-15: Invalid product name (len=5, trimmed="") MUST be rejected

expect(received).toBe(expected) // Object.is equality

Expected: 5
Received: 6
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR15-02 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR15-02.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR15-02.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Kiểm tra `name.trim().length === 0` ở cả handler submit React và backend `POST/PUT /api/products`.
