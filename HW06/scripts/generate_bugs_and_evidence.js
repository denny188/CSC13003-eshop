/**
 * Generates HW06/bugs/BUG-API-01.md .. BUG-API-14.md, HW06/bugs/BUG_SUMMARY.md,
 * HW06/bugs/bugs_metadata.json, and renders high-DPI proof PNG screenshots
 * directly from real Newman execution data (HW06/newman/newman-results-compact.json)
 * plus headless Chrome captures of Newman HTML reports.
 */
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const COMPACT_PATH = path.join(ROOT, "HW06", "newman", "newman-results-compact.json");
const BUGS_DIR = path.join(ROOT, "HW06", "bugs");
const EV_BUGS_DIR = path.join(ROOT, "HW06", "evidence", "bugs");
const EV_NEWMAN_DIR = path.join(ROOT, "HW06", "evidence", "newman");
const TMP_DIR = path.join(ROOT, "HW06", "_tmp", "bug-cards");

[BUGS_DIR, EV_BUGS_DIR, EV_NEWMAN_DIR, TMP_DIR].forEach((d) => fs.mkdirSync(d, { recursive: true }));

const CHROME = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => fs.existsSync(p));

if (!CHROME) throw new Error("Neither Chrome nor Edge found for headless rendering!");

const compact = JSON.parse(fs.readFileSync(COMPACT_PATH, "utf8"));
const byTc = new Map();
for (const e of compact.executions) {
  const name = e.item.name;
  if (name.startsWith("[SETUP]")) continue;
  const tcId = name.split(" | ")[0];
  if (!byTc.has(tcId)) byTc.set(tcId, []);
  byTc.get(tcId).push(e);
}

