# [BUG-HW04-FR03-04] Bước 2 Quên mật khẩu thiếu trường "Xác nhận mật khẩu mới" theo đặc tả FR-03

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR03-04` |
| **Tính năng (Feature)** | FR-03 (Pool A — Quên mật khẩu) |
| **Mức độ nghiêm trọng (Severity)** | **High** |
| **Độ ưu tiên (Priority)** | `P1` |
| **Tham chiếu SRS** | `FR-03, FR-01` |
| **Test Case phát hiện** | `FR03-TC08` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-web/src/pages/ForgotPassword.jsx:63-96` |
| **GitHub Issue HW04** | [#58](https://github.com/denny188/CSC13003-eshop/issues/58) |
| **Tham chiếu HW02** | [Issue #7 (HW02)](https://github.com/denny188/CSC13003-eshop/issues/7) |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Mở `/forgot-password`, nhập email hợp lệ và bấm **"Lấy mã OTP"** để sang Bước 2.
2. Kiểm tra các trường nhập liệu trong form Bước 2.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Bước 2 phải có đủ 3 trường: **Mã OTP**, **Mật khẩu mới**, và **Xác nhận mật khẩu mới**, đồng thời từ chối nếu 2 trường mật khẩu không khớp.
- **Thực tế (Actual — SUT):** Form Bước 2 chỉ có đúng 2 ô nhập (`Mã OTP` và `Mật khẩu mới`), thiếu hoàn toàn ô xác nhận mật khẩu khiến người dùng dễ gõ nhầm mật khẩu mới.

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-03: Step 2 must include "Xác nhận mật khẩu mới" input field

expect(locator).toBeVisible() failed

Locator: locator('input[name*="confirm" i], input[placeholder*="Xác nhận" i], input[type="password"]:nth-of-type(2)')
Expected: visible
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR03-04 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR03-04.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR03-04.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Bổ sung state `confirmPassword`, input `type="password"` có nhãn `Xác nhận mật khẩu mới *`, và kiểm tra `newPassword !== confirmPassword` trước khi gọi API.
