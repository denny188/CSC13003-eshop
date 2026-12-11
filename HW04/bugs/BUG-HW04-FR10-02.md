# [BUG-HW04-FR10-02] Web Admin hiển thị nút "Đánh dấu Đã giao" trên trạng thái kết thúc canceled và cho phép chuyển canceled -> delivered

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR10-02` |
| **Tính năng (Feature)** | FR-10 (Pool B — Trạng thái Đơn hàng) |
| **Mức độ nghiêm trọng (Severity)** | **Critical** |
| **Độ ưu tiên (Priority)** | `P0` |
| **Tham chiếu SRS** | `FR-10, FR-18` |
| **Test Case phát hiện** | `FR10-TC10` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-admin/src/App.jsx:862-869` & `backend/server.js:550-551` |
| **GitHub Issue HW04** | [#61](https://github.com/denny188/CSC13003-eshop/issues/61) |
| **Tham chiếu HW02** | [Issue #9 (HW02)](https://github.com/denny188/CSC13003-eshop/issues/9) |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Tạo đơn hàng mới và hủy đơn để đưa về trạng thái kết thúc `canceled` (`Đã hủy`).
2. Đăng nhập Web Admin (`http://localhost:5174`), mở tab **Đơn hàng**.
3. Quan sát cột **Hành động** của đơn đang ở trạng thái `"Đã hủy"`.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Trạng thái `canceled` là **trạng thái kết thúc (Final State)** — không có bất kỳ nút chuyển đổi trạng thái nào trên UI và backend phải từ chối mọi chuyển đổi tiếp theo.
- **Thực tế (Actual — SUT):** Web Admin vẫn render nút xanh `"Đánh dấu Đã giao"` gọi `updateOrderStatus(o.id, "delivered")` và `server.js:550` có nhánh cố ý `if (currentStatus === "canceled" && status === "delivered") isValidTransition = true;`.

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-10: Final state "canceled" MUST NOT expose any transition button ("Đánh dấu Đã giao")

expect(locator).toHaveCount(expected) failed

Locator:  locator('table tbody tr').filter({ has: locator('td').first().filter({ hasText: /^#145$/ }) }).locator('td').nth(5).locator('button')
Expected: 0
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR10-02 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR10-02.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR10-02.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Xóa khối `o.status === "canceled"` trong `frontend-admin/src/App.jsx:862-869` và xóa dòng `server.js:550-551` trên backend.
