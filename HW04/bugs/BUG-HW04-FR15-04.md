# [BUG-HW04-FR15-04] Hệ thống chấp nhận tạo sản phẩm với giá bằng 0 và giá âm (-1000 ₫), vi phạm ràng buộc price > 0

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR15-04` |
| **Tính năng (Feature)** | FR-15 (Pool C — Quản lý Sản phẩm) |
| **Mức độ nghiêm trọng (Severity)** | **High** |
| **Độ ưu tiên (Priority)** | `P1` |
| **Tham chiếu SRS** | `FR-15` |
| **Test Case phát hiện** | `FR15-TC08`, `FR15-TC09` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-admin/src/App.jsx:500-508` & `backend/server.js:167-177` |
| **GitHub Issue HW04** | [#66](https://github.com/denny188/CSC13003-eshop/issues/66) |
| **Tham chiếu HW02** | [Issue #12 (HW02)](https://github.com/denny188/CSC13003-eshop/issues/12) |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Mở Web Admin → tab **Sản phẩm**.
2. Nhập Tên sản phẩm hợp lệ, nhập Giá `0` (hoặc `-1000`), bấm **"Lưu sản phẩm"**.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Hệ thống từ chối mọi giá trị `price <= 0` và hiển thị thông báo lỗi rõ ràng.
- **Thực tế (Actual — SUT):** Sản phẩm được tạo thành công và xuất hiện trong bảng với giá `0 ₫` / `-1000 ₫`, gây sai lệch nghiêm trọng khi tính tổng tiền thanh toán.

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-15: Non-positive price (0) MUST be rejected (price > 0 required)

expect(received).toBe(expected) // Object.is equality

Expected: 5
Received: 6
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR15-04 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR15-04.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR15-04.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Bổ sung ràng buộc `Number(price) > 0` ở cả form validation frontend lẫn `POST/PUT /api/products` backend.