const BUGS = [
  {
    id: "BUG-API-01",
    title: "SQL Injection nghiêm trọng trên GET /api/products?search= cho phép UNION SELECT rò rỉ toàn bộ bảng users và mật khẩu plaintext",
    api: "API 1 — GET /api/products",
    frSec: "FR-05, SEC-05, SEC-01",
    severity: "Critical",
    priority: "P0",
    discoveredBy: "AI (classic OR) + Human-Extended (6-column UNION SELECT users dump)",
    primaryTc: "TC-PROD-39",
    linkedTcs: ["TC-PROD-21", "TC-PROD-22", "TC-PROD-24", "TC-PROD-25", "TC-PROD-39"],
    rootCause: "`backend/server.js:144` nối chuỗi trực tiếp `req.query.search` vào câu truy vấn SQL: ``const query = `SELECT * FROM products WHERE name LIKE '%${searchQuery}%'`;`` thay vì dùng Parameterized Query (`?`). Đồng thời bảng `users` lưu mật khẩu plaintext (`SEC-01`).",
    curl: `curl -i -H "X-Student-Id: 23120233" "http://localhost:3000/api/products?search=xyz%27%20UNION%20SELECT%20id%2C%20email%2C%20password%2C%20role%2C%20name%2C%201%20FROM%20users--"`,
    expected: "API phải dùng Parameterized Query (`WHERE name LIKE ? ESCAPE '\\\\'`), coi toàn bộ chuỗi đầu vào là từ khóa literal và trả về `200 OK` với mảng rỗng `[]`, tuyệt đối không lộ dữ liệu bảng `users` (`SEC-05`, `SEC-01`, OWASP API8/SQLi).",
    fix: "Chuyển sang truy vấn tham số hóa `db.all('SELECT * FROM products WHERE LOWER(name) LIKE ? ESCAPE \"\\\\\"', [escapedPattern], ...)`, và băm mật khẩu bằng bcrypt/argon2.",
  },
  {
    id: "BUG-API-02",
    title: "GET /api/products trả lỗi HTTP 500 dạng text/html lộ SQLITE_ERROR và phản chiếu HTML/XSS thô (Reflected XSS)",
    api: "API 1 — GET /api/products",
    frSec: "FR-05, SEC-04, SEC-05",
    severity: "High",
    priority: "P1",
    discoveredBy: "AI (single quote 500) + Human-Extended (Reflected <img onerror> HTML/XSS)",
    primaryTc: "TC-PROD-43",
    linkedTcs: ["TC-PROD-23", "TC-PROD-30", "TC-PROD-38", "TC-PROD-43"],
    rootCause: "`backend/server.js:146-149` trả lỗi SQL bằng ``res.status(500).send(`<h1>Database Error</h1><p>${err.message}</p>`)`` với `Content-Type: text/html` không escape HTML. Khi input chứa dấu nháy đơn kèm thẻ HTML (`' \"<img src=x onerror=alert(1)>\"`), SQLite phản chiếu nguyên thẻ HTML vào `err.message`.",
    curl: `curl -i -H "X-Student-Id: 23120233" "http://localhost:3000/api/products?search=%27%20%22%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E%22"`,
    expected: "Truy vấn tham số hóa không sinh lỗi cú pháp với ký tự `'` (`O'Reilly`, `'`, HTML); nếu xảy ra lỗi máy chủ thật, API bắt buộc trả JSON `Content-Type: application/json` với thông điệp lỗi chung `{\"error\": \"Internal server error\"}`, không trả `text/html` và không lộ `SQLITE_ERROR` (`SEC-04`, OWASP API8:2023).",
    fix: "Sử dụng Parameterized Query và thay nhánh lỗi thành `res.status(500).json({ error: 'Internal server error' })`.",
  },
  {
    id: "BUG-API-03",
    title: "Tìm kiếm GET /api/products bị lỗi LIKE wildcard (%, _), phân biệt hoa/thường tiếng Việt Unicode, không trim khoảng trắng và lỗi HPP",
    api: "API 1 — GET /api/products",
    frSec: "FR-05, SEC-05, RFC 9110",
    severity: "Medium",
    priority: "P2",
    discoveredBy: "Human-Extended (100% AI missed)",
    primaryTc: "TC-PROD-42",
    linkedTcs: ["TC-PROD-03", "TC-PROD-40", "TC-PROD-41", "TC-PROD-42", "TC-PROD-44", "TC-PROD-45"],
    rootCause: "`backend/server.js:142-144` không kiểm tra `Array.isArray(req.query.search)`, không `.trim()` từ khóa, không escape `%`/`_` trong `LIKE`, và phụ thuộc hoàn toàn vào toán tử `LIKE` mặc định của SQLite (chỉ case-insensitive cho ASCII `A-Z`, thất bại với chữ hoa tiếng Việt có dấu như `BÀN PHÍM`).",
    curl: `curl -i -H "X-Student-Id: 23120233" "http://localhost:3000/api/products?search=B%C3%80N%20PH%C3%8DM"`,
    expected: "Từ khóa `%`/`_` được tìm theo nghĩa literal (`[]`); tìm kiếm tiếng Việt `BÀN PHÍM` khớp `Bàn phím cơ Keychron Q1`; từ khóa dính khoảng trắng (`\" iPhone \"`, `\"   \"`) được `.trim()` chuẩn hóa; tham số lặp `?search=iPhone&search=Samsung` bị từ chối `400 Bad Request`.",
    fix: "Từ chối `Array.isArray(req.query.search)` bằng `400`, chuẩn hóa `search.trim().toLocaleLowerCase('vi-VN')`, escape `%`/`_` hoặc lọc Unicode chuẩn trên kết quả an toàn.",
  },
  {
    id: "BUG-API-04",
    title: "POST /api/cart không cộng dồn số lượng khi thêm trùng sản phẩm mà tạo dòng trùng lặp (vi phạm FR-07)",
    api: "API 2 — POST /api/cart",
    frSec: "FR-07 (State Transition)",
    severity: "High",
    priority: "P1",
    discoveredBy: "Human-Extended (AI missed duplicate-item merge state transition)",
    primaryTc: "TC-CART-39",
    linkedTcs: ["TC-CART-39"],
    rootCause: "`backend/server.js:293` chỉ gọi `userCarts[userId].push(req.body)` mà không tìm kiểm tra xem `product.id` đã tồn tại trong `userCarts[userId]` hay chưa.",
    curl: `curl -X POST -H "Authorization: Bearer <TOKEN>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1}' http://localhost:3000/api/cart && curl -X POST ... -d '{"id":1,...,"quantity":2}' http://localhost:3000/api/cart && curl -H "Authorization: Bearer <TOKEN>" http://localhost:3000/api/cart`,
    expected: "Theo **FR-07** (*\"Thêm cùng một sản phẩm vào giỏ sẽ tăng số lượng, không tạo dòng mới\"*), `GET /api/cart` phải trả về đúng **1 phần tử** với `id: 1, quantity: 3`.",
    fix: "Tìm `const existing = userCarts[userId].find(i => i.id === product.id);` — nếu đã có thì `existing.quantity += quantity;`, chỉ `.push(...)` khi chưa tồn tại.",
  },
  {
    id: "BUG-API-05",
    title: "Price Tampering trên POST /api/cart — backend tin tưởng giá từ client (chấp nhận price = 1₫, 0₫, -100,000₫, 'free')",
    api: "API 2 — POST /api/cart",
    frSec: "FR-07, FR-08, FR-15, OWASP API6",
    severity: "Critical",
    priority: "P0",
    discoveredBy: "AI (negative/string price: TC-CART-14/15) + Human-Extended (`TC-CART-41` price=1) & Human Audit (`TC-CART-13` price=0)",
    primaryTc: "TC-CART-41",
    linkedTcs: ["TC-CART-13", "TC-CART-14", "TC-CART-15", "TC-CART-41"],
    rootCause: "`backend/server.js:290-295` không truy vấn bảng `products` để đối chiếu giá thật và không kiểm tra `typeof price === 'number' && price > 0`, cho phép kẻ tấn công tự đặt `price: 1` hoặc `price: -100000` cho iPhone 15 Pro Max (giá gốc `30,000,000₫`).",
    curl: `curl -i -X POST -H "Authorization: Bearer <TOKEN>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"id":1,"name":"iPhone 15 Pro Max","price":1,"quantity":1}' http://localhost:3000/api/cart`,
    expected: "Backend phải kiểm tra `price` là số dương khớp với giá sản phẩm trong bảng `products` (hoặc từ chối `400 Bad Request` nếu client gửi sai giá / `price <= 0` / không phải số).",
    fix: "Truy vấn `SELECT id, name, price FROM products WHERE id = ?`, từ chối `400` khi `price` client gửi không hợp lệ hoặc lệch với `dbProduct.price`, và chỉ lưu giá chính thức từ DB.",
  },
  {
    id: "BUG-API-06",
    title: "POST /api/cart thiếu kiểm tra hợp lệ cho id và quantity (chấp nhận id không tồn tại, âm, chuỗi SQLi, quantity <= 0 và số thập phân 1.5)",
    api: "API 2 — POST /api/cart",
    frSec: "FR-06, FR-07, SEC-05",
    severity: "High",
    priority: "P1",
    discoveredBy: "AI (basic invalid id/qty) + Human-Extended (float 1.5, SQLi id '1 OR 1=1')",
    primaryTc: "TC-CART-42",
    linkedTcs: ["TC-CART-04", "TC-CART-05", "TC-CART-06", "TC-CART-07", "TC-CART-08", "TC-CART-09", "TC-CART-10", "TC-CART-11", "TC-CART-12", "TC-CART-31", "TC-CART-42"],
    rootCause: "`backend/server.js:290-295` hoàn toàn không có bất kỳ bước validation nào trên `req.body.id` và `req.body.quantity`.",
    curl: `curl -i -X POST -H "Authorization: Bearer <TOKEN>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1.5}' http://localhost:3000/api/cart`,
    expected: "Theo **FR-06** (*\"Số lượng chỉ nhận số nguyên dương, tối thiểu là 1\"*), phải kiểm tra `Number.isInteger(id) && id >= 1` tồn tại trong bảng `products` (404 nếu không thấy) và `Number.isInteger(quantity) && quantity >= 1` (400 nếu sai).",
    fix: "Validate chặt `Number.isInteger(id) && id >= 1`, kiểm tra tồn tại trong bảng `products`, và validate `Number.isInteger(quantity) && quantity >= 1` trước khi ghi giỏ hàng.",
  },
  {
    id: "BUG-API-07",
    title: "POST /api/cart đẩy trực tiếp req.body vào RAM gây Mass Assignment, Stored XSS, chấp nhận {} và text/plain, lỗi JSON trả HTML stack trace",
    api: "API 2 — POST /api/cart",
    frSec: "FR-07, SEC-04, SEC-06, OWASP API3/API8",
    severity: "High",
    priority: "P1",
    discoveredBy: "Human-Extended (Mass Assignment, empty {}) + AI (XSS, malformed JSON/Content-Type)",
    primaryTc: "TC-CART-43",
    linkedTcs: ["TC-CART-16", "TC-CART-17", "TC-CART-30", "TC-CART-32", "TC-CART-33", "TC-CART-43", "TC-CART-45"],
    rootCause: "`backend/server.js:293` thực hiện `userCarts[userId].push(req.body)` mà không whitelist thuộc tính, không kiểm tra `Content-Type: application/json`, không kiểm tra XSS/độ dài `name`, và không có JSON error-handling middleware cho `body-parser` (gây lộ HTML `<pre>SyntaxError...` stack trace).",
    curl: `curl -i -X POST -H "Authorization: Bearer <TOKEN>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1,"discount":100,"role":"admin"}' http://localhost:3000/api/cart`,
    expected: "Từ chối `400 Bad Request` (hoặc `415` với `text/plain`) dạng JSON `{error: string}` đối với trường lạ (`discount`, `role`), payload rỗng `{}`, `name` rỗng/quá 255 ký tự/chứa `<script>`, và JSON sai cú pháp không được trả HTML stack trace.",
    fix: "Whitelist chặt 4 trường `{id, name, price, quantity}`, kiểm tra `req.is('application/json')`, chặn HTML/script tags, và thêm Express error middleware trả JSON cho `SyntaxError`.",
  },
  {
    id: "BUG-API-08",
    title: "Giỏ hàng không được xóa sau khi POST /api/checkout thành công (vi phạm FR-08 State Transition)",
    api: "API 2 — POST /api/cart (đối chiếu POST /api/checkout)",
    frSec: "FR-08, FR-07 (State Transition)",
    severity: "Medium",
    priority: "P2",
    discoveredBy: "Human-Extended (100% AI missed post-checkout GET /api/cart verification)",
    primaryTc: "TC-CART-40",
    linkedTcs: ["TC-CART-40"],
    rootCause: "`backend/server.js:297-309` sau khi chèn đơn hàng vào bảng `orders` thành công chỉ gọi `res.json(...)` mà quên xóa `userCarts[userId] = []`. Ngoài ra giỏ lưu thuần trong RAM sẽ mất khi server khởi động lại.",
    curl: `curl -i -H "Authorization: Bearer <TOKEN_AFTER_CHECKOUT>" -H "X-Student-Id: 23120233" http://localhost:3000/api/cart`,
    expected: "Theo **FR-08** (*\"Sau thanh toán thành công, giỏ hàng được xóa\"*), gọi `GET /api/cart` sau `POST /api/checkout` phải trả về `200 OK` với mảng rỗng `[]`.",
    fix: "Đặt `userCarts[userId] = [];` ngay trong callback thành công của `INSERT INTO orders` (và về dài hạn lưu giỏ hàng vào bảng SQLite thay vì biến RAM).",
  },
  {
    id: "BUG-API-09",
    title: "Lỗ hổng Leo thang Đặc quyền (Role Escalation — SEC-03): User thường gọi được POST /api/admin/import-products",
    api: "API 3 — POST /api/admin/import-products",
    frSec: "FR-12, FR-16, SEC-03, OWASP API5:2023",
    severity: "Critical",
    priority: "P0",
    discoveredBy: "Human-Extended (100% AI missed — AI only tested missing/invalid JWT, never non-admin valid JWT)",
    primaryTc: "TC-IMP-39",
    linkedTcs: ["TC-IMP-39"],
    rootCause: "`backend/server.js:199` chỉ gắn middleware `authenticateToken` (xác thực chữ ký JWT) mà KHÔNG có middleware kiểm tra phân quyền `req.user.role === 'admin'`.",
    curl: `curl -i -X POST -H "Authorization: Bearer <NORMAL_USER_JWT>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"products":[{"name":"HW06_UserEscalation_Attempt","price":10000,"category_id":1}]}' http://localhost:3000/api/admin/import-products`,
    expected: "Theo **FR-12** và **SEC-03** (*\"API Admin phải kiểm tra `role = 'admin'` trong Token, không chỉ kiểm tra sự tồn tại của Token\"*), hệ thống bắt buộc từ chối bằng `403 Forbidden` `{error: string}` và không chèn bất kỳ sản phẩm nào.",
    fix: "Tạo middleware `requireAdmin = (req, res, next) => req.user?.role === 'admin' ? next() : res.status(403).json({ error: 'Forbidden: Admin access required' });` và gắn vào toàn bộ `/api/admin/*`.",
  },
  {
    id: "BUG-API-10",
    title: "POST /api/admin/import-products thiếu giao dịch nguyên tử (Atomic Rollback) — batch hỗn hợp vẫn ghi một phần vào CSDL (vi phạm FR-16)",
    api: "API 3 — POST /api/admin/import-products",
    frSec: "FR-16 (All-or-Nothing Atomicity)",
    severity: "High",
    priority: "P1",
    discoveredBy: "Human-Extended (100% AI missed mixed-batch rollback + DB post-condition check)",
    primaryTc: "TC-IMP-40",
    linkedTcs: ["TC-IMP-40", "TC-IMP-41"],
    rootCause: "`backend/server.js:209-240` duyệt `rows.forEach` và gọi `stmt.run(...)` ngay lập tức mà không kiểm tra toàn bộ mảng trước và không bọc trong SQLite `BEGIN TRANSACTION` / `ROLLBACK` / `COMMIT`.",
    curl: `curl -i -X POST -H "Authorization: Bearer <ADMIN_JWT>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"products":[{"name":"HW06_RollbackMarker_A","price":50000,"category_id":1},{"price":60000,"category_id":1}]}' http://localhost:3000/api/admin/import-products`,
    expected: "Theo **FR-16** (*\"Nếu có lỗi ở bất kỳ dòng nào, toàn bộ import phải được rollback — giao dịch nguyên tử all-or-nothing\"*), API phải trả `400 Bad Request` và `HW06_RollbackMarker_A` tuyệt đối không tồn tại trong `GET /api/products`.",
    fix: "Validate toàn bộ `rows` trước khi mở giao dịch; nếu có bất kỳ lỗi nào trả `400` kèm mảng `errors` ngay lập tức; khi ghi DB dùng `BEGIN TRANSACTION ... COMMIT` và `ROLLBACK` nếu có lỗi SQL.",
  },
  {
    id: "BUG-API-11",
    title: "POST /api/admin/import-products không validate price (> 0, kiểu số) và name (khoảng trắng, vượt 255 ký tự)",
    api: "API 3 — POST /api/admin/import-products",
    frSec: "FR-15, FR-16",
    severity: "High",
    priority: "P1",
    discoveredBy: "AI (negative/string/null price, >255 name) + Human Audit/Extended (price=0, whitespace name, exact 256 BVA)",
    primaryTc: "TC-IMP-13",
    linkedTcs: ["TC-IMP-13", "TC-IMP-14", "TC-IMP-15", "TC-IMP-16", "TC-IMP-17", "TC-IMP-45"],
    rootCause: "`backend/server.js:214` chỉ kiểm tra `if (!row.name)` — hoàn toàn bỏ qua `row.name.trim().length === 0`, `row.name.length > 255`, và bỏ qua hoàn toàn kiểm tra `row.price` (nên `0`, `-5000`, `\"abc\"`, `null` đều được chèn thẳng vào SQLite).",
    curl: `curl -i -X POST -H "Authorization: Bearer <ADMIN_JWT>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"products":[{"name":"'$(python -c 'print("X"*256)')'","price":10000,"category_id":1}]}' http://localhost:3000/api/admin/import-products`,
    expected: "Theo **FR-15 & FR-16**: `name` bắt buộc là chuỗi không rỗng sau `.trim()`, dài tối đa `255` ký tự; `price` bắt buộc là số thực/nguyên dương (`typeof price === 'number' && Number.isFinite(price) && price > 0`). Mọi vi phạm phải bị từ chối `400 Bad Request`.",
    fix: "Thêm kiểm tra chặt `typeof row.name === 'string' && row.name.trim().length >= 1 && row.name.trim().length <= 255` và `typeof row.price === 'number' && Number.isFinite(row.price) && row.price > 0`.",
  },
  {
    id: "BUG-API-12",
    title: "Unhandled TypeError gây crash HTTP 500 & lộ Stack Trace đường dẫn máy chủ khi gửi {products:[null]}, text/plain hoặc malformed JSON",
    api: "API 3 — POST /api/admin/import-products",
    frSec: "FR-16, OWASP API8:2023",
    severity: "High",
    priority: "P1",
    discoveredBy: "Human-Extended (`TC-IMP-42` [null] crash) + AI/Human Audit (`TC-IMP-32`, `TC-IMP-33`)",
    primaryTc: "TC-IMP-42",
    linkedTcs: ["TC-IMP-32", "TC-IMP-33", "TC-IMP-42"],
    rootCause: "`backend/server.js:200` destructure `req.body` không kiểm tra null/undefined (`Content-Type: text/plain` gây `TypeError: Cannot destructure property 'products'`) và dòng `214` đọc `row.name` không kiểm tra `row && typeof row === 'object'` (`[null]` gây `TypeError: Cannot read properties of null` trả HTTP 500 HTML chứa đường dẫn ổ đĩa tuyệt đối + rò rỉ `stmt` chưa finalize).",
    curl: `curl -i -X POST -H "Authorization: Bearer <ADMIN_JWT>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"products":[null]}' http://localhost:3000/api/admin/import-products`,
    expected: "Mọi phần tử không phải object (`null`, primitive), sai `Content-Type` hoặc JSON lỗi cú pháp phải được xử lý sạch sẽ bằng HTTP `400` / `415` dạng `application/json` `{error: string}`, không crash `500` và không lộ stack trace.",
    fix: "Kiểm tra `req.is('application/json')`, kiểm tra từng phần tử `if (!row || typeof row !== 'object' || Array.isArray(row))` trước khi `db.prepare`, và gắn Express JSON error handler.",
  },
  {
    id: "BUG-API-13",
    title: "POST /api/admin/import-products âm thầm ép category_id=0 thành 1, chấp nhận category_id=9999 không tồn tại và trả 200 OK khi inserted=0",
    api: "API 3 — POST /api/admin/import-products",
    frSec: "FR-15, FR-16, RFC 9110 §15.5.1",
    severity: "Medium",
    priority: "P2",
    discoveredBy: "Human-Extended (`TC-IMP-43`, `TC-IMP-44`) + Human Audit Fix (`TC-IMP-08`, `TC-IMP-09`)",
    primaryTc: "TC-IMP-44",
    linkedTcs: ["TC-IMP-08", "TC-IMP-09", "TC-IMP-43", "TC-IMP-44"],
    rootCause: "`backend/server.js:223` viết `row.category_id || 1` khiến `category_id: 0` (falsy trong JS) bị âm thầm đổi thành `1`; backend không đối chiếu `category_id` với bảng `categories` (nên `9999` vẫn lọt); và dòng `235` luôn trả HTTP `200 OK` kể cả khi `inserted === 0` và mọi dòng đều lỗi.",
    curl: `curl -i -X POST -H "Authorization: Bearer <ADMIN_JWT>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"products":[{"name":"HW06_CatZero","price":10000,"category_id":0},{"name":"HW06_Cat9999","price":10000,"category_id":9999}]}' http://localhost:3000/api/admin/import-products`,
    expected: "Từ chối `400 Bad Request` `{error}` nếu `category_id` không phải số nguyên dương tồn tại trong bảng `categories` (FR-15), và không bao giờ trả `200 OK` cho batch có lỗi / `inserted === 0`.",
    fix: "Truy vấn tập `SELECT id FROM categories` trước khi import để kiểm tra khóa ngoại chặt cho `category_id`, và trả `400 Bad Request` cho mọi batch có lỗi validation.",
  },
  {
    id: "BUG-API-14",
    title: "Stored XSS trên POST /api/admin/import-products — lưu nguyên thẻ <script>, <img onerror> và URL javascript:alert(1) vào CSDL",
    api: "API 3 — POST /api/admin/import-products",
    frSec: "FR-16, SEC-04",
    severity: "Medium",
    priority: "P2",
    discoveredBy: "AI (Security Prompt — SEC-04) + Human Audit (chặn javascript: URI scheme)",
    primaryTc: "TC-IMP-28",
    linkedTcs: ["TC-IMP-28", "TC-IMP-29", "TC-IMP-30"],
    rootCause: "`backend/server.js:218-224` lưu trực tiếp `row.name`, `row.description`, `row.imageUrl` vào bảng `products` mà không sanitize HTML tags hay kiểm tra giao thức URL (`http://`/`https://`).",
    curl: `curl -i -X POST -H "Authorization: Bearer <ADMIN_JWT>" -H "X-Student-Id: 23120233" -H "Content-Type: application/json" -d '{"products":[{"name":"<script>alert(1)</script>","price":10000,"category_id":1}]}' http://localhost:3000/api/admin/import-products`,
    expected: "Từ chối `400 Bad Request` `{error: string}` (hoặc sanitize nghiêm ngặt) khi `name`/`description` chứa payload HTML/XSS (`<script>`, `onerror=`) hoặc `imageUrl` dùng scheme nguy hiểm (`javascript:`, `data:`) theo **SEC-04**.",
    fix: "Kiểm tra regex chặn thẻ HTML/script trong `name` & `description`, và chỉ chấp nhận `imageUrl` rỗng hoặc bắt đầu bằng `http://`/`https://`.",
  },
];

function escHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sevColor(sev) {
  if (sev === "Critical") return "#dc2626";
  if (sev === "High") return "#ea580c";
  return "#d97706";
}

function renderCardHtml(bug, exec) {
  const req = exec.request;
  const primary = exec.primaryRequest || req;
  const hasSub = Boolean(exec.hasPostConditionSubRequest);
  const res = exec.response;
  const failedAsserts = (exec.assertions || []).filter((a) => !a.passed);
  const stuHdr = (req.headers || []).find((h) => h.key.toLowerCase() === "x-student-id");
  const authHdr = (req.headers || []).find((h) => h.key.toLowerCase() === "authorization");
  const cleanDiscovery = bug.discoveredBy.replace(/`/g, "");
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8"/>
<style>
  * { box-sizing: border-box; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; }
  body { margin: 0; padding: 20px; background: #0f172a; color: #e2e8f0; }
  .card { max-width: 1200px; margin: 0 auto; background: #1e293b; border: 1px solid #334155; border-radius: 12px; overflow: hidden; box-shadow: 0 12px 32px rgba(0,0,0,0.45); }
  .header { background: linear-gradient(135deg, #1e3a8a, #0f172a); padding: 18px 24px; border-bottom: 2px solid ${sevColor(bug.severity)}; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
  .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; font-weight: 700; font-size: 13px; color: #fff; background: ${sevColor(bug.severity)}; }
  .meta-badge { display: inline-block; padding: 4px 10px; border-radius: 6px; font-size: 12px; background: #334155; color: #93c5fd; margin-left: 8px; font-weight: 600; }
  h1 { margin: 6px 0 0; font-size: 18px; line-height: 1.35; color: #f8fafc; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding: 20px 24px; }
  .box { background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 14px 16px; min-width: 0; }
  .box h2 { margin: 0 0 10px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: #38bdf8; }
  .kv { font-size: 13px; margin: 5px 0; overflow-wrap: break-word; word-break: normal; }
  .url-val { font-family: Consolas, monospace; font-size: 12px; color: #f8fafc; overflow-wrap: anywhere; word-break: break-all; }
  .k { color: #94a3b8; font-weight: 600; }
  pre { margin: 8px 0 0; padding: 10px 12px; background: #020617; border: 1px solid #1e293b; border-radius: 6px; font-family: Consolas, monospace; font-size: 12px; color: #e2e8f0; white-space: pre-wrap; overflow-wrap: anywhere; max-height: 220px; overflow: hidden; }
  .fail-box { grid-column: 1 / -1; background: #2c0b0e; border: 1px solid #dc2626; border-radius: 8px; padding: 14px 16px; }
  .fail-box h2 { margin: 0 0 8px; font-size: 13px; text-transform: uppercase; color: #fca5a5; }
  .fail-item { font-family: Consolas, monospace; font-size: 12.5px; color: #fecaca; margin: 4px 0; overflow-wrap: break-word; }
  .footer { padding: 10px 24px; background: #0b1220; border-top: 1px solid #1e293b; font-size: 12px; color: #94a3b8; display: flex; justify-content: space-between; }
</style>
</head>
<body>
<div class="card">
  <div class="header">
    <div>
      <div>
        <span class="badge">${escHtml(bug.id)} · ${escHtml(bug.severity.toUpperCase())} (${escHtml(bug.priority)})</span>
        <span class="meta-badge">${escHtml(bug.frSec)}</span>
        <span class="meta-badge">Primary TC: ${escHtml(bug.primaryTc)}</span>
        <span class="meta-badge">X-Student-Id: ${escHtml(stuHdr ? stuHdr.value : "23120233")}</span>
      </div>
      <h1>${escHtml(bug.title)}</h1>
    </div>
  </div>
  <div class="grid">
    <div class="box">
      <h2>Live Newman Request (localhost:3000)</h2>
      <div class="kv"><span class="k">Test Case:</span> ${escHtml(exec.item.name)}</div>
      <div class="kv"><span class="k">Primary Request:</span> <b>${escHtml(primary.method)}</b> <span class="url-val">${escHtml(primary.url)}</span></div>
      ${hasSub ? `<div class="kv"><span class="k">Post-Condition Check:</span> <b>${escHtml(req.method)}</b> <span class="url-val">${escHtml(req.url)}</span></div>` : ""}
      <div class="kv"><span class="k">X-Student-Id:</span> <span style="color:#4ade80;font-weight:700">${escHtml(stuHdr ? stuHdr.value : "23120233")}</span></div>
      ${authHdr ? `<div class="kv"><span class="k">Authorization:</span> ${escHtml(authHdr.value)}</div>` : ""}
      <div class="kv"><span class="k">Linked Failed TCs (${bug.linkedTcs.length}):</span> ${escHtml(bug.linkedTcs.join(", "))}</div>
      <div class="kv"><span class="k">Discovery:</span> ${escHtml(cleanDiscovery)}</div>
    </div>
    <div class="box">
      <h2>${hasSub ? "Post-Condition Read-Back Response (Unpatched 85af3ba)" : "Actual SUT Response (Unpatched 85af3ba)"}</h2>
      <div class="kv"><span class="k">HTTP Status:</span> <span style="color:#f87171;font-weight:700">${res ? res.code + " " + escHtml(res.status) : "N/A"}</span> &nbsp;|&nbsp; <span class="k">Time:</span> ${res ? res.responseTime + " ms" : "N/A"}</div>
      <div class="kv"><span class="k">Content-Type:</span> ${escHtml(res ? res.contentType : "")}</div>
      <pre>${escHtml(res ? res.bodyPreview.slice(0, 750) : "")}</pre>
    </div>
    <div class="fail-box">
      <h2>Newman Failed Assertion Proof</h2>
      ${failedAsserts.map((a) => `<div class="fail-item">✖ [${escHtml(a.assertion)}] → ${escHtml(a.error)}</div>`).join("")}
      <div style="margin-top:8px;font-size:12.5px;color:#e2e8f0"><b>Root Cause:</b> ${escHtml(bug.rootCause.replace(/`/g, ""))}</div>
    </div>
  </div>
  <div class="footer">
    <span>HW06 – API Testing Evidence | SV: Nguyễn Lê Hữu Điền (23120233) | Repo: denny188/CSC13003-eshop</span>
    <span>Captured directly from Newman 6.2.3 run on http://localhost:3000</span>
  </div>
