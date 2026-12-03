# Human Audit — Đặc tả OpenAPI 3.0.3 (`eshop-openapi.yaml`)

- **Tài liệu nguồn:** `api_specification.md` (v2.0) & `README.md` (EShop SRS v2.0)
- **Tài liệu được kiểm định:** `HW06/openapi/eshop-openapi.yaml`
- **Người kiểm định:** Nguyễn Lê Hữu Điền (`23120233`)
- **Ngày thực hiện:** 02/12/2026

---

## 1. Mục tiêu Kiểm định (Audit Objective)

Theo §14 đề bài HW06 (*"Optionally, the API specification converted to OpenAPI (`.yaml`/`.json`); if AI-generated, audit it as well"*), quá trình chuyển đổi `api_specification.md` sang chuẩn **OpenAPI 3.0.3** được thực hiện với sự hỗ trợ của AI và sau đó được kiểm định chặt chẽ bởi sinh viên bằng cách đối chiếu chéo 3 nguồn:
1. `api_specification.md` (đặc tả endpoint ngắn gọn)
2. `README.md` (đặc tả yêu cầu nghiệp vụ `FR-01`..`FR-19` và bảo mật `SEC-01`..`SEC-07`)
3. Chuẩn kỹ thuật **OpenAPI Specification 3.0.3**, **RFC 9110** (HTTP Semantics), **RFC 8259** (JSON), và **OWASP API Security Top 10 (2023)**.

---

## 2. Kết quả Kiểm định Chi tiết (AI Draft vs. Human Audit Fix)

