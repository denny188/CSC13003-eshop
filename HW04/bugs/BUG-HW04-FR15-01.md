# [BUG-HW04-FR15-01] Web Admin & Backend chấp nhận tạo sản phẩm với tên dài 256 ký tự (vượt giới hạn 255 ký tự của FR-15)

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR15-01` |
| **Tính năng (Feature)** | FR-15 (Pool C — Quản lý Sản phẩm) |
| **Mức độ nghiêm trọng (Severity)** | **Medium** |
| **Độ ưu tiên (Priority)** | `P2` |
| **Tham chiếu SRS** | `FR-15` |
| **Test Case phát hiện** | `FR15-TC04` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-admin/src/App.jsx:491-499` & `backend/server.js:167-177` |
| **GitHub Issue HW04** | [#63](https://github.com/denny188/CSC13003-eshop/issues/63) |
| **Tham chiếu HW02** | [Issue #17 (HW02)](https://github.com/denny188/CSC13003-eshop/issues/17) |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Đăng nhập Web Admin (`http://localhost:5174`), vào tab **Sản phẩm**.
2. Nhập Tên sản phẩm gồm đúng `256` ký tự (`"B".repeat(256)`), Giá `250000`, bấm **"Lưu sản phẩm"**.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Hệ thống giới hạn `maxLength={255}` ở form và trả lỗi validation khi `name.length > 255`, không chèn bản ghi vào CSDL.
- **Thực tế (Actual — SUT):** Form không có `maxLength={255}` và API `POST /api/products` lưu thẳng chuỗi 256 ký tự với HTTP `200 OK`, làm vỡ bố cục bảng.

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-15: Invalid product name (len=256, trimmed="BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB") MUST be rejected

expect(received).toBe(expected) // Object.is equality

Expected: 5
Received: 6
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR15-01 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR15-01.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR15-01.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Thêm `maxLength={255}` trên input và kiểm tra `if (!name || name.trim().length === 0 || name.length > 255) return res.status(400)...` ở backend.