</div>
</body>
</html>`;
}

function screenshotHtml(htmlPath, pngPath, width = 1280, height = 740) {
  const fileUrl = "file:///" + htmlPath.replace(/\\/g, "/");
  const r = spawnSync(
    CHROME,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--hide-scrollbars",
      `--window-size=${width},${height}`,
      "--force-device-scale-factor=2",
      `--screenshot=${pngPath}`,
      fileUrl,
    ],
    { encoding: "utf8" }
  );
  if (r.status !== 0 && !fs.existsSync(pngPath)) {
    throw new Error(`Chrome screenshot failed for ${pngPath}: ${r.stderr}`);
  }
}

// Generate all 14 bug reports & PNG screenshots
const metaOut = [];
for (const bug of BUGS) {
  const execs = byTc.get(bug.primaryTc) || [];
  // Pick the execution that actually has the failing assertion (first one)
  const exec = execs.find((e) => (e.assertions || []).some((a) => !a.passed)) || execs[0];
  if (!exec) throw new Error(`No execution found for ${bug.primaryTc}`);

  const htmlFile = path.join(TMP_DIR, `${bug.id}.html`);
  const pngFile = path.join(EV_BUGS_DIR, `${bug.id}.png`);
  fs.writeFileSync(htmlFile, renderCardHtml(bug, exec), "utf8");
  screenshotHtml(htmlFile, pngFile, 1280, 740);

  const failedAsserts = (exec.assertions || []).filter((a) => !a.passed);
  const md = `# ${bug.id} — ${bug.title}

