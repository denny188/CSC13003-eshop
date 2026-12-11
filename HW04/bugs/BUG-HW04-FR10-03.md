# [BUG-HW04-FR10-03] Stored XSS nghiêm trọng trên bảng Quản lý Đơn hàng Admin do dùng dangerouslySetInnerHTML cho cột Địa chỉ

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR10-03` |
| **Tính năng (Feature)** | FR-10 (Pool B — Trạng thái Đơn hàng / FR-18) |
| **Mức độ nghiêm trọng (Severity)** | **Critical** |
| **Độ ưu tiên (Priority)** | `P0` |
| **Tham chiếu SRS** | `FR-18, SEC-04` |
| **Test Case phát hiện** | `FR10-TC15` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-admin/src/App.jsx:799-804` |
| **GitHub Issue HW04** | [#62](https://github.com/denny188/CSC13003-eshop/issues/62) |
| **Tham chiếu HW02** | Phát hiện mới bổ sung bằng Playwright trong HW04 |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Đặt một đơn hàng với địa chỉ giao hàng chứa payload HTML/XSS: `<img src=x data-hw04-xss="1" onerror="window.__hw04OrderXss=1">123 Safe St`.
2. Đăng nhập Web Admin (`http://localhost:5174`) và mở tab **Đơn hàng**.
3. Kiểm tra DOM trong cột **Địa chỉ** của đơn hàng vừa tạo.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Địa chỉ giao hàng phải được escape dạng văn bản thuần (text node), không chèn phần tử `<img>` hay thực thi JavaScript (`SEC-04`, `FR-18`).
- **Thực tế (Actual — SUT):** `App.jsx:801` dùng `dangerouslySetInnerHTML={{ __html: o.shipping_address }}`, làm trình duyệt render trực tiếp phần tử `<img>` độc hại và thực thi handler `onerror` dưới ngữ cảnh phiên đăng nhập của Admin (có nguy cơ đánh cắp `localStorage.adminToken`)!

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-18/SEC-04: Shipping address must be HTML-escaped and NOT render raw <img> tags

expect(locator).toHaveCount(expected) failed

Locator:  locator('table tbody tr').filter({ has: locator('td').first().filter({ hasText: /^#150$/ }) }).locator('td').nth(3).locator('img[data-hw04-xss="1"]')
Expected: 0
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR10-03 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR10-03.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR10-03.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Thay `dangerouslySetInnerHTML` bằng JSX text escaping chuẩn của React: `<td className="p-3 font-mono text-sm">{o.shipping_address || "Chưa cập nhật"}</td>`.
