# [BUG-HW04-FR03-03] Form Quên mật khẩu 2 bước thiếu Step Indicator ("Bước 1/2", "Bước 2/2") và thiếu nút "Quay lại đăng nhập" ở Bước 1

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR03-03` |
| **Tính năng (Feature)** | FR-03 (Pool A — Quên mật khẩu) |
| **Mức độ nghiêm trọng (Severity)** | **Medium** |
| **Độ ưu tiên (Priority)** | `P2` |
| **Tham chiếu SRS** | `FR-03, FR-22` |
| **Test Case phát hiện** | `FR03-TC01`, `FR03-TC08` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-web/src/pages/ForgotPassword.jsx:41-98` |
| **GitHub Issue HW04** | [#57](https://github.com/denny188/CSC13003-eshop/issues/57) |
| **Tham chiếu HW02** | [Issue #3 (HW02)](https://github.com/denny188/CSC13003-eshop/issues/3) |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Mở `http://localhost:5173/forgot-password` (Bước 1).
2. Kiểm tra chỉ báo bước (`Bước 1 / 2`) và liên kết/nút `Quay lại đăng nhập`.
3. Nhập email hợp lệ chuyển sang Bước 2 và kiểm tra chỉ báo `Bước 2 / 2`.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Cả 2 bước đều hiển thị Step Indicator rõ ràng (`Bước 1 / 2`, `Bước 2 / 2`) và Bước 1 có nút/link `"Quay lại đăng nhập"` dẫn về `/login`.
- **Thực tế (Actual — SUT):** Không tồn tại bất kỳ chỉ báo bước nào ở cả Bước 1 và Bước 2; Bước 1 không có nút quay về `/login` (thậm chí `Link` đã được import ở dòng 3 nhưng không dùng).

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-03/FR-22: Step 1 must render Step Indicator (e.g. "Bước 1 / 2")

expect(locator).toBeVisible() failed

Locator: locator('text=/Bước\\s*[12]\\s*\\/\\s*2/i')
Expected: visible
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR03-03 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR03-03.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR03-03.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Thêm thanh Step Indicator `Bước {step} / 2` ngay dưới tiêu đề và thêm `<Link to="/login">Quay lại đăng nhập</Link>` ở Bước 1.