| Thuộc tính | Giá trị |
| :--- | :--- |
| **Bug ID** | \`${bug.id}\` |
| **API / Endpoint** | ${bug.api} |
| **Yêu cầu liên quan** | ${bug.frSec} |
| **Mức độ nghiêm trọng (Severity)** | **${bug.severity}** |
| **Độ ưu tiên (Priority)** | **${bug.priority}** |
| **Nguồn phát hiện** | ${bug.discoveredBy} |
| **Test Case minh chứng chính** | \`${bug.primaryTc}\` |
| **Tất cả Test Case FAIL liên quan (${bug.linkedTcs.length})** | ${bug.linkedTcs.map((t) => `\`${t}\``).join(", ")} |
| **Môi trường kiểm thử** | \`http://localhost:3000\` (EShop Backend \`85af3ba\`, Node.js + SQLite 3, Header \`X-Student-Id: 23120233\`) |
| **Trạng thái** | Open *(Đã xác minh lặp lại 100% qua Newman)* |

---

## 1. Mô tả & Nguyên nhân gốc (Root Cause)

${bug.rootCause}

## 2. Các bước tái hiện (Steps to Reproduce)

1. Khởi động EShop Backend nguyên bản (\`cd backend && node server.js\`) tại \`http://localhost:3000\`.
2. Thực thi yêu cầu sau (hoặc chạy test case \`${bug.primaryTc}\` trong bộ \`EShop_HW06_23120233.postman_collection.json\`):
   \`\`\`bash
   ${bug.curl}
   \`\`\`

## 3. Kết quả mong đợi (Expected Result)

${bug.expected}

## 4. Kết quả thực tế quan sát được (Actual Result — Từ Newman Run thật)

- **Primary Request:** \`${(exec.primaryRequest || exec.request).method} ${(exec.primaryRequest || exec.request).url}\`${
    exec.hasPostConditionSubRequest
      ? `\n- **Post-Condition Verification Request:** \`${exec.request.method} ${exec.request.url}\``
      : ""
  }
