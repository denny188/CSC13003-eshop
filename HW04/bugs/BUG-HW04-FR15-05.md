# [BUG-HW04-FR15-05] [Seeded Critical Bug] Sửa tên 1 sản phẩm trên Web Admin làm ghi đè tên toàn bộ các sản phẩm khác trong bảng

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | `BUG-HW04-FR15-05` |
| **Tính năng (Feature)** | FR-15 (Pool C — Quản lý Sản phẩm) |
| **Mức độ nghiêm trọng (Severity)** | **Critical** |
| **Độ ưu tiên (Priority)** | `P0` |
| **Tham chiếu SRS** | `FR-15` |
| **Test Case phát hiện** | `FR15-TC13` |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | `frontend-admin/src/App.jsx:108-115` |
| **GitHub Issue HW04** | [#67](https://github.com/denny188/CSC13003-eshop/issues/67) |
| **Tham chiếu HW02** | [Issue #15 (HW02)](https://github.com/denny188/CSC13003-eshop/issues/15) |

---

## 1. Các bước tái hiện (Steps to Reproduce)

1. Mở Web Admin → tab **Sản phẩm** (đang có 5 sản phẩm seed: iPhone 15 Pro Max, Samsung Galaxy S24 Ultra, MacBook Pro M3, ...).
2. Tạo sản phẩm kiểm thử `"[HW04-TC13] SP Trước Khi Sửa"`, bấm nút **"Sửa"** trên dòng sản phẩm đó.
3. Đổi tên thành `"[HW04-TC13] SP Sau Khi Sửa"` và bấm **"Lưu sản phẩm"** → chấp nhận alert `"Cập nhật thành công!"`.
4. Quan sát cột **Tên SP** của tất cả các dòng còn lại trong bảng.

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** Theo FR-15: *"Khi Sửa một sản phẩm, chỉ sản phẩm đó bị thay đổi — các sản phẩm khác giữ nguyên"*.
- **Thực tế (Actual — SUT):** Toàn bộ mọi sản phẩm trong bảng (`iPhone 15 Pro Max`, `Samsung Galaxy S24 Ultra`, `MacBook Pro M3`, ...) đồng loạt bị đổi tên thành `"[HW04-TC13] SP Sau Khi Sửa"` do `App.jsx:110-114` cố ý map ghi đè `products.map((p) => ({ ...p, name: productForm.name }))` thay vì gọi `fetchData()` hoặc chỉ cập nhật theo `p.id === productForm.id`!

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

```text
Error: SRS FR-15: Editing "[HW04-TC13] SP Trước Khi Sửa" overwrote unrelated product "iPhone 15 Pro Max" in table UI!

expect(received).toContain(expected) // indexOf

Expected value: "iPhone 15 Pro Max"
Received array: ["[HW04-TC13] SP Sau Khi Sửa", "[HW04-TC13] SP Sau Khi Sửa", "[HW04-TC13] SP Sau Khi Sửa", "[HW04-TC13] SP Sau Khi Sửa", "[HW04-TC13] SP Sau Khi Sửa", "[HW04-TC13] SP Sau Khi Sửa"]
```

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![BUG-HW04-FR15-05 — Playwright Failure Evidence](../evidence/failures/BUG-HW04-FR15-05.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** `https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures/BUG-HW04-FR15-05.png`

## 5. Đề xuất khắc phục (Recommended Fix)

Xóa đoạn `fakeMassUpdatedProducts` ở `App.jsx:110-114` và gọi `await fetchData();` (hoặc cập nhật có điều kiện `p.id === productForm.id ? { ...p, ...productForm } : p`).
