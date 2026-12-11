# [BUG-HW04-FR10-01] Khách hàng vẫn thấy nút "Hủy đơn" và tự hủy được đơn hàng khi đang ở trạng thái shipping ("Đang giao")

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR10-01` |
| **Tính năng (Feature)** | FR-10 (Pool B — Trạng thái Đơn hàng) |
| **Mức độ nghiêm trọng (Severity)** | **High** |
| **Độ ưu tiên (Priority)** | `P1` |
| **Tham chiếu SRS** | `FR-10` |
| **Test Case phát hiện** | `FR10-TC09` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-web/src/pages/Profile.jsx:200` & `backend/server.js:329` |
| **GitHub Issue HW04** | [#60](https://github.com/denny188/CSC13003-eshop/issues/60) |
| **Tham chiếu HW02** | [Issue #8 (HW02)](https://github.com/denny188/CSC13003-eshop/issues/8) |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Tạo đơn hàng mới của User và dùng Admin chuyển đơn sang trạng thái `shipping` (`Đang giao`).
2. Đăng nhập bằng tài khoản User trên `http://localhost:5173`, vào `/profile`.
3. Quan sát cột **Thao tác** của đơn đang ở trạng thái `"Đang giao"`.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Theo sơ đồ State Machine FR-10, khi đơn ở `shipping`, User **không được phép tự hủy** — nút `"Hủy đơn"` phải ẩn và API `PUT /api/orders/:id/cancel` phải trả `400`.
- **Thực tế (Actual — SUT):** Nút đỏ `"Hủy đơn"` vẫn hiển thị rõ ràng trên dòng đơn `"Đang giao"` (`o.status !== "delivered" && o.status !== "canceled"`), và bấm vào sẽ hủy đơn thành công!

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-10: User MUST NOT be able to cancel an order in "shipping" status

expect(locator).toBeHidden() failed

Locator:  locator('table tbody tr').filter({ has: locator('td').first().filter({ hasText: /^#144$/ }) }).getByRole('button', { name: 'Hủy đơn' })
Expected: hidden
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR10-01 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR10-01.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR10-01.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Sửa điều kiện hiển thị tại `Profile.jsx:200` thành `(o.status === "pending" || o.status === "confirmed")` và sửa kiểm tra tại `backend/server.js:329` thành `if (order.status !== "pending" && order.status !== "confirmed") return res.status(400)...`.