- **HTTP Status:** \`${exec.response ? exec.response.code + " " + exec.response.status : "N/A"}\`
- **Content-Type:** \`${exec.response ? exec.response.contentType : "N/A"}\`
- **Response Body (trích thực tế):**
  \`\`\`
  ${exec.response ? exec.response.bodyPreview.slice(0, 700) : ""}
  \`\`\`
- **Newman Assertion thất bại:**
${failedAsserts.map((a) => `  - \`${a.assertion}\`: ${a.error}`).join("\n")}

## 5. Đề xuất khắc phục (Recommended Fix)

${bug.fix}

## 6. Bằng chứng chụp màn hình (Proof Screenshot)

![Bằng chứng ${bug.id}](../evidence/bugs/${bug.id}.png)
`;
  fs.writeFileSync(path.join(BUGS_DIR, `${bug.id}.md`), md, "utf8");
  metaOut.push({
    ...bug,
    actualStatus: exec.response ? exec.response.code : null,
    actualContentType: exec.response ? exec.response.contentType : "",
    actualBodyPreview: exec.response ? exec.response.bodyPreview.slice(0, 400) : "",
    failedAssertions: failedAsserts.map((a) => `${a.assertion}: ${a.error}`),
    screenshotRelPath: `HW06/evidence/bugs/${bug.id}.png`,
  });
}

// Screenshot Newman HTML reports
screenshotHtml(
  path.join(ROOT, "HW06", "newman", "newman-report-full.html"),
  path.join(EV_NEWMAN_DIR, "newman-full-summary.png"),
  1400,
  950
);
screenshotHtml(
  path.join(ROOT, "HW06", "newman", "newman-report-datadriven.html"),
  path.join(EV_NEWMAN_DIR, "newman-datadriven-summary.png"),
  1400,
  950
);

// Write BUG_SUMMARY.md (preserving live GitHub Issues map & screenshots when present)
const ghMapPath = path.join(BUGS_DIR, "github_issues_map.json");
const ghMap = new Map();
if (fs.existsSync(ghMapPath)) {
  for (const item of JSON.parse(fs.readFileSync(ghMapPath, "utf8"))) {
    ghMap.set(item.bugId, item);
  }
}
const hasGhIssues = ghMap.size === BUGS.length;
const counts = { Critical: 0, High: 0, Medium: 0 };
for (const b of BUGS) counts[b.severity]++;
const ghListPng = path.join(ROOT, "HW06", "evidence", "github-issues", "gh-issues-hw06-list.png");
const ghDetailPng = path.join(ROOT, "HW06", "evidence", "github-issues", "gh-issue-41-bug-api-01.png");

const summaryMd = `# Tổng hợp Báo cáo Lỗi API (Bug Summary — HW06 · \`23120233\`)

