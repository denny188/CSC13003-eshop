# API 1 — Bước 2: Kiểm định Test Case của AI (`GET /api/products` — Human Audit)

- **Endpoint:** `GET /api/products` (`FR-05`)
- **Người kiểm định:** Nguyễn Lê Hữu Điền (`23120233`)
- **Chuẩn viện dẫn:** ISTQB Foundation Level Syllabus v4.0 (§4.2–§4.3), OWASP API Security Top 10 (2023), RFC 3986 (URI), RFC 9110 (HTTP), EShop SRS (`README.md`).

---

## 1. Bảng Kiểm định Đầy đủ 38 Test Case AI Sinh

| TC ID | Verdict | Lý giải kiểm định (ISTQB / OWASP / RFC / Spec) | Chỉnh sửa của sinh viên (Student Fix) |
| :--- | :---: | :--- | :--- |
| `TC-PROD-01` | **VALID** | Đúng phân vùng mặc định không có query param (FR-05, ISTQB FL §4.2.1). | Chấp nhận nguyên bản. |
| `TC-PROD-02` | **VALID** | Đúng biên chuỗi rỗng `search=""` trả về toàn bộ danh sách. | Chấp nhận nguyên bản. |
| `TC-PROD-03` | **INVALID** | AI kỳ vọng `?search=%20%20%20` trả về `[]`, nhưng theo chuẩn chuẩn hóa đầu vào tìm kiếm (FR-05 & ISTQB FL §4.2), chuỗi chỉ gồm khoảng trắng sau khi `.trim()` phải tương đương chuỗi rỗng (trả toàn bộ sản phẩm ≥ 5), không được làm người dùng hiểu nhầm cửa hàng hết hàng. | Đổi Expected Result thành `200 OK`, trả về toàn bộ sản phẩm (`length >= 5`). |
| `TC-PROD-04` | **VALID** | Đúng phân vùng khớp chính xác tên sản phẩm seed. | Chấp nhận nguyên bản. |
| `TC-PROD-05` | **VALID** | Đúng phân vùng khớp chuỗi con (`Pro` khớp đúng 3 SP seed). | Chấp nhận nguyên bản. |
| `TC-PROD-06` | **VALID** | Đúng phân vùng không khớp trả về `[]` phục vụ Empty State (FR-05). | Chấp nhận nguyên bản. |
| `TC-PROD-07` | **VALID** | Đúng phân vùng không phân biệt chữ thường ASCII (`iphone`). | Chấp nhận nguyên bản. |
| `TC-PROD-08` | **VALID** | Đúng phân vùng không phân biệt chữ hoa ASCII (`MACBOOK`). | Chấp nhận nguyên bản. |
| `TC-PROD-09` | **VALID** | Đúng phân vùng tiếng Việt có dấu chữ thường (`Bàn phím`). | Chấp nhận nguyên bản. |
| `TC-PROD-10` | **VALID** | Đúng phân vùng chuỗi chữ số (`15`). | Chấp nhận nguyên bản. |
| `TC-PROD-11` | **INCOMPLETE** | AI không URL-encode ký tự `&` trong `!@$^&*()`. Theo **RFC 3986 §3.4**, `&` là dấu phân cách query parameter nên server chỉ nhận `!@$^` thay vì toàn bộ chuỗi. | URL-encode đầy đủ thành `?search=%21%40%24%5E%26%2A%28%29`. |
| `TC-PROD-12` | **VALID** | Đúng kiểm thử URL-encoded space `%20`. | Chấp nhận nguyên bản. |
| `TC-PROD-13` | **VALID** | Đúng biên độ dài lớn (500 ký tự, ISTQB FL §4.3) kiểm tra khả năng chịu tải không crash. | Chấp nhận nguyên bản. |
| `TC-PROD-14` | **VALID** | Đúng kiểm thử tham số dư thừa theo nguyên tắc độ bền giao diện (RFC 9110). | Chấp nhận nguyên bản. |
| `TC-PROD-15` | **VALID** | Đúng kiểm chứng trạng thái seed ban đầu làm mốc baseline. | Chấp nhận nguyên bản. |
| `TC-PROD-16` | **INCOMPLETE** | Bước setup `POST /api/products` của AI thiếu header `Authorization: Bearer {{adminToken}}` theo yêu cầu FR-12 (`POST/PUT/DELETE /api/products` dành cho Admin). | Bổ sung header `Authorization: Bearer {{adminToken}}` ở bước setup và lưu `stateProductId` vào biến môi trường. |
| `TC-PROD-17` | **INCOMPLETE** | Tương tự `TC-PROD-16`, bước setup `PUT /api/products/:id` thiếu Admin JWT và chưa nêu rõ giữ nguyên `price`/`category_id` hợp lệ. | Bổ sung `Authorization: Bearer {{adminToken}}` và payload đầy đủ khi gọi `PUT /api/products/{{stateProductId}}`. |
| `TC-PROD-18` | **VALID** | Xác minh đúng sự biến mất của tên cũ sau chuyển trạng thái Update. | Chấp nhận nguyên bản. |
| `TC-PROD-19` | **INCOMPLETE** | Bước cleanup `DELETE /api/products/:id` thiếu Admin JWT (FR-12) và chưa khẳng định trạng thái DB quay về 5 sản phẩm seed. | Bổ sung `Authorization: Bearer {{adminToken}}` và xác minh danh sách không còn `HW06_StateProd_Beta`. |
| `TC-PROD-20` | **VALID** | Đúng định nghĩa Idempotency của phương thức `GET` theo **RFC 9110 §9.2.2**. | Chấp nhận nguyên bản. |
| `TC-PROD-21` | **INCOMPLETE** | Trong truy vấn SQLite `WHERE name LIKE '%${search}%'`, payload `' OR '1'='1` tạo ra `LIKE '%' OR '1'='1%'` — biểu thức `'1'='1%'` thực chất là `FALSE` và kết quả chỉ khớp do vế `LIKE '%'` chứ chưa chứng minh điều kiện `OR` thực thi. | Đổi payload thành `NoMatch' OR '1'='1'--` để chứng minh vế `OR '1'='1'` thật sự phá vỡ điều kiện lọc không khớp (`SEC-05`). |
| `TC-PROD-22` | **VALID** | Payload `iPhone' OR 1=1--` chứng minh rõ ràng boolean bypass trên SQLite (`SEC-05`). | Chấp nhận nguyên bản. |
| `TC-PROD-23` | **INCOMPLETE** | Oracle của AI mơ hồ (`"400 hoặc 200"`) và thiếu kiểm tra `Content-Type: application/json`, không kiểm tra rò rỉ `SQLITE_ERROR` / HTML theo **OWASP API8:2023**. | Chuẩn hóa Oracle: `200 OK`, `Content-Type: application/json`, body `[]`, không chứa `SQLITE_ERROR` hay thẻ `<h1>`. |
| `TC-PROD-24` | **INVALID** | Payload `iPhone'--` tạo SQL `WHERE name LIKE '%iPhone'--%'`: do ký tự `%` phía sau bị comment, `'%iPhone'` không khớp với `'iPhone 15 Pro Max'` nên SUT có lỗ hổng SQLi vẫn trả về `[]` → **âm tính giả (False Negative)**! (ISTQB FL §4.2). | Thay payload thành `Max'--` (vì `'iPhone 15 Pro Max'` kết thúc bằng `Max`, SUT có lỗi SQLi trả về 1 bản ghi thay vì `[]`, bắt lỗi chính xác!). |
| `TC-PROD-25` | **INCOMPLETE** | AI thiếu kiểm tra `Content-Type: application/json` (tránh trả trang lỗi HTML 500) và thiếu lời gọi kiểm chứng bảng `products` vẫn còn nguyên sau tấn công. | Bổ sung assertion `200 OK`, `application/json`, `[]` và gửi truy vấn kiểm chứng `GET /api/products` vẫn có ≥ 5 SP. |
| `TC-PROD-26` | **VALID** | Đúng kiểm thử XSS cơ bản không có dấu nháy đơn (`SEC-04`). | Chấp nhận nguyên bản. |
| `TC-PROD-27` | **VALID** | Đúng đặc tả FR-05 (xem danh sách công khai không bắt buộc đăng nhập). | Chấp nhận nguyên bản. |
| `TC-PROD-28` | **VALID** | Đúng kiểm tra tính bền vững khi gửi token rác vào public API. | Chấp nhận nguyên bản. |
| `TC-PROD-29` | **VALID** | Đúng kiểm tra chống lộ dữ liệu nhạy cảm (`SEC-01`, OWASP API3:2023). | Chấp nhận nguyên bản. |
| `TC-PROD-30` | **INCOMPLETE** | Hai thiếu sót: (1) Trong SQLite, `''';` tạo `LIKE '%'''` — cặp `''` được SQLite hiểu là escape quote hợp lệ nên gây âm tính giả (`200 []`) thay vì kích hoạt lỗi cú pháp; (2) Thiếu assertion `Content-Type: application/json` và cấm `SQLITE_ERROR` / `<h1>Database Error</h1>` (OWASP API8:2023). | Đổi payload thành `' AND (` (chắc chắn kích hoạt lỗi cú pháp SQLite trên SUT chưa vá) và bổ sung kiểm tra `Content-Type: application/json`, không chứa `SQLITE_ERROR` hoặc `<h1>`. |
| `TC-PROD-31` | **VALID** | Đúng kiểm thử truy cập kèm User JWT hợp lệ. | Chấp nhận nguyên bản. |
| `TC-PROD-32` | **VALID** | Đúng kiểm thử truy cập kèm Admin JWT hợp lệ không thay đổi schema công khai. | Chấp nhận nguyên bản. |
| `TC-PROD-33` | **VALID** | Đúng kiểm tra `Content-Type: application/json` và kiểu mảng gốc (RFC 8259). | Chấp nhận nguyên bản. |
| `TC-PROD-34` | **INCOMPLETE** | Mô tả schema của AI chưa đặt `additionalProperties: false` và chưa có ràng buộc `price > 0` (chỉ kiểm tra kiểu `number`). | Bổ sung Ajv JSON Schema chặt với `additionalProperties: false`, `exclusiveMinimum: 0` cho `price`, `minimum: 1` cho `id` và `category_id`. |
| `TC-PROD-35` | **VALID** | Đúng kiểm tra schema mảng rỗng `[]` khi không có kết quả. | Chấp nhận nguyên bản. |
| `TC-PROD-36` | **VALID** | Rất tốt: đối chiếu nhất quán kiểu `price` giữa ID chẵn và lẻ. | Chấp nhận nguyên bản. |
| `TC-PROD-37` | **VALID** | Đúng yêu cầu kiểm tra header `X-Student-Id: 23120233` và ngưỡng hiệu năng. | Chấp nhận nguyên bản. |
| `TC-PROD-38` | **VALID** | Đúng kiểm thử từ khóa hợp pháp chứa dấu nháy đơn (`O'Reilly`) phải trả JSON hợp lệ, không vỡ 500 HTML. | Chấp nhận nguyên bản. |

---

## 2. Thống kê Kết quả Audit API 1

| Chỉ số | Số lượng | Tỷ lệ (%) |
| :--- | :---: | :---: |
| **Tổng số AI Test Cases kiểm định** | **38** | **100.0%** |
| **VALID** *(chấp nhận nguyên bản)* | **27** | **71.1%** |
| **INCOMPLETE** *(chấp nhận sau khi chỉnh sửa)* | **9** | **23.7%** |
| **INVALID** *(sai logic / âm tính giả — phải viết lại)* | **2** | **5.3%** |
