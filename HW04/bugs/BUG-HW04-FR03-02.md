# [BUG-HW04-FR03-02] Trường nhập Email tại /forgot-password dùng type="text" thay vì type="email", bỏ qua HTML5 format validation

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR03-02` |
| **Tính năng (Feature)** | FR-03 (Pool A — Quên mật khẩu) |
| **Mức độ nghiêm trọng (Severity)** | **Medium** |
| **Độ ưu tiên (Priority)** | `P2` |
| **Tham chiếu SRS** | `FR-02, FR-03, FR-22` |
| **Test Case phát hiện** | `FR03-TC02`, `FR03-TC04` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-web/src/pages/ForgotPassword.jsx:50` |
| **GitHub Issue HW04** | [#56](https://github.com/denny188/CSC13003-eshop/issues/56) |
| **Tham chiếu HW02** | [Issue #2 (HW02)](https://github.com/denny188/CSC13003-eshop/issues/2) |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Mở `http://localhost:5173/forgot-password`.
2. Kiểm tra thuộc tính `type` của ô nhập Email hoặc nhập chuỗi sai định dạng `"invalid-email-no-at"` rồi bấm **"Lấy mã OTP"**.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Ô nhập Email phải có `type="email"` để trình duyệt kích hoạt `validity.typeMismatch` và chặn submit chuỗi thiếu `@` / domain trước khi gọi API.
- **Thực tế (Actual — SUT):** Thẻ `<input>` khai báo `type="text"`, khiến `validity.typeMismatch === false` và gửi thẳng chuỗi rác lên `POST /api/forgot-password`.

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-02/FR-22: Email input must use type="email" instead of type="text"

expect(locator).toHaveAttribute(expected) failed

Locator:  locator('form input').first()
Expected: "email"
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR03-02 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR03-02.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR03-02.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Đổi `<input type="text" ... />` thành `<input type="email" id="forgot-email" ... required />` và gắn `<label htmlFor="forgot-email">`.
