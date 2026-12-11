import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HW04_DIR = path.resolve(__dirname, '..');
const BUGS_DIR = path.join(HW04_DIR, 'bugs');
const MANIFEST_PATH = path.join(HW04_DIR, 'evidence', 'failures', 'evidence-manifest.json');
const REPO_URL = 'https://github.com/denny188/CSC13003-eshop';
const RAW_BASE = 'https://raw.githubusercontent.com/denny188/CSC13003-eshop/hw04-23120233/HW04/evidence/failures';

fs.mkdirSync(BUGS_DIR, { recursive: true });

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const manifestById = new Map(manifest.items.map((i) => [i.bugId, i]));

const BUGS = [
  {
    id: 'BUG-HW04-FR03-01',
    feature: 'FR-03 (Pool A — Quên mật khẩu)',
    title: 'Mã OTP đặt lại mật khẩu chỉ sinh 4 chữ số thay vì 6 chữ số theo FR-03 & SEC-07',
    severity: 'High',
    priority: 'P1',
    srsRef: 'FR-03, SEC-07',
    hw02Issue: 1,
    failingTcs: ['FR03-TC07'],
    sutLocation: '`backend/server.js:72` & `frontend-web/src/pages/ForgotPassword.jsx:69`',
    steps: [
      'Mở `http://localhost:5173/forgot-password`.',
      'Nhập email tài khoản đã đăng ký hợp lệ và bấm **"Lấy mã OTP"**.',
      'Quan sát banner xanh hiển thị mã OTP và nhãn ô nhập OTP ở Bước 2.',
    ],
    expected: 'Hệ thống sinh mã OTP ngẫu nhiên gồm **đúng 6 chữ số** (`/^\\d{6}$/`) theo FR-03 & SEC-07.',
    actual: 'Backend sinh `Math.floor(1000 + Math.random() * 9000)` (chỉ **4 chữ số**, không gian 9.000 mã) và UI ghi cứng `"Mã OTP (4 số)"`.',
    fix: 'Đổi sinh OTP sang `crypto.randomInt(100000, 1000000).toString()`, bổ sung cột `reset_token_expires` (ví dụ 5 phút) và cập nhật nhãn UI sang 6 chữ số.',
  },
  {
    id: 'BUG-HW04-FR03-02',
    feature: 'FR-03 (Pool A — Quên mật khẩu)',
    title: 'Trường nhập Email tại /forgot-password dùng type="text" thay vì type="email", bỏ qua HTML5 format validation',
    severity: 'Medium',
    priority: 'P2',
    srsRef: 'FR-02, FR-03, FR-22',
    hw02Issue: 2,
    failingTcs: ['FR03-TC02', 'FR03-TC04'],
    sutLocation: '`frontend-web/src/pages/ForgotPassword.jsx:50`',
    steps: [
      'Mở `http://localhost:5173/forgot-password`.',
      'Kiểm tra thuộc tính `type` của ô nhập Email hoặc nhập chuỗi sai định dạng `"invalid-email-no-at"` rồi bấm **"Lấy mã OTP"**.',
    ],
    expected: 'Ô nhập Email phải có `type="email"` để trình duyệt kích hoạt `validity.typeMismatch` và chặn submit chuỗi thiếu `@` / domain trước khi gọi API.',
    actual: 'Thẻ `<input>` khai báo `type="text"`, khiến `validity.typeMismatch === false` và gửi thẳng chuỗi rác lên `POST /api/forgot-password`.',
    fix: 'Đổi `<input type="text" ... />` thành `<input type="email" id="forgot-email" ... required />` và gắn `<label htmlFor="forgot-email">`.',
  },
  {
    id: 'BUG-HW04-FR03-03',
    feature: 'FR-03 (Pool A — Quên mật khẩu)',
    title: 'Form Quên mật khẩu 2 bước thiếu Step Indicator ("Bước 1/2", "Bước 2/2") và thiếu nút "Quay lại đăng nhập" ở Bước 1',
    severity: 'Medium',
    priority: 'P2',
    srsRef: 'FR-03, FR-22',
    hw02Issue: 3,
    failingTcs: ['FR03-TC01', 'FR03-TC08'],
    sutLocation: '`frontend-web/src/pages/ForgotPassword.jsx:41-98`',
    steps: [
      'Mở `http://localhost:5173/forgot-password` (Bước 1).',
      'Kiểm tra chỉ báo bước (`Bước 1 / 2`) và liên kết/nút `Quay lại đăng nhập`.',
      'Nhập email hợp lệ chuyển sang Bước 2 và kiểm tra chỉ báo `Bước 2 / 2`.',
    ],
    expected: 'Cả 2 bước đều hiển thị Step Indicator rõ ràng (`Bước 1 / 2`, `Bước 2 / 2`) và Bước 1 có nút/link `"Quay lại đăng nhập"` dẫn về `/login`.',
    actual: 'Không tồn tại bất kỳ chỉ báo bước nào ở cả Bước 1 và Bước 2; Bước 1 không có nút quay về `/login` (thậm chí `Link` đã được import ở dòng 3 nhưng không dùng).',
    fix: 'Thêm thanh Step Indicator `Bước {step} / 2` ngay dưới tiêu đề và thêm `<Link to="/login">Quay lại đăng nhập</Link>` ở Bước 1.',
  },
  {
    id: 'BUG-HW04-FR03-04',
    feature: 'FR-03 (Pool A — Quên mật khẩu)',
    title: 'Bước 2 Quên mật khẩu thiếu trường "Xác nhận mật khẩu mới" theo đặc tả FR-03',
    severity: 'High',
    priority: 'P1',
    srsRef: 'FR-03, FR-01',
    hw02Issue: 7,
    failingTcs: ['FR03-TC08'],
    sutLocation: '`frontend-web/src/pages/ForgotPassword.jsx:63-96`',
    steps: [
      'Mở `/forgot-password`, nhập email hợp lệ và bấm **"Lấy mã OTP"** để sang Bước 2.',
      'Kiểm tra các trường nhập liệu trong form Bước 2.',
    ],
    expected: 'Bước 2 phải có đủ 3 trường: **Mã OTP**, **Mật khẩu mới**, và **Xác nhận mật khẩu mới**, đồng thời từ chối nếu 2 trường mật khẩu không khớp.',
    actual: 'Form Bước 2 chỉ có đúng 2 ô nhập (`Mã OTP` và `Mật khẩu mới`), thiếu hoàn toàn ô xác nhận mật khẩu khiến người dùng dễ gõ nhầm mật khẩu mới.',
    fix: 'Bổ sung state `confirmPassword`, input `type="password"` có nhãn `Xác nhận mật khẩu mới *`, và kiểm tra `newPassword !== confirmPassword` trước khi gọi API.',
  },
  {
    id: 'BUG-HW04-FR03-05',
    feature: 'FR-03 (Pool A — Quên mật khẩu)',
    title: 'Regex kiểm tra mật khẩu mạnh viết sai ((?=.*\\s) đòi khoảng trắng, từ chối ký tự đặc biệt !@$%*?&), chặn mọi mật khẩu chuẩn FR-01',
    severity: 'Critical',
    priority: 'P0',
    srsRef: 'FR-01, FR-03',
    hw02Issue: 6,
    failingTcs: ['FR03-TC09'],
    sutLocation: '`frontend-web/src/pages/ForgotPassword.jsx:26`',
    steps: [
      'Mở `/forgot-password`, yêu cầu OTP hợp lệ cho tài khoản đã đăng ký.',
      'Tại Bước 2, nhập đúng mã OTP và mật khẩu mạnh chuẩn FR-01: `NewPass1!`.',
      'Bấm **"Đặt lại mật khẩu"**.',
    ],
    expected: 'Hệ thống chấp nhận mật khẩu mạnh `NewPass1!`, hiển thị `"Đổi mật khẩu thành công!"` và điều hướng về `/login`.',
    actual: 'Hệ thống chặn bằng hộp thoại `alert("Mật khẩu quá yếu! Phải dài tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, số và KÝ TỰ ĐẶC BIỆT.")` vì regex gốc `/^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*\\s)[A-Za-z\\d\\s]{8,}$/` bắt buộc khoảng trắng (`\\s`) và loại trừ ký tự đặc biệt!',
    fix: 'Sửa regex client (và bổ sung validate tương đương ở `backend/server.js`) thành `/^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$/`.',
  },
  {
    id: 'BUG-HW04-FR10-01',
    feature: 'FR-10 (Pool B — Trạng thái Đơn hàng)',
    title: 'Khách hàng vẫn thấy nút "Hủy đơn" và tự hủy được đơn hàng khi đang ở trạng thái shipping ("Đang giao")',
    severity: 'High',
    priority: 'P1',
    srsRef: 'FR-10',
    hw02Issue: 8,
    failingTcs: ['FR10-TC09'],
    sutLocation: '`frontend-web/src/pages/Profile.jsx:200` & `backend/server.js:329`',
    steps: [
      'Tạo đơn hàng mới của User và dùng Admin chuyển đơn sang trạng thái `shipping` (`Đang giao`).',
      'Đăng nhập bằng tài khoản User trên `http://localhost:5173`, vào `/profile`.',
      'Quan sát cột **Thao tác** của đơn đang ở trạng thái `"Đang giao"`.',
    ],
    expected: 'Theo sơ đồ State Machine FR-10, khi đơn ở `shipping`, User **không được phép tự hủy** — nút `"Hủy đơn"` phải ẩn và API `PUT /api/orders/:id/cancel` phải trả `400`.',
    actual: 'Nút đỏ `"Hủy đơn"` vẫn hiển thị rõ ràng trên dòng đơn `"Đang giao"` (`o.status !== "delivered" && o.status !== "canceled"`), và bấm vào sẽ hủy đơn thành công!',
    fix: 'Sửa điều kiện hiển thị tại `Profile.jsx:200` thành `(o.status === "pending" || o.status === "confirmed")` và sửa kiểm tra tại `backend/server.js:329` thành `if (order.status !== "pending" && order.status !== "confirmed") return res.status(400)...`.',
  },
  {
    id: 'BUG-HW04-FR10-02',
    feature: 'FR-10 (Pool B — Trạng thái Đơn hàng)',
    title: 'Web Admin hiển thị nút "Đánh dấu Đã giao" trên trạng thái kết thúc canceled và cho phép chuyển canceled -> delivered',
    severity: 'Critical',
    priority: 'P0',
    srsRef: 'FR-10, FR-18',
    hw02Issue: 9,
    failingTcs: ['FR10-TC10'],
    sutLocation: '`frontend-admin/src/App.jsx:862-869` & `backend/server.js:550-551`',
    steps: [
      'Tạo đơn hàng mới và hủy đơn để đưa về trạng thái kết thúc `canceled` (`Đã hủy`).',
      'Đăng nhập Web Admin (`http://localhost:5174`), mở tab **Đơn hàng**.',
      'Quan sát cột **Hành động** của đơn đang ở trạng thái `"Đã hủy"`.',
    ],
    expected: 'Trạng thái `canceled` là **trạng thái kết thúc (Final State)** — không có bất kỳ nút chuyển đổi trạng thái nào trên UI và backend phải từ chối mọi chuyển đổi tiếp theo.',
    actual: 'Web Admin vẫn render nút xanh `"Đánh dấu Đã giao"` gọi `updateOrderStatus(o.id, "delivered")` và `server.js:550` có nhánh cố ý `if (currentStatus === "canceled" && status === "delivered") isValidTransition = true;`.',
    fix: 'Xóa khối `o.status === "canceled"` trong `frontend-admin/src/App.jsx:862-869` và xóa dòng `server.js:550-551` trên backend.',
  },
  {
    id: 'BUG-HW04-FR10-03',
    feature: 'FR-10 (Pool B — Trạng thái Đơn hàng / FR-18)',
    title: 'Stored XSS nghiêm trọng trên bảng Quản lý Đơn hàng Admin do dùng dangerouslySetInnerHTML cho cột Địa chỉ',
    severity: 'Critical',
    priority: 'P0',
    srsRef: 'FR-18, SEC-04',
    hw02Issue: null,
    failingTcs: ['FR10-TC15'],
    sutLocation: '`frontend-admin/src/App.jsx:799-804`',
    steps: [
      'Đặt một đơn hàng với địa chỉ giao hàng chứa payload HTML/XSS: `<img src=x data-hw04-xss="1" onerror="window.__hw04OrderXss=1">123 Safe St`.',
      'Đăng nhập Web Admin (`http://localhost:5174`) và mở tab **Đơn hàng**.',
      'Kiểm tra DOM trong cột **Địa chỉ** của đơn hàng vừa tạo.',
    ],
    expected: 'Địa chỉ giao hàng phải được escape dạng văn bản thuần (text node), không chèn phần tử `<img>` hay thực thi JavaScript (`SEC-04`, `FR-18`).',
    actual: '`App.jsx:801` dùng `dangerouslySetInnerHTML={{ __html: o.shipping_address }}`, làm trình duyệt render trực tiếp phần tử `<img>` độc hại và thực thi handler `onerror` dưới ngữ cảnh phiên đăng nhập của Admin (có nguy cơ đánh cắp `localStorage.adminToken`)!',
    fix: 'Thay `dangerouslySetInnerHTML` bằng JSX text escaping chuẩn của React: `<td className="p-3 font-mono text-sm">{o.shipping_address || "Chưa cập nhật"}</td>`.',
  },
  {
    id: 'BUG-HW04-FR15-01',
    feature: 'FR-15 (Pool C — Quản lý Sản phẩm)',
    title: 'Web Admin & Backend chấp nhận tạo sản phẩm với tên dài 256 ký tự (vượt giới hạn 255 ký tự của FR-15)',
    severity: 'Medium',
    priority: 'P2',
    srsRef: 'FR-15',
    hw02Issue: 17,
    failingTcs: ['FR15-TC04'],
    sutLocation: '`frontend-admin/src/App.jsx:491-499` & `backend/server.js:167-177`',
    steps: [
      'Đăng nhập Web Admin (`http://localhost:5174`), vào tab **Sản phẩm**.',
      'Nhập Tên sản phẩm gồm đúng `256` ký tự (`"B".repeat(256)`), Giá `250000`, bấm **"Lưu sản phẩm"**.',
    ],
    expected: 'Hệ thống giới hạn `maxLength={255}` ở form và trả lỗi validation khi `name.length > 255`, không chèn bản ghi vào CSDL.',
    actual: 'Form không có `maxLength={255}` và API `POST /api/products` lưu thẳng chuỗi 256 ký tự với HTTP `200 OK`, làm vỡ bố cục bảng.',
    fix: 'Thêm `maxLength={255}` trên input và kiểm tra `if (!name || name.trim().length === 0 || name.length > 255) return res.status(400)...` ở backend.',
  },
  {
    id: 'BUG-HW04-FR15-02',
    feature: 'FR-15 (Pool C — Quản lý Sản phẩm)',
    title: 'Hệ thống chấp nhận tạo sản phẩm với tên chỉ gồm khoảng trắng ("     ")',
    severity: 'Medium',
    priority: 'P2',
    srsRef: 'FR-15',
    hw02Issue: 11,
    failingTcs: ['FR15-TC06'],
    sutLocation: '`frontend-admin/src/App.jsx:105-119` & `backend/server.js:167-177`',
    steps: [
      'Mở Web Admin → tab **Sản phẩm**.',
      'Nhập 5 dấu cách (`"     "`) vào ô Tên sản phẩm, nhập Giá `100000` và bấm **"Lưu sản phẩm"**.',
    ],
    expected: 'Hệ thống phải trim chuỗi và từ chối tên sản phẩm rỗng/toàn khoảng trắng.',
    actual: 'Thuộc tính HTML5 `required` không chặn chuỗi khoảng trắng và backend không gọi `.trim()`, tạo ra dòng sản phẩm không có tên trong bảng.',
    fix: 'Kiểm tra `name.trim().length === 0` ở cả handler submit React và backend `POST/PUT /api/products`.',
  },
  {
    id: 'BUG-HW04-FR15-03',
    feature: 'FR-15 (Pool C — Quản lý Sản phẩm)',
    title: 'Ô nhập Giá tiền thiếu thuộc tính required, cho phép tạo sản phẩm không có giá',
    severity: 'High',
    priority: 'P1',
    srsRef: 'FR-15, FR-22',
    hw02Issue: 13,
    failingTcs: ['FR15-TC07'],
    sutLocation: '`frontend-admin/src/App.jsx:500-508` & `backend/server.js:167-177`',
    steps: [
      'Mở Web Admin → tab **Sản phẩm**.',
      'Nhập Tên sản phẩm `"[HW04-TC07] SP Giá Rỗng"`, để trống hoàn toàn ô **Giá tiền**, bấm **"Lưu sản phẩm"**.',
    ],
    expected: 'Ô Giá tiền phải có `required` và `min="1"` (FR-15 & FR-22), chặn submit và từ chối lưu sản phẩm thiếu giá.',
    actual: 'Input Giá thiếu `required`, form gửi `price: ""` lên backend và tạo thành công dòng sản phẩm hiển thị `" ₫"` không có giá trị.',
    fix: 'Thêm `required min="1"` vào ô Giá tiền và kiểm tra `typeof price !== "number" || price <= 0` ở backend.',
  },
  {
    id: 'BUG-HW04-FR15-04',
    feature: 'FR-15 (Pool C — Quản lý Sản phẩm)',
    title: 'Hệ thống chấp nhận tạo sản phẩm với giá bằng 0 và giá âm (-1000 ₫), vi phạm ràng buộc price > 0',
    severity: 'High',
    priority: 'P1',
    srsRef: 'FR-15',
    hw02Issue: 12,
    failingTcs: ['FR15-TC08', 'FR15-TC09'],
    sutLocation: '`frontend-admin/src/App.jsx:500-508` & `backend/server.js:167-177`',
    steps: [
      'Mở Web Admin → tab **Sản phẩm**.',
      'Nhập Tên sản phẩm hợp lệ, nhập Giá `0` (hoặc `-1000`), bấm **"Lưu sản phẩm"**.',
    ],
    expected: 'Hệ thống từ chối mọi giá trị `price <= 0` và hiển thị thông báo lỗi rõ ràng.',
    actual: 'Sản phẩm được tạo thành công và xuất hiện trong bảng với giá `0 ₫` / `-1000 ₫`, gây sai lệch nghiêm trọng khi tính tổng tiền thanh toán.',
    fix: 'Bổ sung ràng buộc `Number(price) > 0` ở cả form validation frontend lẫn `POST/PUT /api/products` backend.',
  },
  {
    id: 'BUG-HW04-FR15-05',
    feature: 'FR-15 (Pool C — Quản lý Sản phẩm)',
    title: '[Seeded Critical Bug] Sửa tên 1 sản phẩm trên Web Admin làm ghi đè tên toàn bộ các sản phẩm khác trong bảng',
    severity: 'Critical',
    priority: 'P0',
    srsRef: 'FR-15',
    hw02Issue: 15,
    failingTcs: ['FR15-TC13'],
    sutLocation: '`frontend-admin/src/App.jsx:108-115`',
    steps: [
      'Mở Web Admin → tab **Sản phẩm** (đang có 5 sản phẩm seed: iPhone 15 Pro Max, Samsung Galaxy S24 Ultra, MacBook Pro M3, ...).',
      'Tạo sản phẩm kiểm thử `"[HW04-TC13] SP Trước Khi Sửa"`, bấm nút **"Sửa"** trên dòng sản phẩm đó.',
      'Đổi tên thành `"[HW04-TC13] SP Sau Khi Sửa"` và bấm **"Lưu sản phẩm"** → chấp nhận alert `"Cập nhật thành công!"`.',
      'Quan sát cột **Tên SP** của tất cả các dòng còn lại trong bảng.',
    ],
    expected: 'Theo FR-15: *"Khi Sửa một sản phẩm, chỉ sản phẩm đó bị thay đổi — các sản phẩm khác giữ nguyên"*.',
    actual: 'Toàn bộ mọi sản phẩm trong bảng (`iPhone 15 Pro Max`, `Samsung Galaxy S24 Ultra`, `MacBook Pro M3`, ...) đồng loạt bị đổi tên thành `"[HW04-TC13] SP Sau Khi Sửa"` do `App.jsx:110-114` cố ý map ghi đè `products.map((p) => ({ ...p, name: productForm.name }))` thay vì gọi `fetchData()` hoặc chỉ cập nhật theo `p.id === productForm.id`!',
    fix: 'Xóa đoạn `fakeMassUpdatedProducts` ở `App.jsx:110-114` và gọi `await fetchData();` (hoặc cập nhật có điều kiện `p.id === productForm.id ? { ...p, ...productForm } : p`).',
  },
  {
    id: 'BUG-HW04-FR15-06',
    feature: 'FR-15 (Pool C — Quản lý Sản phẩm / FR-21)',
    title: 'Cột Giá trên bảng Quản lý Sản phẩm Web Admin không định dạng phân cách hàng nghìn (hiển thị thô 30000000 ₫)',
    severity: 'Low',
    priority: 'P3',
    srsRef: 'FR-15, FR-21',
    hw02Issue: null,
    failingTcs: ['FR15-TC16'],
    sutLocation: '`frontend-admin/src/App.jsx:590`',
    steps: [
      'Đăng nhập Web Admin (`http://localhost:5174`) và mở tab **Sản phẩm**.',
      'Quan sát cột **Giá** của các sản phẩm có giá trị lớn (ví dụ iPhone 15 Pro Max).',
    ],
    expected: 'Theo FR-21: *"Luôn dùng ký hiệu `₫` với định dạng phân cách hàng nghìn"* (ví dụ `30,000,000 ₫` hoặc `30.000.000 ₫`, đồng bộ với tab Đơn hàng và Frontend Web).',
    actual: 'Cột Giá hiển thị số nguyên thô `"30000000 ₫"` vì `App.jsx:590` chỉ viết `{p.price} ₫` mà quên `.toLocaleString()`.',
    fix: 'Đổi `{p.price} ₫` thành `{Number(p.price || 0).toLocaleString()} ₫`.',
  },
  {
    id: 'BUG-HW04-FR14-01',
    feature: 'FR-14 (Agent Skill Reuse Demo — Quản lý Danh mục)',
    title: 'Form Quản lý Danh mục thiếu thuộc tính required và Backend chấp nhận tạo danh mục rỗng hoặc chỉ chứa khoảng trắng',
    severity: 'Medium',
    priority: 'P2',
    srsRef: 'FR-14, FR-22',
    hw02Issue: null,
    failingTcs: ['FR14-TC05', 'FR14-TC06'],
    sutLocation: '`frontend-admin/src/App.jsx:298-304` & `backend/server.js:249-255`',
    steps: [
      'Đăng nhập Web Admin (`http://localhost:5174`) và mở tab **Danh mục**.',
      'Để trống ô `"Tên danh mục mới"` (hoặc nhập 6 khoảng trắng `"      "`) rồi bấm **"Thêm mới"**.',
    ],
    expected: 'Theo FR-14 & FR-22: *"Tên danh mục là bắt buộc, không được để trống"* — ô nhập có `required` và backend trả lỗi `400` khi `name.trim()` rỗng.',
    actual: 'Input thiếu `required` và `POST /api/categories` chèn thẳng danh mục tên rỗng vào SQLite, tạo dòng trống trên bảng Danh mục.',
    fix: 'Thêm `required` ở input + kiểm tra `if (!name || !name.trim()) return res.status(400).json({ error: "Tên danh mục không được rỗng" });` ở backend.',
  },
];

