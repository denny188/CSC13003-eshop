# API 3 — Bước 2: Kiểm định Test Case của AI (`POST /api/admin/import-products` — Human Audit)

- **Endpoint:** `POST /api/admin/import-products` (`FR-16`, `FR-12`, `FR-15`)
- **Người kiểm định:** Nguyễn Lê Hữu Điền (`23120233`)
- **Chuẩn viện dẫn:** ISTQB FL v4.0 (§4.2–§4.4), OWASP API Security Top 10 (2023), RFC 9110 (HTTP), RFC 4180 (CSV), EShop SRS (`README.md`).

---

## 1. Bảng Kiểm định Đầy đủ 38 Test Case AI Sinh

| TC ID | Verdict | Lý giải kiểm định (ISTQB / OWASP / RFC / Spec) | Chỉnh sửa của sinh viên (Student Fix) |
| :--- | :---: | :--- | :--- |
| `TC-IMP-01` | **VALID** | Đúng kịch bản happy path 1 sản phẩm hợp lệ. | Chấp nhận nguyên bản. |
| `TC-IMP-02` | **VALID** | Đúng kịch bản happy path batch 3 sản phẩm. | Chấp nhận nguyên bản. |
| `TC-IMP-03` | **VALID** | Đúng phân vùng thiếu thuộc tính bắt buộc `products`. | Chấp nhận nguyên bản. |
| `TC-IMP-04` | **VALID** | Đúng phân vùng `products: null`. | Chấp nhận nguyên bản. |
| `TC-IMP-05` | **VALID** | Đúng phân vùng sai kiểu `products` (chuỗi). | Chấp nhận nguyên bản. |
| `TC-IMP-06` | **VALID** | Đúng phân vùng sai kiểu `products` (object thay vì array). | Chấp nhận nguyên bản. |
| `TC-IMP-07` | **VALID** | Đúng biên mảng rỗng `[]` (ISTQB FL §4.3). | Chấp nhận nguyên bản. |
| `TC-IMP-08` | **INVALID** | AI kỳ vọng `200 OK` với `inserted: 0` cho batch lỗi thiếu `name`. Vi phạm nghiêm trọng **FR-16** (*giao dịch nguyên tử all-or-nothing*) và **RFC 9110 §15.5.1**: yêu cầu đầu vào lỗi hoàn toàn phải trả `400 Bad Request`, không trả `200 OK` gây hiểu lầm thành công. | Sửa Expected Result thành `400 Bad Request`, `Content-Type: application/json`, `{error: string}`. |
| `TC-IMP-09` | **INVALID** | Tương tự `TC-IMP-08`: AI kỳ vọng `200 OK` khi `name = ""` — trái với FR-16 và RFC 9110 §15.5.1. | Sửa Expected Result thành `400 Bad Request`, `{error: string}`. |
| `TC-IMP-10` | **VALID** | Đúng giá trị biên dưới hợp lệ: `name` 1 ký tự (`"A"`) và `price = 1` (ISTQB FL §4.3). | Chấp nhận nguyên bản. |
| `TC-IMP-11` | **VALID** | Đúng giá trị biên trên hợp lệ: `name` đúng 255 ký tự (FR-15). | Chấp nhận nguyên bản. |
| `TC-IMP-12` | **VALID** | Đúng kiểm thử dữ liệu chứa dấu phẩy & dấu nháy kép chuẩn **RFC 4180** (FR-16). | Chấp nhận nguyên bản. |
| `TC-IMP-13` | **INCOMPLETE** | AI không xác định chính xác giá trị biên `max + 1` theo **ISTQB FL §4.3** (FR-15 quy định tối đa 255 ký tự → phải kiểm thử chính xác độ dài **256 ký tự**). | Chốt payload chính xác `name = "X".repeat(256)` và assertion `400 Bad Request`, `{error: string}`. |
| `TC-IMP-14` | **INVALID** | AI kỳ vọng `200 OK` cho `price = 0` — trực tiếp vi phạm **FR-15** (*"Giá: bắt buộc, phải là số dương (> 0)"*) và **FR-16** (*"`price` phải là số dương"*). | Sửa Expected Result thành `400 Bad Request`, `{error: string}`. |
| `TC-IMP-15` | **VALID** | Đúng phân vùng giá âm (`-5000`). | Chấp nhận nguyên bản. |
| `TC-IMP-16` | **VALID** | Đúng phân vùng giá sai kiểu chuỗi (`"abc"`). | Chấp nhận nguyên bản. |
| `TC-IMP-17` | **VALID** | Đúng phân vùng giá `null` / thiếu. | Chấp nhận nguyên bản. |
| `TC-IMP-18` | **VALID** | Đúng kiểm thử giá trị mặc định cho hai trường tùy chọn `description` và `imageUrl`. | Chấp nhận nguyên bản. |
| `TC-IMP-19` | **VALID** | Đúng phân vùng `category_id = 2` (tồn tại trong bảng `categories`). | Chấp nhận nguyên bản. |
| `TC-IMP-20` | **VALID** | Đúng thiết lập mốc đo `preImportCount` trước chuyển đổi trạng thái. | Chấp nhận nguyên bản. |
| `TC-IMP-21` | **VALID** | Đúng thực thi import batch 2 sản phẩm có tên duy nhất. | Chấp nhận nguyên bản. |
| `TC-IMP-22` | **INCOMPLETE** | AI chỉ kiểm tra yếu `length > 5` thay vì so sánh chính xác `currentCount === preImportCount + 2` và đối chiếu đúng `name` & `price` của từng bản ghi vừa chèn. | Sửa assertion: kiểm chứng `rows.length === Number(preImportCount) + 2` và tìm thấy cả `HW06_ImpBatch_01` lẫn `HW06_ImpBatch_02` đúng giá. |
| `TC-IMP-23` | **VALID** | Đúng xác minh persistence của `imageUrl` hợp lệ sau import. | Chấp nhận nguyên bản. |
| `TC-IMP-24` | **VALID** | Đúng kiểm thử batch lớn (15 items) kèm ngưỡng latency `< 2000ms`. | Chấp nhận nguyên bản. |
| `TC-IMP-25` | **VALID** | Đúng kiểm thử thiếu JWT (`401`, SEC-02). | Chấp nhận nguyên bản. |
| `TC-IMP-26` | **VALID** | Đúng kiểm thử JWT rác (`403`, SEC-02). | Chấp nhận nguyên bản. |
| `TC-IMP-27` | **VALID** | Đúng kiểm thử JWT giả chữ ký (`403`, RFC 7519). | Chấp nhận nguyên bản. |
| `TC-IMP-28` | **INCOMPLETE** | AI chỉ kiểm tra status `400` cho Stored XSS trong `name`, thiếu kiểm tra `Content-Type: application/json` và schema `{error: string}`. | Bổ sung assertion `400`, `application/json`, `{error: string}`. |
| `TC-IMP-29` | **VALID** | Đúng kiểm thử Stored XSS trong `description` (`SEC-04`). | Chấp nhận nguyên bản. |
| `TC-IMP-30` | **INCOMPLETE** | AI thiếu kiểm tra `Content-Type: application/json` và schema `{error: string}` khi từ chối `javascript:alert(1)` trong `imageUrl` (`SEC-04`). | Bổ sung kiểm tra `400`, `application/json`, `{error: string}` và chặn mọi URI scheme nguy hiểm (`javascript:`, `data:`). |
| `TC-IMP-31` | **INCOMPLETE** | AI giả định sai rằng mọi chuỗi chứa dấu nháy/SQL đều phải trả `400`. Theo **SEC-05** & **OWASP SQLi Prevention**, sử dụng Parameterized Query (`db.prepare`) cho phép lưu an toàn chuỗi literal (`200 OK`) miễn là SQL injection không thực thi và bảng `products` còn nguyên vẹn. | Cập nhật Oracle: `200 OK` (hoặc `400` an toàn), không lỗi `500`, và gửi `pm.sendRequest("GET /api/products")` xác minh bảng `products` vẫn nguyên vẹn (≥ 5 SP). |
| `TC-IMP-32` | **INCOMPLETE** | Chỉ kiểm tra `400` bỏ sót việc body-parser/Express trả lỗi `text/html` kèm full stack trace (OWASP API8:2023). | Bổ sung kiểm tra `Content-Type: application/json` và không chứa `<pre>` hay `SyntaxError`. |
| `TC-IMP-33` | **INCOMPLETE** | AI chưa kiểm soát kịch bản Express crash `500` (`TypeError: Cannot destructure property 'products' of 'req.body'`) khi gửi `Content-Type: text/plain`, cũng chưa chấp nhận `415` theo RFC 9110 §15.5.16. | Chuẩn hóa Oracle: status `400` hoặc `415`, `Content-Type: application/json`, `{error: string}` (tuyệt đối không `500` HTML). |
| `TC-IMP-34` | **INCOMPLETE** | Schema `200 OK` của AI chỉ kiểm tra kiểu `errors: array` và `inserted: number`, bỏ qua ràng buộc nghiệp vụ FR-16 rằng khi thành công `inserted === rows.length` và `errors.length === 0`. | Bổ sung Ajv schema chặt (`inserted >= 1`, `maxItems: 0` cho `errors` khi thành công) + `additionalProperties: false`. |
| `TC-IMP-35` | **VALID** | Đúng kiểm tra JSON Schema lỗi `400`. | Chấp nhận nguyên bản. |
| `TC-IMP-36` | **VALID** | Đúng kiểm tra JSON Schema lỗi `401`. | Chấp nhận nguyên bản. |
| `TC-IMP-37` | **VALID** | Đúng kiểm tra JSON Schema lỗi `403`. | Chấp nhận nguyên bản. |
| `TC-IMP-38` | **VALID** | Đúng kiểm tra header `X-Student-Id: 23120233` và đối chiếu schema bản ghi đã lưu qua `GET /api/products`. | Chấp nhận nguyên bản. |

---

## 2. Thống kê Kết quả Audit API 3

| Chỉ số | Số lượng | Tỷ lệ (%) |
| :--- | :---: | :---: |
| **Tổng số AI Test Cases kiểm định** | **38** | **100.0%** |
| **VALID** *(chấp nhận nguyên bản)* | **27** | **71.1%** |
| **INCOMPLETE** *(chấp nhận sau khi chỉnh sửa)* | **8** | **21.1%** |
| **INVALID** *(vi phạm FR-15 / FR-16 — phải sửa)* | **3** | **7.9%** |
