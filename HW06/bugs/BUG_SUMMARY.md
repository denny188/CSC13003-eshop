# Tổng hợp Báo cáo Lỗi API (Bug Summary — HW06 · `23120233`)

- **Hệ thống kiểm thử (SUT):** EShop Backend nguyên bản (`commit 85af3ba`, `http://localhost:3000`)
- **Tổng số lỗi thật đã xác minh (Verified Genuine Bugs):** **14**
  - **Critical:** 3 (`BUG-API-01`, `BUG-API-05`, `BUG-API-09`)
  - **High:** 7 (`BUG-API-02`, `BUG-API-04`, `BUG-API-06`, `BUG-API-07`, `BUG-API-10`, `BUG-API-11`, `BUG-API-12`)
  - **Medium:** 4 (`BUG-API-03`, `BUG-API-08`, `BUG-API-13`, `BUG-API-14`)
- **Phân tách giá trị Human-in-the-Loop:** Có **6 lỗi AI hoàn toàn không bắt được ở bản gốc (0 TC AI-VALID/INCOMPLETE — chỉ lộ sau Human Extension hoặc sửa Audit `INVALID`)** (`BUG-API-03`, `BUG-API-04`, `BUG-API-08`, `BUG-API-09` *Critical*, `BUG-API-10`, `BUG-API-13`), **7 lỗi được đào sâu/nâng mức độ nghiêm trọng đáng kể sau Human Audit/Extension** (`BUG-API-01`, `BUG-API-02`, `BUG-API-05`, `BUG-API-06`, `BUG-API-07`, `BUG-API-11`, `BUG-API-12`), và **1 lỗi AI phát hiện trực tiếp qua prompt `SEC-04` (siết thêm URI scheme)** (`BUG-API-14`).
- **Trang GitHub Issues (lọc nhãn `HW06`):** [`https://github.com/denny188/CSC13003-eshop/issues?q=is%3Aissue+label%3AHW06`](https://github.com/denny188/CSC13003-eshop/issues?q=is%3Aissue+label%3AHW06)

---

## Bảng Tổng hợp 14 Lỗi API & Liên kết GitHub Issues (`#41` – `#54`)

| Bug ID | GitHub Issue | API | FR / SEC | Severity | Nguồn phát hiện | Số TC FAIL | Tóm tắt lỗi | Chi tiết |
| :---: | :---: | :--- | :--- | :---: | :--- | :---: | :--- | :---: |
| **BUG-API-01** | [#41](https://github.com/denny188/CSC13003-eshop/issues/41) | GET /api/products | FR-05, SEC-05, SEC-01 | **Critical** | AI (classic OR) + Human-Extended (6-column UNION SELECT users dump) | 5 | SQL Injection nghiêm trọng trên GET /api/products?search= cho phép UNION SELECT rò rỉ toàn bộ bảng users và mật khẩu plaintext | [BUG-API-01.md](BUG-API-01.md) |
| **BUG-API-02** | [#42](https://github.com/denny188/CSC13003-eshop/issues/42) | GET /api/products | FR-05, SEC-04, SEC-05 | **High** | AI (single quote 500) + Human-Extended (Reflected <img onerror> HTML/XSS) | 4 | GET /api/products trả lỗi HTTP 500 dạng text/html lộ SQLITE_ERROR và phản chiếu HTML/XSS thô (Reflected XSS) | [BUG-API-02.md](BUG-API-02.md) |
| **BUG-API-03** | [#43](https://github.com/denny188/CSC13003-eshop/issues/43) | GET /api/products | FR-05, SEC-05, RFC 9110 | **Medium** | Human-Extended (100% AI missed) | 6 | Tìm kiếm GET /api/products bị lỗi LIKE wildcard (%, _), phân biệt hoa/thường tiếng Việt Unicode, không trim khoảng trắng và lỗi HPP | [BUG-API-03.md](BUG-API-03.md) |
| **BUG-API-04** | [#44](https://github.com/denny188/CSC13003-eshop/issues/44) | POST /api/cart | FR-07 (State Transition) | **High** | Human-Extended (AI missed duplicate-item merge state transition) | 1 | POST /api/cart không cộng dồn số lượng khi thêm trùng sản phẩm mà tạo dòng trùng lặp (vi phạm FR-07) | [BUG-API-04.md](BUG-API-04.md) |
| **BUG-API-05** | [#45](https://github.com/denny188/CSC13003-eshop/issues/45) | POST /api/cart | FR-07, FR-08, FR-15, OWASP API6 | **Critical** | AI (negative/string price: TC-CART-14/15) + Human-Extended (`TC-CART-41` price=1) & Human Audit (`TC-CART-13` price=0) | 4 | Price Tampering trên POST /api/cart — backend tin tưởng giá từ client (chấp nhận price = 1₫, 0₫, -100,000₫, 'free') | [BUG-API-05.md](BUG-API-05.md) |
| **BUG-API-06** | [#46](https://github.com/denny188/CSC13003-eshop/issues/46) | POST /api/cart | FR-06, FR-07, SEC-05 | **High** | AI (basic invalid id/qty) + Human-Extended (float 1.5, SQLi id '1 OR 1=1') | 11 | POST /api/cart thiếu kiểm tra hợp lệ cho id và quantity (chấp nhận id không tồn tại, âm, chuỗi SQLi, quantity <= 0 và số thập phân 1.5) | [BUG-API-06.md](BUG-API-06.md) |
| **BUG-API-07** | [#47](https://github.com/denny188/CSC13003-eshop/issues/47) | POST /api/cart | FR-07, SEC-04, SEC-06, OWASP API3/API8 | **High** | Human-Extended (Mass Assignment, empty {}) + AI (XSS, malformed JSON/Content-Type) | 7 | POST /api/cart đẩy trực tiếp req.body vào RAM gây Mass Assignment, Stored XSS, chấp nhận {} và text/plain, lỗi JSON trả HTML stack trace | [BUG-API-07.md](BUG-API-07.md) |
| **BUG-API-08** | [#48](https://github.com/denny188/CSC13003-eshop/issues/48) | POST /api/cart (đối chiếu POST /api/checkout) | FR-08, FR-07 (State Transition) | **Medium** | Human-Extended (100% AI missed post-checkout GET /api/cart verification) | 1 | Giỏ hàng không được xóa sau khi POST /api/checkout thành công (vi phạm FR-08 State Transition) | [BUG-API-08.md](BUG-API-08.md) |
| **BUG-API-09** | [#49](https://github.com/denny188/CSC13003-eshop/issues/49) | POST /api/admin/import-products | FR-12, FR-16, SEC-03, OWASP API5:2023 | **Critical** | Human-Extended (100% AI missed — AI only tested missing/invalid JWT, never non-admin valid JWT) | 1 | Lỗ hổng Leo thang Đặc quyền (Role Escalation — SEC-03): User thường gọi được POST /api/admin/import-products | [BUG-API-09.md](BUG-API-09.md) |
| **BUG-API-10** | [#50](https://github.com/denny188/CSC13003-eshop/issues/50) | POST /api/admin/import-products | FR-16 (All-or-Nothing Atomicity) | **High** | Human-Extended (100% AI missed mixed-batch rollback + DB post-condition check) | 2 | POST /api/admin/import-products thiếu giao dịch nguyên tử (Atomic Rollback) — batch hỗn hợp vẫn ghi một phần vào CSDL (vi phạm FR-16) | [BUG-API-10.md](BUG-API-10.md) |
| **BUG-API-11** | [#51](https://github.com/denny188/CSC13003-eshop/issues/51) | POST /api/admin/import-products | FR-15, FR-16 | **High** | AI (negative/string/null price, >255 name) + Human Audit/Extended (price=0, whitespace name, exact 256 BVA) | 6 | POST /api/admin/import-products không validate price (> 0, kiểu số) và name (khoảng trắng, vượt 255 ký tự) | [BUG-API-11.md](BUG-API-11.md) |
| **BUG-API-12** | [#52](https://github.com/denny188/CSC13003-eshop/issues/52) | POST /api/admin/import-products | FR-16, OWASP API8:2023 | **High** | Human-Extended (`TC-IMP-42` [null] crash) + AI/Human Audit (`TC-IMP-32`, `TC-IMP-33`) | 3 | Unhandled TypeError gây crash HTTP 500 & lộ Stack Trace đường dẫn máy chủ khi gửi {products:[null]}, text/plain hoặc malformed JSON | [BUG-API-12.md](BUG-API-12.md) |
| **BUG-API-13** | [#53](https://github.com/denny188/CSC13003-eshop/issues/53) | POST /api/admin/import-products | FR-15, FR-16, RFC 9110 §15.5.1 | **Medium** | Human-Extended (`TC-IMP-43`, `TC-IMP-44`) + Human Audit Fix (`TC-IMP-08`, `TC-IMP-09`) | 4 | POST /api/admin/import-products âm thầm ép category_id=0 thành 1, chấp nhận category_id=9999 không tồn tại và trả 200 OK khi inserted=0 | [BUG-API-13.md](BUG-API-13.md) |
| **BUG-API-14** | [#54](https://github.com/denny188/CSC13003-eshop/issues/54) | POST /api/admin/import-products | FR-16, SEC-04 | **Medium** | AI (Security Prompt — SEC-04) + Human Audit (chặn javascript: URI scheme) | 3 | Stored XSS trên POST /api/admin/import-products — lưu nguyên thẻ <script>, <img onerror> và URL javascript:alert(1) vào CSDL | [BUG-API-14.md](BUG-API-14.md) |

---

## Tổng kiểm đối chiếu số lượng TC FAIL

- **API 1 (`GET /api/products`):** `5 + 4 + 6 = 15` TC FAIL → 3 Bugs (`BUG-API-01..03`, Issues `#41..#43`)
- **API 2 (`POST /api/cart`):** `1 + 4 + 11 + 7 + 1 = 24` TC FAIL → 5 Bugs (`BUG-API-04..08`, Issues `#44..#48`)
- **API 3 (`POST /api/admin/import-products`):** `1 + 2 + 6 + 3 + 4 + 3 = 19` TC FAIL → 6 Bugs (`BUG-API-09..14`, Issues `#49..#54`)
- **Tổng cộng:** **58 / 58 TC FAIL** được ánh xạ 100% vào **14 lỗi thật đã xác minh**.

---

## Ảnh chụp Trang GitHub Issues (`label:HW06`)

![Danh sách 14 GitHub Issues HW06](../evidence/github-issues/gh-issues-hw06-list.png)

### Ví dụ Chi tiết GitHub Issue `#41` (`BUG-API-01`) kèm Ảnh Minh chứng

![Chi tiết Issue #41 trên GitHub](../evidence/github-issues/gh-issue-41-bug-api-01.png)
