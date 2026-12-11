# [BUG-HW04-FR03-05] Regex kiểm tra mật khẩu mạnh viết sai ((?=.*\s) đòi khoảng trắng, từ chối ký tự đặc biệt !@$%*?&), chặn mọi mật khẩu chuẩn FR-01

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR03-05` |
| **Tính năng (Feature)** | FR-03 (Pool A — Quên mật khẩu) |
| **Mức độ nghiêm trọng (Severity)** | **Critical** |
| **Độ ưu tiên (Priority)** | `P0` |
| **Tham chiếu SRS** | `FR-01, FR-03` |
| **Test Case phát hiện** | `FR03-TC09` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-web/src/pages/ForgotPassword.jsx:26` |
| **GitHub Issue HW04** | [#59](https://github.com/denny188/CSC13003-eshop/issues/59) |
| **Tham chiếu HW02** | [Issue #6 (HW02)](https://github.com/denny188/CSC13003-eshop/issues/6) |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Mở `/forgot-password`, yêu cầu OTP hợp lệ cho tài khoản đã đăng ký.
2. Tại Bước 2, nhập đúng mã OTP và mật khẩu mạnh chuẩn FR-01: `NewPass1!`.
3. Bấm **"Đặt lại mật khẩu"**.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Hệ thống chấp nhận mật khẩu mạnh `NewPass1!`, hiển thị `"Đổi mật khẩu thành công!"` và điều hướng về `/login`.
- **Thực tế (Actual — SUT):** Hệ thống chặn bằng hộp thoại `alert("Mật khẩu quá yếu! Phải dài tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, số và KÝ TỰ ĐẶC BIỆT.")` vì regex gốc `/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*\s)[A-Za-z\d\s]{8,}$/` bắt buộc khoảng trắng (`\s`) và loại trừ ký tự đặc biệt!

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-01/FR-03: Valid strong password "NewPass1!" must succeed, but got alert "Mật khẩu quá yếu! Phải dài tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, số và KÝ TỰ ĐẶC BIỆT."

expect(received).toContain(expected) // indexOf

Expected substring: "Đổi mật khẩu thành công"
Received string:    "Mật khẩu quá yếu! Phải dài tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, số và KÝ TỰ ĐẶC BIỆT."
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR03-05 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR03-05.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR03-05.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Sửa regex client (và bổ sung validate tương đương ở `backend/server.js`) thành `/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/`.
