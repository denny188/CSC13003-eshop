# [BUG-HW04-FR03-01] Mã OTP đặt lại mật khẩu chỉ sinh 4 chữ số thay vì 6 chữ số theo FR-03 & SEC-07

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR03-01` |
| **Tính năng (Feature)** | FR-03 (Pool A — Quên mật khẩu) |
| **Mức độ nghiêm trọng (Severity)** | **High** |
| **Độ ưu tiên (Priority)** | `P1` |
| **Tham chiếu SRS** | `FR-03, SEC-07` |
| **Test Case phát hiện** | `FR03-TC07` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `backend/server.js:72` & `frontend-web/src/pages/ForgotPassword.jsx:69` |
| **GitHub Issue HW04** | [#55](https://github.com/denny188/CSC13003-eshop/issues/55) |
| **Tham chiếu HW02** | [Issue #1 (HW02)](https://github.com/denny188/CSC13003-eshop/issues/1) |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Mở `http://localhost:5173/forgot-password`.
2. Nhập email tài khoản đã đăng ký hợp lệ và bấm **"Lấy mã OTP"**.
3. Quan sát banner xanh hiển thị mã OTP và nhãn ô nhập OTP ở Bước 2.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Hệ thống sinh mã OTP ngẫu nhiên gồm **đúng 6 chữ số** (`/^\d{6}$/`) theo FR-03 & SEC-07.
- **Thực tế (Actual — SUT):** Backend sinh `Math.floor(1000 + Math.random() * 9000)` (chỉ **4 chữ số**, không gian 9.000 mã) và UI ghi cứng `"Mã OTP (4 số)"`.

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-03 & SEC-07: OTP must have 6 numeric digits, but SUT generated "6636"

expect(received).toMatch(expected)

Expected pattern: /^\d{6}$/
Received string:  "6636"
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR03-01 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR03-01.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR03-01.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Đổi sinh OTP sang `crypto.randomInt(100000, 1000000).toString()`, bổ sung cột `reset_token_expires` (ví dụ 5 phút) và cập nhật nhãn UI sang 6 chữ số.