// Check if github_issues_map.json already exists so re-running preserves URLs
const mapPath = path.join(BUGS_DIR, 'github_issues_map.json');
const existingMap = fs.existsSync(mapPath)
  ? new Map(JSON.parse(fs.readFileSync(mapPath, 'utf8')).map((x) => [x.bugId, x]))
  : new Map();

const metadata = [];

for (const bug of BUGS) {
  const ev = manifestById.get(bug.id);
  const gh = existingMap.get(bug.id);
  const issueLine = gh
    ? `[#${gh.number}](${gh.url})`
    : '_Chờ đồng bộ GitHub Issue (`publish_github_issues.mjs`)_';
  const hw02Line = bug.hw02Issue
    ? `[Issue #${bug.hw02Issue} (HW02)](${REPO_URL}/issues/${bug.hw02Issue})`
    : 'Phát hiện mới bổ sung bằng Playwright trong HW04';

  const errorBlock = ev?.errorSnippet || 'See Playwright HTML report for assertion diff.';
  const rawImgUrl = `${RAW_BASE}/${bug.id}.png`;

  const md = `# [${bug.id}] ${bug.title}

| Trường | Thông tin |
| :--- | :--- |
| **Mã lỗi (Bug ID)** | \`${bug.id}\` |
| **Tính năng (Feature)** | ${bug.feature} |
| **Mức độ nghiêm trọng (Severity)** | **${bug.severity}** |
| **Độ ưu tiên (Priority)** | \`${bug.priority}\` |
| **Tham chiếu SRS** | \`${bug.srsRef}\` |
| **Test Case phát hiện** | ${bug.failingTcs.map((t) => `\`${t}\``).join(', ')} |
| **Trình duyệt tái hiện** | Chromium ✓ · Firefox ✓ · WebKit ✓ (100% nhất quán 3 engine) |
| **Vị trí mã nguồn SUT** | ${bug.sutLocation} |
| **GitHub Issue HW04** | ${issueLine} |
| **Tham chiếu HW02** | ${hw02Line} |

