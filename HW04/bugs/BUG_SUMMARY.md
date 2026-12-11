# Tổng hợp Báo cáo Lỗi (Bug Summary Report) — HW04 (`23120233`)

- **Sinh viên thực hiện:** Nguyễn Lê Hữu Điền (`23120233`)
- **Hệ thống thử nghiệm:** EShop SUT (không chỉnh sửa mã nguồn gốc)
- **Công cụ phát hiện:** Playwright TypeScript trên 3 trình duyệt (**Chromium**, **Firefox**, **WebKit**)
- **Tổng số lỗi phân biệt phát hiện:** **15 lỗi** (**14 lỗi** từ 3 tính năng chính `FR-03`, `FR-10`, `FR-15` + **1 lỗi** từ tính năng demo Agent Skill `FR-14`)
- **Phân bổ mức độ:** **4 Critical** · **5 High** · **5 Medium** · **1 Low**
- **Trang GitHub Issues:** [https://github.com/denny188/CSC13003-eshop/issues](https://github.com/denny188/CSC13003-eshop/issues)

---

## 1. Bảng Tổng hợp 15 Lỗi Phát hiện Tự động qua Playwright

| Mã lỗi | Tính năng | Mức độ | TC Fail (3 browsers) | Mô tả ngắn | Báo cáo chi tiết | GitHub Issue |
| :--- | :---: | :---: | :--- | :--- | :---: | :---: |
| `BUG-HW04-FR03-01` | `FR-03` | **High** | `FR03-TC07` | Mã OTP đặt lại mật khẩu chỉ sinh 4 chữ số thay vì 6 chữ số theo FR-03 & SEC-07 | [BUG-HW04-FR03-01.md](BUG-HW04-FR03-01.md) | [#55](https://github.com/denny188/CSC13003-eshop/issues/55) |
| `BUG-HW04-FR03-02` | `FR-03` | **Medium** | `FR03-TC02`, `FR03-TC04` | Trường nhập Email tại /forgot-password dùng type="text" thay vì type="email", bỏ qua HTML5 format validation | [BUG-HW04-FR03-02.md](BUG-HW04-FR03-02.md) | [#56](https://github.com/denny188/CSC13003-eshop/issues/56) |
| `BUG-HW04-FR03-03` | `FR-03` | **Medium** | `FR03-TC01`, `FR03-TC08` | Form Quên mật khẩu 2 bước thiếu Step Indicator ("Bước 1/2", "Bước 2/2") và thiếu nút "Quay lại đăng nhập" ở Bước 1 | [BUG-HW04-FR03-03.md](BUG-HW04-FR03-03.md) | [#57](https://github.com/denny188/CSC13003-eshop/issues/57) |
| `BUG-HW04-FR03-04` | `FR-03` | **High** | `FR03-TC08` | Bước 2 Quên mật khẩu thiếu trường "Xác nhận mật khẩu mới" theo đặc tả FR-03 | [BUG-HW04-FR03-04.md](BUG-HW04-FR03-04.md) | [#58](https://github.com/denny188/CSC13003-eshop/issues/58) |
| `BUG-HW04-FR03-05` | `FR-03` | **Critical** | `FR03-TC09` | Regex kiểm tra mật khẩu mạnh viết sai ((?=.*\s) đòi khoảng trắng, từ chối ký tự đặc biệt !@$%*?&), chặn mọi mật khẩu chuẩn FR-01 | [BUG-HW04-FR03-05.md](BUG-HW04-FR03-05.md) | [#59](https://github.com/denny188/CSC13003-eshop/issues/59) |
| `BUG-HW04-FR10-01` | `FR-10` | **High** | `FR10-TC09` | Khách hàng vẫn thấy nút "Hủy đơn" và tự hủy được đơn hàng khi đang ở trạng thái shipping ("Đang giao") | [BUG-HW04-FR10-01.md](BUG-HW04-FR10-01.md) | [#60](https://github.com/denny188/CSC13003-eshop/issues/60) |
| `BUG-HW04-FR10-02` | `FR-10` | **Critical** | `FR10-TC10` | Web Admin hiển thị nút "Đánh dấu Đã giao" trên trạng thái kết thúc canceled và cho phép chuyển canceled -> delivered | [BUG-HW04-FR10-02.md](BUG-HW04-FR10-02.md) | [#61](https://github.com/denny188/CSC13003-eshop/issues/61) |
| `BUG-HW04-FR10-03` | `FR-10` | **Critical** | `FR10-TC15` | Stored XSS nghiêm trọng trên bảng Quản lý Đơn hàng Admin do dùng dangerouslySetInnerHTML cho cột Địa chỉ | [BUG-HW04-FR10-03.md](BUG-HW04-FR10-03.md) | [#62](https://github.com/denny188/CSC13003-eshop/issues/62) |
| `BUG-HW04-FR15-01` | `FR-15` | **Medium** | `FR15-TC04` | Web Admin & Backend chấp nhận tạo sản phẩm với tên dài 256 ký tự (vượt giới hạn 255 ký tự của FR-15) | [BUG-HW04-FR15-01.md](BUG-HW04-FR15-01.md) | [#63](https://github.com/denny188/CSC13003-eshop/issues/63) |
| `BUG-HW04-FR15-02` | `FR-15` | **Medium** | `FR15-TC06` | Hệ thống chấp nhận tạo sản phẩm với tên chỉ gồm khoảng trắng ("     ") | [BUG-HW04-FR15-02.md](BUG-HW04-FR15-02.md) | [#64](https://github.com/denny188/CSC13003-eshop/issues/64) |
| `BUG-HW04-FR15-03` | `FR-15` | **High** | `FR15-TC07` | Ô nhập Giá tiền thiếu thuộc tính required, cho phép tạo sản phẩm không có giá | [BUG-HW04-FR15-03.md](BUG-HW04-FR15-03.md) | [#65](https://github.com/denny188/CSC13003-eshop/issues/65) |
| `BUG-HW04-FR15-04` | `FR-15` | **High** | `FR15-TC08`, `FR15-TC09` | Hệ thống chấp nhận tạo sản phẩm với giá bằng 0 và giá âm (-1000 ₫), vi phạm ràng buộc price > 0 | [BUG-HW04-FR15-04.md](BUG-HW04-FR15-04.md) | [#66](https://github.com/denny188/CSC13003-eshop/issues/66) |
| `BUG-HW04-FR15-05` | `FR-15` | **Critical** | `FR15-TC13` | [Seeded Critical Bug] Sửa tên 1 sản phẩm trên Web Admin làm ghi đè tên toàn bộ các sản phẩm khác trong bảng | [BUG-HW04-FR15-05.md](BUG-HW04-FR15-05.md) | [#67](https://github.com/denny188/CSC13003-eshop/issues/67) |
| `BUG-HW04-FR15-06` | `FR-15` | **Low** | `FR15-TC16` | Cột Giá trên bảng Quản lý Sản phẩm Web Admin không định dạng phân cách hàng nghìn (hiển thị thô 30000000 ₫) | [BUG-HW04-FR15-06.md](BUG-HW04-FR15-06.md) | [#68](https://github.com/denny188/CSC13003-eshop/issues/68) |
| `BUG-HW04-FR14-01` | `FR-14` | **Medium** | `FR14-TC05`, `FR14-TC06` | Form Quản lý Danh mục thiếu thuộc tính required và Backend chấp nhận tạo danh mục rỗng hoặc chỉ chứa khoảng trắng | [BUG-HW04-FR14-01.md](BUG-HW04-FR14-01.md) | [#69](https://github.com/denny188/CSC13003-eshop/issues/69) |

---

## 2. Ảnh chụp Tiêu biểu các Lỗi Trọng yếu (Playwright Failure Screenshots)

### 2.1. `BUG-HW04-FR03-05` (Critical) — Regex mật khẩu mạnh sai đòi khoảng trắng
![BUG-HW04-FR03-05 — Regex sai từ chối NewPass1!](../evidence/failures/BUG-HW04-FR03-05.png)

### 2.2. `BUG-HW04-FR10-01` (High) — User vẫn thấy và bấm được nút "Hủy đơn" khi đang `shipping`
![BUG-HW04-FR10-01 — Nút Hủy đơn xuất hiện ở trạng thái Đang giao](../evidence/failures/BUG-HW04-FR10-01.png)

### 2.3. `BUG-HW04-FR10-02` (Critical) — Admin vẫn thấy nút "Đánh dấu Đã giao" cho đơn `canceled`
![BUG-HW04-FR10-02 — Nút chuyển trạng thái từ Đã hủy sang Đã giao](../evidence/failures/BUG-HW04-FR10-02.png)

### 2.4. `BUG-HW04-FR10-03` (Critical) — Stored XSS chèn thẻ `<img>` trên bảng Đơn hàng Admin
![BUG-HW04-FR10-03 — Stored XSS qua dangerouslySetInnerHTML](../evidence/failures/BUG-HW04-FR10-03.png)

### 2.5. `BUG-HW04-FR15-05` (Critical) — Sửa 1 sản phẩm làm ghi đè tên toàn bộ bảng sản phẩm
![BUG-HW04-FR15-05 — Lỗi mass-overwrite toàn bộ sản phẩm khi sửa](../evidence/failures/BUG-HW04-FR15-05.png)

### 2.6. `BUG-HW04-FR14-01` (Medium — Agent Skill Demo) — Tạo danh mục rỗng không bị chặn
![BUG-HW04-FR14-01 — Form Danh mục thiếu required và tạo dòng rỗng](../evidence/failures/BUG-HW04-FR14-01.png)

---

## 3. Ảnh chụp Bằng chứng Trang GitHub Issues (`denny188/CSC13003-eshop/issues`)

![GitHub Issues Evidence — 01-github-issues-hw04-list.png](../evidence/github-issues/01-github-issues-hw04-list.png)

![GitHub Issues Evidence — 02-github-issue-67-fr15-mass-overwrite.png](../evidence/github-issues/02-github-issue-67-fr15-mass-overwrite.png)

![GitHub Issues Evidence — 03-github-issue-60-fr10-shipping-cancel.png](../evidence/github-issues/03-github-issue-60-fr10-shipping-cancel.png)