- **Hệ thống kiểm thử (SUT):** EShop Backend nguyên bản (\`commit 85af3ba\`, \`http://localhost:3000\`)
- **Tổng số lỗi thật đã xác minh (Verified Genuine Bugs):** **${BUGS.length}**
  - **Critical:** ${counts.Critical} (\`BUG-API-01\`, \`BUG-API-05\`, \`BUG-API-09\`)
  - **High:** ${counts.High} (\`BUG-API-02\`, \`BUG-API-04\`, \`BUG-API-06\`, \`BUG-API-07\`, \`BUG-API-10\`, \`BUG-API-11\`, \`BUG-API-12\`)
  - **Medium:** ${counts.Medium} (\`BUG-API-03\`, \`BUG-API-08\`, \`BUG-API-13\`, \`BUG-API-14\`)
- **Phân tách giá trị Human-in-the-Loop:** Có **6 lỗi AI hoàn toàn không bắt được ở bản gốc (0 TC AI-VALID/INCOMPLETE — chỉ lộ sau Human Extension hoặc sửa Audit \`INVALID\`)** (\`BUG-API-03\`, \`BUG-API-04\`, \`BUG-API-08\`, \`BUG-API-09\` *Critical*, \`BUG-API-10\`, \`BUG-API-13\`), **7 lỗi được đào sâu/nâng mức độ nghiêm trọng đáng kể sau Human Audit/Extension** (\`BUG-API-01\`, \`BUG-API-02\`, \`BUG-API-05\`, \`BUG-API-06\`, \`BUG-API-07\`, \`BUG-API-11\`, \`BUG-API-12\`), và **1 lỗi AI phát hiện trực tiếp qua prompt \`SEC-04\` (siết thêm URI scheme)** (\`BUG-API-14\`).
- **Trang GitHub Issues (lọc nhãn \`HW06\`):** [\`https://github.com/denny188/CSC13003-eshop/issues?q=is%3Aissue+label%3AHW06\`](https://github.com/denny188/CSC13003-eshop/issues?q=is%3Aissue+label%3AHW06)

---

## Bảng Tổng hợp 14 Lỗi API${hasGhIssues ? " & Liên kết GitHub Issues (`#41` – `#54`)" : ""}

| Bug ID |${hasGhIssues ? " GitHub Issue |" : ""} API | FR / SEC | Severity | Nguồn phát hiện | Số TC FAIL | Tóm tắt lỗi | Chi tiết |
| :---: |${hasGhIssues ? " :---: |" : ""} :--- | :--- | :---: | :--- | :---: | :--- | :---: |
${BUGS.map((b) => {
  const gi = ghMap.get(b.id);
  const issueNum = gi ? (gi.number ?? gi.issueNumber) : "";
  const ghCol = hasGhIssues ? ` [#${issueNum}](${gi.url}) |` : "";
  return `| **${b.id}** |${ghCol} ${b.api.replace(/API \d — /, "")} | ${b.frSec} | **${b.severity}** | ${b.discoveredBy} | ${b.linkedTcs.length} | ${b.title} | [${b.id}.md](${b.id}.md) |`;
}).join("\n")}

---

## Tổng kiểm đối chiếu số lượng TC FAIL

- **API 1 (\`GET /api/products\`):** \`5 + 4 + 6 = 15\` TC FAIL → 3 Bugs (\`BUG-API-01..03\`${hasGhIssues ? ", Issues `#41..#43`" : ""})
- **API 2 (\`POST /api/cart\`):** \`1 + 4 + 11 + 7 + 1 = 24\` TC FAIL → 5 Bugs (\`BUG-API-04..08\`${hasGhIssues ? ", Issues `#44..#48`" : ""})
- **API 3 (\`POST /api/admin/import-products\`):** \`1 + 2 + 6 + 3 + 4 + 3 = 19\` TC FAIL → 6 Bugs (\`BUG-API-09..14\`${hasGhIssues ? ", Issues `#49..#54`" : ""})
- **Tổng cộng:** **58 / 58 TC FAIL** được ánh xạ 100% vào **14 lỗi thật đã xác minh**.
${
  fs.existsSync(ghListPng) && fs.existsSync(ghDetailPng)
    ? `
---

## Ảnh chụp Trang GitHub Issues (\`label:HW06\`)

![Danh sách 14 GitHub Issues HW06](../evidence/github-issues/gh-issues-hw06-list.png)

### Ví dụ Chi tiết GitHub Issue \`#41\` (\`BUG-API-01\`) kèm Ảnh Minh chứng

![Chi tiết Issue #41 trên GitHub](../evidence/github-issues/gh-issue-41-bug-api-01.png)
`
    : ""
}`;

fs.writeFileSync(path.join(BUGS_DIR, "BUG_SUMMARY.md"), summaryMd, "utf8");
fs.writeFileSync(path.join(BUGS_DIR, "bugs_metadata.json"), JSON.stringify(metaOut, null, 2), "utf8");

console.log(`Generated ${BUGS.length} bug reports, 14 bug proof PNGs, and 2 Newman summary PNGs!`);