---

## 1. Các bước tái hiện (Steps to Reproduce)

${bug.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')}

## 2. Kết quả mong đợi vs. Thực tế (Expected vs. Actual)

- **Mong đợi (Expected — SRS):** ${bug.expected}
- **Thực tế (Actual — SUT):** ${bug.actual}

## 3. Bằng chứng Assertion từ Playwright (Chromium / Firefox / WebKit)

\`\`\`text
${errorBlock}
\`\`\`

## 4. Ảnh chụp màn hình lỗi từ Playwright (Failure Screenshot)

![${bug.id} — Playwright Failure Evidence](../evidence/failures/${bug.id}.png)

> **Ảnh gốc trên GitHub (dùng nhúng trực tiếp trong GitHub Issue):** \`${rawImgUrl}\`

## 5. Đề xuất khắc phục (Recommended Fix)

${bug.fix}
`;

  fs.writeFileSync(path.join(BUGS_DIR, `${bug.id}.md`), md, 'utf8');

  const ghIssueBody = `### Thông tin Lỗi (HW04 – Playwright Multi-Browser Automation · MSSV \`23120233\`)

- **Bug ID:** \`${bug.id}\`
- **Tính năng:** ${bug.feature}
- **Severity / Priority:** **${bug.severity}** / \`${bug.priority}\`
- **Tham chiếu đặc tả (SRS):** \`${bug.srsRef}\`
- **Automated Test Case(s):** ${bug.failingTcs.map((t) => `\`${t}\``).join(', ')}
- **Trình duyệt xác nhận tái hiện:** Chromium ✓, Firefox ✓, WebKit ✓
- **Vị trí mã nguồn SUT:** ${bug.sutLocation}
- **Liên kết Issue HW02 liên quan:** ${bug.hw02Issue ? `Liên quan #${bug.hw02Issue} (đã xác nhận và tự động hóa bằng Playwright trong HW04)` : 'Lỗi mới bổ sung trong phạm vi kiểm thử UI tự động HW04'}

