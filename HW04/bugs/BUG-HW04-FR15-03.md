# [BUG-HW04-FR15-03] Ô nhập Giá tiền thiếu thuộc tính required, cho phép tạo sản phẩm không có giá

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR15-03` |
| **Tính năng (Feature)** | FR-15 (Pool C — Quản lý Sản phẩm) |
| **Mức độ nghiêm trọng (Severity)** | **High** |
| **Độ ưu tiên (Priority)** | `P1` |
| **Tham chiếu SRS** | `FR-15, FR-22` |
| **Test Case phát hiện** | `FR15-TC07` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-admin/src/App.jsx:500-508` & `backend/server.js:167-177` |
| **GitHub Issue HW04** | [#65](https://github.com/denny188/CSC13003-eshop/issues/65) |
| **Tham chiếu HW02** | [Issue #13 (HW02)](https://github.com/denny188/CSC13003-eshop/issues/13) |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Mở Web Admin → tab **Sản phẩm**.
2. Nhập Tên sản phẩm `"[HW04-TC07] SP Giá Rỗng"`, để trống hoàn toàn ô **Giá tiền**, bấm **"Lưu sản phẩm"**.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Ô Giá tiền phải có `required` và `min="1"` (FR-15 & FR-22), chặn submit và từ chối lưu sản phẩm thiếu giá.
- **Thực tế (Actual — SUT):** Input Giá thiếu `required`, form gửi `price: ""` lên backend và tạo thành công dòng sản phẩm hiển thị `" ₫"` không có giá trị.

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-15 & FR-22: Price field must have HTML5 required attribute

expect(locator).toHaveAttribute(expected) failed

Locator:  getByPlaceholder('Giá tiền')
Expected: ""
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR15-03 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR15-03.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR15-03.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Thêm `required min="1"` vào ô Giá tiền và kiểm tra `typeof price !== "number" || price <= 0` ở backend.
