# [BUG-HW04-FR14-01] Form Quản lý Danh mục thiếu thuộc tính required và Backend chấp nhận tạo danh mục rỗng hoặc chỉ chứa khoảng trắng

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR14-01` |
| **Tính năng (Feature)** | FR-14 (Agent Skill Reuse Demo — Quản lý Danh mục) |
| **Mức độ nghiêm trọng (Severity)** | **Medium** |
| **Độ ưu tiên (Priority)** | `P2` |
| **Tham chiếu SRS** | `FR-14, FR-22` |
| **Test Case phát hiện** | `FR14-TC05`, `FR14-TC06` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-admin/src/App.jsx:298-304` & `backend/server.js:249-255` |
| **GitHub Issue HW04** | [#69](https://github.com/denny188/CSC13003-eshop/issues/69) |
| **Tham chiếu HW02** | Phát hiện mới bổ sung bằng Playwright trong HW04 |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Đăng nhập Web Admin (`http://localhost:5174`) và mở tab **Danh mục**.
2. Để trống ô `"Tên danh mục mới"` (hoặc nhập 6 khoảng trắng `"      "`) rồi bấm **"Thêm mới"**.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Theo FR-14 & FR-22: *"Tên danh mục là bắt buộc, không được để trống"* — ô nhập có `required` và backend trả lỗi `400` khi `name.trim()` rỗng.
- **Thực tế (Actual — SUT):** Input thiếu `required` và `POST /api/categories` chèn thẳng danh mục tên rỗng vào SQLite, tạo dòng trống trên bảng Danh mục.

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-14/FR-22: Category name input must carry HTML5 required attribute

expect(locator).toHaveAttribute(expected) failed

Locator:  getByPlaceholder('Tên danh mục mới')
Expected: ""
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR14-01 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR14-01.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR14-01.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Thêm `required` ở input + kiểm tra `if (!name || !name.trim()) return res.status(400).json({ error: "Tên danh mục không được rỗng" });` ở backend.