---

### Các bước tái hiện (Steps to Reproduce)
${bug.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')}

### Mong đợi vs. Thực tế
- **Expected (SRS):** ${bug.expected}
- **Actual (SUT):** ${bug.actual}

### Log Assertion lỗi từ Playwright
\`\`\`text
${errorBlock}
\`\`\`

### Bằng chứng Screenshot Playwright (Tự động chụp khi Assertion Fail)
![${bug.id} Playwright Failure Screenshot](${rawImgUrl})

### Đề xuất khắc phục
${bug.fix}
`;

  metadata.push({
    ...bug,
    rawImgUrl,
    ghTitle: `[${bug.id}] ${bug.title}`,
    ghLabels: ['bug', 'hw04-automation', bug.severity.toLowerCase()],
    ghBody: ghIssueBody,
    githubIssue: gh || null,
  });
}

fs.writeFileSync(path.join(BUGS_DIR, 'bugs_metadata.json'), JSON.stringify(metadata, null, 2), 'utf8');

// Build BUG_SUMMARY.md
const ghGalleryDir = path.join(HW04_DIR, 'evidence', 'github-issues');
const ghShots = fs.existsSync(ghGalleryDir)
  ? fs.readdirSync(ghGalleryDir).filter((f) => f.endsWith('.png')).sort()
  : [];

