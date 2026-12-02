# API 2 — Bước 2: Kiểm định Test Case của AI (`POST /api/cart` — Human Audit)

- **Endpoint:** `POST /api/cart` (`FR-07`, đối chiếu `GET /api/cart`, `POST /api/checkout`)
- **Người kiểm định:** Nguyễn Lê Hữu Điền (`23120233`)
- **Chuẩn viện dẫn:** ISTQB FL v4.0 (§4.2–§4.4), OWASP API Security Top 10 (2023), RFC 9110 (HTTP), RFC 7519 (JWT), EShop SRS (`README.md`).

---

## 1. Bảng Kiểm định Đầy đủ 38 Test Case AI Sinh

| TC ID | Verdict | Lý giải kiểm định (ISTQB / OWASP / RFC / Spec) | Chỉnh sửa của sinh viên (Student Fix) |
| :--- | :---: | :--- | :--- |
| `TC-CART-01` | **VALID** | Đúng giá trị biên dưới hợp lệ `quantity = 1` (FR-06, ISTQB FL §4.3). | Chấp nhận nguyên bản. |
| `TC-CART-02` | **VALID** | Đúng phân vùng hợp lệ tiêu chuẩn (`quantity = 2`). | Chấp nhận nguyên bản. |
| `TC-CART-03` | **VALID** | Đúng phân vùng số lượng lớn hợp lệ (`quantity = 99`). | Chấp nhận nguyên bản. |
| `TC-CART-04` | **INCOMPLETE** | AI chỉ kỳ vọng `400 Bad Request` và không nêu schema lỗi; theo **RFC 9110 §15.5.5**, thực thể `id = 999999` không tồn tại trong DB chuẩn nhất là `404 Not Found` (hoặc `400`) kèm `{error: string}`. | Cập nhật Oracle: `404` (hoặc `400`) kèm `application/json` `{error: string}`. |
| `TC-CART-05` | **VALID** | Đúng biên dưới không hợp lệ `id = 0` (ISTQB FL §4.3). | Chấp nhận nguyên bản. |
| `TC-CART-06` | **VALID** | Đúng phân vùng âm `id = -1`. | Chấp nhận nguyên bản. |
| `TC-CART-07` | **VALID** | Đúng phân vùng sai kiểu dữ liệu (`id = "abc"`). | Chấp nhận nguyên bản. |
| `TC-CART-08` | **VALID** | Đúng kiểm thử thiếu trường bắt buộc `id`. | Chấp nhận nguyên bản. |
| `TC-CART-09` | **VALID** | Đúng giá trị biên dưới không hợp lệ `quantity = 0` (FR-06 yêu cầu tối thiểu 1). | Chấp nhận nguyên bản. |
| `TC-CART-10` | **VALID** | Đúng phân vùng `quantity` âm (`-5`). | Chấp nhận nguyên bản. |
| `TC-CART-11` | **VALID** | Đúng phân vùng `quantity` chuỗi không phải số (`"abc"`). | Chấp nhận nguyên bản. |
| `TC-CART-12` | **VALID** | Đúng kiểm thử thiếu trường bắt buộc `quantity`. | Chấp nhận nguyên bản. |
| `TC-CART-13` | **INVALID** | AI sai nghiệp vụ khi kỳ vọng `200 OK` cho `price = 0` của iPhone 30,000,000₫! Trực tiếp vi phạm **FR-15 (`price > 0`)**, **FR-08** và **OWASP API6:2023** (Business Logic Flaw — cho phép sửa giá về 0₫). | Sửa Expected Result thành `400 Bad Request`, `{"error": string}` (từ chối `price <= 0` hoặc lệch giá DB). |
| `TC-CART-14` | **VALID** | Đúng phân vùng `price` âm (`-100000`). | Chấp nhận nguyên bản. |
| `TC-CART-15` | **VALID** | Đúng phân vùng `price` sai kiểu chuỗi (`"free"`). | Chấp nhận nguyên bản. |
| `TC-CART-16` | **VALID** | Đúng phân vùng `name` rỗng (`""`). | Chấp nhận nguyên bản. |
| `TC-CART-17` | **INCOMPLETE** | AI chỉ mô tả mơ hồ `"chuỗi rất dài..."` mà không chỉ định giá trị biên chính xác theo **ISTQB FL §4.3** (`maxLength = 255` theo FR-15 → cần vượt biên `260` ký tự cụ thể). | Cụ thể hóa payload `name` dài đúng **260 ký tự** (`"A".repeat(260)`) và kiểm tra phản hồi `400` JSON `{error}`. |
| `TC-CART-18` | **VALID** | Đúng kiểm thử thêm sản phẩm danh mục phụ kiện hợp lệ. | Chấp nhận nguyên bản. |
| `TC-CART-19` | **INCOMPLETE** | AI dùng chung tài khoản `test@eshop.com` đã bị các test `TC-CART-01..18` đẩy dữ liệu vào giỏ → gây **Test Pollution (lệ thuộc thứ tự chạy)**, làm `TC-CART-19` sai lệch trạng thái ban đầu! (ISTQB FL §5.2). | Tạo riêng tài khoản sạch `cartStateToken` trong folder `00 - Setup & Auth` dành riêng cho chuỗi State Transition `TC-CART-19..24` & `TC-CART-40`. |
| `TC-CART-20` | **VALID** | Đúng chuyển đổi trạng thái `Empty → 1 Item`. | Chấp nhận (chạy trên `cartStateToken` cô lập). |
| `TC-CART-21` | **VALID** | Đúng xác minh trạng thái `1 Item` qua `GET /api/cart`. | Chấp nhận nguyên bản. |
| `TC-CART-22` | **VALID** | Đúng chuyển đổi trạng thái `1 Item → 2 Distinct Items`. | Chấp nhận nguyên bản. |
| `TC-CART-23` | **VALID** | Đúng xác minh trạng thái `2 Distinct Items`. | Chấp nhận nguyên bản. |
| `TC-CART-24` | **VALID** | Đúng kiểm thử luồng `POST /api/checkout` từ giỏ có hàng (FR-08). | Chấp nhận nguyên bản. |
| `TC-CART-25` | **VALID** | Đúng kiểm thử thiếu header `Authorization` (`401`, SEC-02). | Chấp nhận nguyên bản. |
| `TC-CART-26` | **VALID** | Đúng kiểm thử `Authorization: Bearer ` rỗng (`401`, SEC-02). | Chấp nhận nguyên bản. |
| `TC-CART-27` | **VALID** | Đúng kiểm thử JWT rác (`403`, SEC-02). | Chấp nhận nguyên bản. |
| `TC-CART-28` | **VALID** | Đúng kiểm thử JWT giả chữ ký (`403`, RFC 7519). | Chấp nhận nguyên bản. |
| `TC-CART-29` | **INCOMPLETE** | AI chỉ kiểm tra status `401` mà bỏ qua trường hợp server từ chối ở bước verify token (`403`) cũng như thiếu kiểm tra JSON schema `{error: string}`. | Chấp nhận từ chối xác thực (`401` hoặc `403`) kèm schema lỗi `{error: string}`. |
| `TC-CART-30` | **INCOMPLETE** | AI chỉ kiểm tra mã `400` khi gửi Stored XSS `<script>alert(1)</script>`, thiếu xác minh `Content-Type: application/json` và đảm bảo payload không bị lưu lại trong giỏ. | Bổ sung assertion `400`, `application/json`, `{error}` (từ chối trước khi ghi vào `userCarts`). |
| `TC-CART-31` | **INVALID** | AI chấp nhận `200 OK` cho SQLi payload vì giả định "lưu in-memory nên không sao" — bỏ qua yêu cầu kiểm tra kiểu dữ liệu nghiêm ngặt cho khóa `id` khi đối chiếu DB (`SEC-05` & Defense-in-Depth). | Sửa payload thành `{"id":"1 OR 1=1","name":"iPhone 15 Pro Max","price":30000000,"quantity":1}` và yêu cầu hệ thống từ chối `400 Bad Request` `{error}`. |
| `TC-CART-32` | **INCOMPLETE** | Với malformed JSON, Express/body-parser mặc định trả `400` nhưng ở dạng `text/html` lộ nguyên stack trace! Kiểm tra duy nhất status `400` của AI sẽ **bỏ lọt lỗ hổng Information Disclosure** (OWASP API8:2023). | Bổ sung assertion `Content-Type: application/json` và không chứa `<pre>` hay `SyntaxError` stack trace. |
| `TC-CART-33` | **INCOMPLETE** | Theo **RFC 9110 §15.5.16**, gửi `Content-Type: text/plain` tới JSON API có thể trả `415 Unsupported Media Type` hoặc `400 Bad Request` dạng JSON. | Cập nhật Oracle: status `400` hoặc `415`, `Content-Type: application/json`, `{error: string}` (từ chối, không lưu `undefined` vào giỏ). |
| `TC-CART-34` | **VALID** | Đúng kiểm tra schema thành công `{message: string}` bằng Ajv. | Chấp nhận nguyên bản. |
| `TC-CART-35` | **INCOMPLETE** | AI gọi `GET /api/cart` trên user đã bị test negative làm bẩn và thiếu `additionalProperties: false` trong schema. | Chạy trên user sạch `cartValidToken` (chỉ chứa item hợp lệ từ `TC-CART-01..03, 18`) và kiểm tra chặt `additionalProperties: false`. |
| `TC-CART-36` | **VALID** | Đúng kiểm tra schema lỗi `401` (`{error: string}`). | Chấp nhận nguyên bản. |
| `TC-CART-37` | **VALID** | Đúng kiểm tra schema lỗi `403` (`{error: string}`). | Chấp nhận nguyên bản. |
| `TC-CART-38` | **VALID** | Đúng kiểm tra header `X-Student-Id: 23120233` và độ trễ `< 1000ms`. | Chấp nhận nguyên bản. |

---

## 2. Thống kê Kết quả Audit API 2

| Chỉ số | Số lượng | Tỷ lệ (%) |
| :--- | :---: | :---: |
| **Tổng số AI Test Cases kiểm định** | **38** | **100.0%** |
| **VALID** *(chấp nhận nguyên bản)* | **28** | **73.7%** |
| **INCOMPLETE** *(chấp nhận sau khi chỉnh sửa)* | **8** | **21.1%** |
| **INVALID** *(sai nghiệp vụ / bỏ qua phòng thủ — phải sửa)* | **2** | **5.3%** |
