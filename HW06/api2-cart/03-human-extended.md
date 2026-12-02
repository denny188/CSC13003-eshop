# API 2 — Bước 3: Bổ sung Test Case Nâng cao của Sinh viên (`POST /api/cart` — Human Extended)

- **Endpoint:** `POST /api/cart` (`FR-07`, đối chiếu `GET /api/cart` & `POST /api/checkout`)
- **Người thiết kế:** Nguyễn Lê Hữu Điền (`23120233`)
- **Số Test Case bổ sung:** **7** (`TC-CART-39` → `TC-CART-45`, vượt ngưỡng tối thiểu ≥ 5 của §6.3)
- **Tổng quy mô cuối cùng API 2:** `38 (AI sau audit) + 7 (Human-Extended) = 45 Test Cases`

---

## 1. Danh sách 7 Test Case Bổ sung

| TC ID | Danh mục | Kịch bản & Dữ liệu đầu vào | Expected Result (Oracle theo Đặc tả) | Lỗi thực tế phát hiện |
| :--- | :---: | :--- | :--- | :---: |
| `TC-CART-39` | State Transition (`FR-07`) | **Cộng dồn sản phẩm trùng `id` (Duplicate Item Merge):** Trên tài khoản sạch `cartMergeToken`, gọi `POST /api/cart` thêm `id: 1, qty: 1`, sau đó gọi tiếp `POST /api/cart` thêm `id: 1, qty: 2`, rồi kiểm tra `GET /api/cart`. | `GET /api/cart` trả về **đúng 1 dòng** sản phẩm `id: 1` với **`quantity === 3`** (không tạo 2 dòng trùng lặp theo FR-07). | `BUG-API-04` *(High)* |
| `TC-CART-40` | State Transition (`FR-08`) | **Xóa giỏ hàng sau khi Checkout thành công:** Ngay sau `TC-CART-24` (`POST /api/checkout` thành công trên `cartStateToken`), gọi `GET /api/cart`. | `200 OK`, giỏ hàng phải rỗng `[]` (theo FR-08: *"Sau thanh toán thành công, giỏ hàng được xóa"*). | `BUG-API-08` *(Medium)* |
| `TC-CART-41` | Security / Business Logic (`OWASP API6`) | **Price Tampering (Giả mạo đơn giá):** Gửi đúng `id: 1` (`iPhone 15 Pro Max`, giá gốc DB `30,000,000₫`) nhưng sửa body thành `"price": 1`. | `400 Bad Request`, `{"error": string}` — backend phải đối chiếu giá thật từ bảng `products`, từ chối đơn giá giả mạo từ client. | `BUG-API-05` *(Critical)* |
| `TC-CART-42` | Domain / BVA (`FR-06`) | **Số lượng số thập phân (Float Quantity Bypass):** Gửi `{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1.5}`. | `400 Bad Request`, `{"error": string}` (FR-06 yêu cầu số lượng là **số nguyên dương** `Number.isInteger`). | `BUG-API-06` *(High)* |
| `TC-CART-43` | Security (`SEC-06` / OWASP API3) | **Mass Assignment & Arbitrary Field Injection:** Gửi `{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1,"discount":100,"role":"admin"}`. | `400 Bad Request`, `{"error": string}` — không chấp nhận trường lạ ngoài schema (`additionalProperties: false`), không đẩy thẳng `req.body` vào bộ nhớ. | `BUG-API-07` *(High)* |
| `TC-CART-44` | Security (`SEC-02` / Isolation) | **Cách ly giỏ hàng giữa 2 tài khoản (Cross-User Cart Isolation):** User A (`cartIsoAToken`) thêm SP `id: 5` vào giỏ; sau đó User B (`cartIsoBToken`) gọi `GET /api/cart`. | `200 OK`, giỏ hàng của User B phải là `[]`, tuyệt đối không nhìn thấy hay đọc nhầm dữ liệu giỏ của User A. | *(PASS — xác minh cách ly)* |
| `TC-CART-45` | Domain / Robustness (`RFC 8259`) | **Payload JSON rỗng `{}`:** Gửi `{}` với JWT hợp lệ tới `POST /api/cart`. | `400 Bad Request`, `{"error": string}` — từ chối object rỗng thay vì đẩy `{}` vào `userCarts`. | `BUG-API-07` *(High)* |

---

## 2. Phân tích Nguyên nhân AI Bỏ sót (Why AI Missed These Cases — §6.3)

1. **Tư duy đơn yêu cầu (*Single-Request Tunnel Vision*) — `TC-CART-39`, `TC-CART-40`, `TC-CART-44`:**
   - Khi sinh test cho `POST /api/cart`, AI tập trung kiểm tra từng request đơn lẻ mà bỏ qua mối liên hệ **đa bước (multi-step statefulness)** giữa các endpoint:
     - AI kiểm tra thêm 2 sản phẩm *khác nhau* (`id: 1` và `id: 2`), nhưng quên kịch bản thêm **2 lần cùng một sản phẩm** (`id: 1` rồi lại `id: 1`) để đối chiếu quy tắc gộp dòng của FR-07 (`BUG-API-04`).
     - AI gọi `POST /api/checkout` thấy trả `200 OK` là dừng lại, quên gọi tiếp `GET /api/cart` để xác nhận giỏ hàng đã được dọn sạch theo FR-08 (`BUG-API-08`).
     - AI không tạo 2 phiên đăng nhập song song (User A & User B) để kiểm chứng tính cách ly dữ liệu đa người dùng.
2. **Mù ngữ cảnh đối chiếu chéo CSDL (*Cross-Entity Business Logic Blindness*) — `TC-CART-41`:**
   - `api_specification.md` liệt kê `price` là một trường nằm trong body của `POST /api/cart`. AI mặc nhiên coi `price > 0` (ví dụ `price: 1`) là hợp lệ theo kiểu dữ liệu mà không nhận ra lỗ hổng **Price Tampering** nghiêm trọng (client tự đặt giá 1₫ cho iPhone 30 triệu đồng nếu server không đối chiếu bảng `products`).
3. **Thiên lệch kiểu số JS & Mass Assignment (*Type & Payload Strictness*) — `TC-CART-42`, `TC-CART-43`, `TC-CART-45`:**
   - Trong JavaScript/JSON không tách biệt `int` và `float` (`typeof 1.5 === "number"`), nên AI thường chỉ test số âm/0/chuỗi mà quên số thập phân `1.5`. Đồng thời AI hiếm khi thử chèn trường dư thừa (`discount: 100`, `role: "admin"`) hay body rỗng `{}` để phát hiện antipattern `userCarts[userId].push(req.body)` không lọc trường.