const summaryMd = `# Tổng hợp Báo cáo Lỗi (Bug Summary Report) — HW04 (\`23120233\`)

- **Sinh viên thực hiện:** Nguyễn Lê Hữu Điền (\`23120233\`)
- **Hệ thống thử nghiệm:** EShop SUT (không chỉnh sửa mã nguồn gốc)
- **Công cụ phát hiện:** Playwright TypeScript trên 3 trình duyệt (**Chromium**, **Firefox**, **WebKit**)
- **Tổng số lỗi phân biệt phát hiện:** **${BUGS.length} lỗi** (**14 lỗi** từ 3 tính năng chính \`FR-03\`, \`FR-10\`, \`FR-15\` + **1 lỗi** từ tính năng demo Agent Skill \`FR-14\`)
- **Phân bổ mức độ:** **4 Critical** · **5 High** · **5 Medium** · **1 Low**
- **Trang GitHub Issues:** [${REPO_URL}/issues](${REPO_URL}/issues)

---

## 1. Bảng Tổng hợp 15 Lỗi Phát hiện Tự động qua Playwright

| Mã lỗi | Tính năng | Mức độ | TC Fail (3 browsers) | Mô tả ngắn | Báo cáo chi tiết | GitHub Issue |
| :--- | :---: | :---: | :--- | :--- | :---: | :---: |
${metadata
  .map((b) => {
    const ghLink = b.githubIssue ? `[#${b.githubIssue.number}](${b.githubIssue.url})` : '—';
    return `| \`${b.id}\` | \`${b.feature.split(' ')[0]}\` | **${b.severity}** | ${b.failingTcs.map((t) => `\`${t}\``).join(', ')} | ${b.title} | [${b.id}.md](${b.id}.md) | ${ghLink} |`;
  })
  .join('\n')}

---

## 2. Ảnh chụp Tiêu biểu các Lỗi Trọng yếu (Playwright Failure Screenshots)

### 2.1. \`BUG-HW04-FR03-05\` (Critical) — Regex mật khẩu mạnh sai đòi khoảng trắng
![BUG-HW04-FR03-05 — Regex sai từ chối NewPass1!](../evidence/failures/BUG-HW04-FR03-05.png)

### 2.2. \`BUG-HW04-FR10-01\` (High) — User vẫn thấy và bấm được nút "Hủy đơn" khi đang \`shipping\`
![BUG-HW04-FR10-01 — Nút Hủy đơn xuất hiện ở trạng thái Đang giao](../evidence/failures/BUG-HW04-FR10-01.png)

### 2.3. \`BUG-HW04-FR10-02\` (Critical) — Admin vẫn thấy nút "Đánh dấu Đã giao" cho đơn \`canceled\`
![BUG-HW04-FR10-02 — Nút chuyển trạng thái từ Đã hủy sang Đã giao](../evidence/failures/BUG-HW04-FR10-02.png)

### 2.4. \`BUG-HW04-FR10-03\` (Critical) — Stored XSS chèn thẻ \`<img>\` trên bảng Đơn hàng Admin
![BUG-HW04-FR10-03 — Stored XSS qua dangerouslySetInnerHTML](../evidence/failures/BUG-HW04-FR10-03.png)

### 2.5. \`BUG-HW04-FR15-05\` (Critical) — Sửa 1 sản phẩm làm ghi đè tên toàn bộ bảng sản phẩm
![BUG-HW04-FR15-05 — Lỗi mass-overwrite toàn bộ sản phẩm khi sửa](../evidence/failures/BUG-HW04-FR15-05.png)

### 2.6. \`BUG-HW04-FR14-01\` (Medium — Agent Skill Demo) — Tạo danh mục rỗng không bị chặn
![BUG-HW04-FR14-01 — Form Danh mục thiếu required và tạo dòng rỗng](../evidence/failures/BUG-HW04-FR14-01.png)

${
  ghShots.length > 0
    ? `---

## 3. Ảnh chụp Bằng chứng Trang GitHub Issues (\`denny188/CSC13003-eshop/issues\`)

${ghShots.map((f) => `![GitHub Issues Evidence — ${f}](../evidence/github-issues/${f})`).join('\n\n')}
`
    : ''
}
`;

fs.writeFileSync(path.join(BUGS_DIR, 'BUG_SUMMARY.md'), summaryMd, 'utf8');
console.log(`[OK] Generated ${BUGS.length} bug reports + bugs_metadata.json + BUG_SUMMARY.md`);