| # | Hạng mục kiểm định | Phản hồi ban đầu của AI | Verdict | Lý giải kỹ thuật (Spec / Standard) | Chỉnh sửa của sinh viên trong `eshop-openapi.yaml` |
| :-: | :--- | :--- | :---: | :--- | :--- |
| 1 | **Error Response Schemas (`400/401/403/404/500`)** | Chỉ mô tả phản hồi `200 OK` theo đúng ví dụ trong `api_specification.md`, bỏ trống toàn bộ mã lỗi `4xx/5xx`. | **INCOMPLETE** | Theo **RFC 9110 §15** và **ISTQB FL §4.2**, mọi API cần định nghĩa rõ tập trạng thái lỗi JSON để thiết kế negative test và kiểm tra schema lỗi (`Content-Type: application/json`, không trả HTML stack trace). | Bổ sung schema `ErrorResponse` (`{error: string}`) và gắn mã `400`, `401`, `403`, `404`, `500` tường minh cho toàn bộ 3 API mục tiêu và các endpoint auth/admin. |
| 2 | **Ràng buộc giá trị (`price > 0`, `quantity >= 1`, `name <= 255`)** | Khai báo `price: {type: number}`, `quantity: {type: integer}`, `name: {type: string}` mà không có `exclusiveMinimum` / `minimum` / `maxLength`. | **INCOMPLETE** | `api_specification.md` chỉ đưa JSON mẫu, nhưng SRS `README.md` (FR-06, FR-15, FR-16) quy định rõ `price > 0`, `quantity >= 1`, `name <= 255`. Thiếu các ràng buộc này khiến AI bỏ sót Boundary Value Analysis (ISTQB FL §4.3). | Thêm `minimum: 0` kèm `exclusiveMinimum: true` (đúng cú pháp OpenAPI 3.0.3) cho `price` & `discount_value`, `minimum: 1` cho `quantity`/`id`/`category_id`, `minLength: 1` và `maxLength: 255` cho `name`, và `additionalProperties: false` chống Mass Assignment. |
| 3 | **Phân quyền Admin (`role = 'admin'`)** | Chỉ gán `security: [bearerAuth: []]` giống hệt user thường cho nhóm `/api/admin/*` và `POST/PUT/DELETE /api/products`. | **INVALID** | Vi phạm **FR-12** & **SEC-03** (OWASP API5:2023 Broken Function Level Authorization): chỉ kiểm tra sự tồn tại của JWT là không đủ, bắt buộc kiểm tra `role = 'admin'`. | Thêm vendor extension `x-required-role: admin`, mô tả rõ ràng trong `description` và phân biệt phản hồi `401` (thiếu token) với `403` (token hợp lệ nhưng không phải admin). |
| 4 | **Endpoint ẩn không có trong `api_specification.md`** | AI chỉ dịch các endpoint có trong `api_specification.md`, bỏ qua `POST /api/coupon-usage`. | **INCOMPLETE** | Đối chiếu thực tế hệ thống (`backend/server.js:444`) tồn tại endpoint `POST /api/coupon-usage` phục vụ điều kiện C5 của FR-09 nhưng tài liệu gốc bị thiếu (Shadow API — OWASP API9:2023). | Bổ sung path `/api/coupon-usage` kèm chú thích `[Undocumented in api_specification.md]` để tài liệu phản ánh trung thực bề mặt tấn công (attack surface). |
| 5 | **Header `X-Student-Id` bắt buộc của HW06** | Không đưa header `X-Student-Id` vào `components.parameters`. | **INCOMPLETE** | Đề bài HW06 §6.4 & §11 yêu cầu mọi request mang header `X-Student-Id: 23120233` nhằm xác thực dấu vết thực thi. | Định nghĩa reusable parameter `StudentIdHeader` (`required: true`, `example: "23120233"`) và gắn vào tất cả operations. |
| 6 | **Mô tả tính nguyên tử `POST /api/admin/import-products`** | Mô tả phản hồi `200 OK` chứa đồng thời `inserted` và `errors` cho partial import. | **INVALID** | Trái với **FR-16** trong SRS: *"Nếu có lỗi ở bất kỳ dòng nào, toàn bộ import phải được rollback (giao dịch nguyên tử — all-or-nothing)."* | Cập nhật mô tả `POST /api/admin/import-products`: `200 OK` chỉ dành cho batch hợp lệ 100% (`errors: []`); mọi batch có lỗi phải rollback và trả `400 Bad Request`. |
| 7 | **Mâu thuẫn kiểu dữ liệu `price` và `resetToken`** | Ghi nhận `resetToken` là 6 chữ số theo mẫu `123456` và `price` là `number`, không ghi chú sai lệch tiềm ẩn ở SUT. | **VALID** *(với lưu ý audit)* | SRS FR-03 quy định OTP 6 chữ số và FR-05/06 quy định giá là số. Tuy nhiên kiểm tra thực tế cho thấy SUT sinh OTP 4 chữ số (`1000..9999`) và `GET /api/products/:id` ép `price` sang `string` khi `id % 2 === 0`. | Giữ nguyên chuẩn đặc tả đúng trong OpenAPI (`pattern: "^[0-9]{6}$"`, `price: number`) để làm oracle phát hiện lỗi, đồng thời ghi chú sai lệch tại báo cáo audit này. |
| 8 | **Độ bao phủ cú pháp OpenAPI 3.0.3** | Cấu trúc YAML hợp lệ, phân nhóm tags logic theo 7 phân hệ. | **VALID** | Tuân thủ chuẩn OpenAPI 3.0.3 (`openapi`, `info`, `servers`, `components`, `paths`). | Chấp nhận khung cấu trúc chính và kiểm chứng cú pháp bằng parser YAML tự động. |

---

## 3. Tổng hợp Audit OpenAPI

- **Tổng hạng mục kiểm định:** 8
- **VALID:** 2 (25.0%)
- **INCOMPLETE:** 4 (50.0%)
- **INVALID:** 2 (25.0%)
- **Bài học rút ra:** Đặc tả nguồn `api_specification.md` mang tính tóm lược (chỉ liệt kê happy-path request/response), vì vậy nếu giao AI tự chuyển đổi sang OpenAPI mà không đối chiếu với SRS (`README.md`) và OWASP API Top 10, bản OpenAPI sinh ra sẽ thiếu toàn bộ ràng buộc biên, mã lỗi `4xx/5xx`, yêu cầu phân quyền `role = admin`, và tính nguyên tử giao dịch — làm suy yếu chất lượng các bước sinh test case tiếp theo.
