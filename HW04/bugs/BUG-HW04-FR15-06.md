# [BUG-HW04-FR15-06] Cột Giá trên bảng Quản lý Sản phẩm Web Admin không định dạng phân cách hàng nghìn (hiển thị thô 30000000 ₫)

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR15-06` |
| **Tính năng (Feature)** | FR-15 (Pool C — Quản lý Sản phẩm / FR-21) |
| **Mức độ nghiêm trọng (Severity)** | **Low** |
| **Độ ưu tiên (Priority)** | `P3` |
| **Tham chiếu SRS** | `FR-15, FR-21` |
| **Test Case phát hiện** | `FR15-TC16` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-admin/src/App.jsx:590` |
| **GitHub Issue HW04** | [#68](https://github.com/denny188/CSC13003-eshop/issues/68) |
| **Tham chiếu HW02** | Phát hiện mới bổ sung bằng Playwright trong HW04 |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Đăng nhập Web Admin (`http://localhost:5174`) và mở tab **Sản phẩm**.
2. Quan sát cột **Giá** của các sản phẩm có giá trị lớn (ví dụ iPhone 15 Pro Max).

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Theo FR-21: *"Luôn dùng ký hiệu `₫` với định dạng phân cách hàng nghìn"* (ví dụ `30,000,000 ₫` hoặc `30.000.000 ₫`, đồng bộ với tab Đơn hàng và Frontend Web).
- **Thực tế (Actual — SUT):** Cột Giá hiển thị số nguyên thô `"30000000 ₫"` vì `App.jsx:590` chỉ viết `{p.price} ₫` mà quên `.toLocaleString()`.

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-21: Product price must use thousand separators with '₫' (e.g. 30,000,000 ₫), got "30000000 ₫"

expect(received).toMatch(expected)

Expected pattern: /^\d{1,3}([,.]\d{3})+\s*₫$/
Received string:  "30000000 ₫"
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR15-06 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR15-06.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR15-06.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Đổi `{p.price} ₫` thành `{Number(p.price || 0).toLocaleString()} ₫`.
