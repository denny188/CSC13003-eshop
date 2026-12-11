# Báo cáo Chính HW04 – Kiểm thử Tự động Giao diện Web (EShop SUT)

- **Bài tập:** HW04 – Automation Testing (`HW04-AI`)
- **Môn học:** CSC13003 / CS423 – Kiểm thử Phần mềm (*Software Testing — AI-augmented · 2026*)
- **Sinh viên thực hiện:** Nguyễn Lê Hữu Điền (`23120233`)
- **Email:** `23120233@student.hcmus.edu.vn`
- **Public GitHub Repository:** [`https://github.com/denny188/CSC13003-eshop`](https://github.com/denny188/CSC13003-eshop) (Nhánh: [`hw04-23120233`](https://github.com/denny188/CSC13003-eshop/tree/hw04-23120233))
- **Hệ thống thử nghiệm (SUT):** EShop — Backend (`:3000`), Frontend Web (`:5173`), Web Admin (`:5174`) — **giữ nguyên 100% mã nguồn gốc** (`git diff 85af3ba` rỗng).
- **Nhãn định danh thực thi (§6 & §11):** `Run by: 23120233` kèm ISO-8601 timestamp thật trên toàn bộ HTML reports.

---

## 1. Xác định Phạm vi & Kế thừa Tính năng từ HW02 (§5)

Tuân thủ đúng quy định Mục 5 đề bài (*"Automate the same three (3) web features you selected in HW02 — one each from Pools A, B, and C. The Pool D (mobile) feature is not used"*), HW04 tự động hóa trọn vẹn bộ **3 tính năng web** đã chọn ở nhánh `hw02-23120233` (không trùng lặp giữa các thành viên nhóm như đã phân công từ HW02), đồng thời bổ sung **1 tính năng thứ tư (`FR-14`)** để chứng minh khả năng tái sử dụng end-to-end của Agent Skill (§7):

| Pool | Mã FR | Tên tính năng | Giao diện Web kiểm thử | Nguồn dữ liệu ngoài | Số TC tự động hóa | Tham chiếu HW02 |
| :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **Pool A** | **`FR-03`** | Quên mật khẩu & Đặt lại mật khẩu (2 bước) | Frontend Web (`:5173/forgot-password` & `/login`) | `data/fr03-forgot-password.json` | **16** | `HW02/FR-03` (34 TCs) |
| **Pool B** | **`FR-10`** | Trạng thái Đơn hàng (Order State Machine) | Web User (`:5173/profile`) + Web Admin (`:5174` tab Đơn hàng) | `data/fr10-order-state-machine.json` | **15** | `HW02/FR-10` (30 TCs) |
| **Pool C** | **`FR-15`** | Quản lý Sản phẩm (Product CRUD) | Web Admin (`:5174` tab Sản phẩm) | `data/fr15-product-crud.csv` | **16** | `HW02/FR-15` (26 TCs) |
| **Skill Demo (§7)** | **`FR-14`** | Quản lý Danh mục (Category CRUD) | Web Admin (`:5174` tab Danh mục) | `data/fr14-category-crud.csv` | **12** | Mở rộng tái sử dụng Skill |
| **TỔNG** | **3 + 1** | **Đủ 3 Pool Web + 1 Demo Skill** | **Cả 2 phân hệ Web User & Web Admin** | **2 JSON + 2 CSV (0 inline array)** | **47 chính (+12 skill = 59)** | **Vượt ngưỡng ≥ 12 TC/FR** |

---

## 2. Kiến trúc Khung Kiểm thử Tự động (Playwright TypeScript)

### 2.1. Ngăn xếp công nghệ & Thiết kế Page Object Model (POM)
- **Framework:** `@playwright/test` (`v1.52+`) viết bằng **TypeScript strict** (`HW04/automation/`).
- **3 Engine Trình duyệt độc lập:** `Chromium` (Chrome for Testing 160), `Firefox` (162.0), và `WebKit` (27.2 — Desktop Safari).
- **Kiến trúc POM (`HW04/automation/pages/`):** 6 lớp đóng gói tương tác giao diện tách rời khỏi logic test:
  - `ForgotPasswordPage.ts`: bao gói form 2 bước `/forgot-password`, trình bắt `window.alert()` không deadlock và bước đăng nhập xác minh `/login`.
  - `UserOrdersPage.ts`: đăng nhập Web User, điều hướng SPA qua navbar sang `/profile`, định vị dòng đơn hàng theo `#orderId` chính xác (`/^#<id>$/`).
  - `AdminBasePage.ts`, `AdminOrdersPage.ts`, `AdminProductsPage.ts`, `AdminCategoriesPage.ts`: đăng nhập Web Admin, chuyển tab sidebar, đọc toàn bộ bảng sản phẩm/danh mục để kiểm tra bất biến chéo dòng.
- **Data-Driven 100% từ tệp ngoài (`utils/dataLoader.ts`):**
  - `loadJsonDataset<T>()` cho luồng đa bước có cấu trúc (`FR-03`, `FR-10`).
  - `loadCsvDataset<T>()` chuẩn **RFC-4180** (hỗ trợ dấu phẩy trong ngoặc kép, dấu nháy thoát `""` và mở rộng token biên động `REPEAT:A:255`, `REPEAT:B:256`, `SPACES:5`) cho dữ liệu dạng bảng (`FR-15`, `FR-14`).
- **Cô lập dữ liệu kiểm thử (`utils/sutHelper.ts`):** Mỗi test case tự tạo tài khoản/đơn hàng riêng hoặc chụp snapshot ID trước khi chạy và dọn sạch trong `finally`, đảm bảo **0% nhiễu chéo** giữa các trình duyệt và giữ nguyên dữ liệu seed gốc.

### 2.2. Sáu Mẫu Assertion Phân Biệt Được Áp Dụng (§6 — yêu cầu ≥ 3)

| STT | Mẫu Assertion (Assertion Pattern) | API Playwright sử dụng | Ví dụ áp dụng thực tế trong bộ test |
| :-: | :--- | :--- | :--- |
| **1** | **DOM Visibility & Exact Text** | `toBeVisible()`, `toBeHidden()`, `toHaveText()`, `toContainText()` | Kiểm tra badge `"Đã xác nhận"` / `"Đang giao"` / `"Đã giao"`, nút `"Hủy đơn"` phải ẩn khi `shipping`, kiểm tra thiếu Step Indicator ở `FR-03`. |
| **2** | **HTML5 Attributes, CSS State & Element Count** | `toHaveAttribute()`, `toHaveClass()`, `toHaveCount()`, `toHaveValue()`, `validity.*` | Kiểm tra `type="email"`, `required`, màu badge `bg-indigo-100`/`bg-red-100`, số lượng nút hành động bằng `0` ở final state `canceled`/`delivered`, `<img>` XSS count `= 0`. |
| **3** | **Browser Native Dialog (`alert`) Interception** | `page.once('dialog', ...)` không deadlock | Xác minh thông điệp alert `"User not found"`, `"Mật khẩu quá yếu"`, `"Đổi mật khẩu thành công!"`, `"Hủy đơn thành công!"`, `"Bạn không phải là admin!"`. |
| **4** | **URL & Navigation Verification** | `expect(page).toHaveURL(...)` | Xác nhận điều hướng sau đổi mật khẩu về `/login`, sau đăng nhập về `/`, chuyển SPA sang `/profile`. |
| **5** | **Regex & Format Validation** | `expect(val).toMatch(...)` | Kiểm tra entropy OTP 6 chữ số `/^\d{6}$/` (`FR03-TC07`), định dạng tiền phân cách hàng nghìn `/^\d{1,3}([,.]\d{3})+\s*₫$/` (`FR15-TC16`), mã danh mục `/^#\d+$/`. |
| **6** | **Post-Condition & Cross-Row Data Integrity** | `page.reload()`, `getAllTableProducts()`, Backend API read-back | Kiểm tra lưu bền sau reload, đối chiếu mọi dòng sản phẩm không bị sửa phải giữ nguyên tên (`FR15-TC13`), đăng nhập bằng mật khẩu mới & kiểm tra OTP cũ bị vô hiệu hóa HTTP `400` (`FR03-TC15`). |

---

## 3. Kết quả Thực thi Đa Trình Duyệt (Chromium · Firefox · WebKit)

Toàn bộ bộ kiểm thử được chạy thật trực tiếp trên EShop SUT thông qua `HW04/automation/scripts/run-matrix.mjs`, tạo ra **9 báo cáo HTML độc lập** cho từng cặp `(feature × browser)` + **1 báo cáo HTML tổng hợp toàn suite (`full-suite`)** + **4 báo cáo HTML cho `FR-14` Agent Skill Demo** (tổng **14 HTML reports**). Mọi báo cáo đều hiển thị trực quan **`Run by: 23120233`** cùng **ISO-8601 timestamp thật**.

### 3.1. Bảng Kết quả 9+1 Browser Runs (3 Tính năng Chính)

| # | Mã lượt chạy (Run ID) | Tính năng | Trình duyệt | Tổng TC | Đạt (Pass) | Lỗi thật (Fail) | Flaky | Thời gian | Timestamp thực thi (ISO UTC) | Báo cáo HTML (`Run by: 23120233`) |
| :-: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| 1 | `fr03-chromium` | `FR-03` | Chromium | 16 | **10** | **6** | 0 | 31.9s | `2026-12-11T08:25:26.160Z` | `reports/html/fr03-chromium/index.html` |
| 2 | `fr03-firefox` | `FR-03` | Firefox | 16 | **10** | **6** | 0 | 57.4s | `2026-12-11T08:25:59.813Z` | `reports/html/fr03-firefox/index.html` |
| 3 | `fr03-webkit` | `FR-03` | WebKit | 16 | **10** | **6** | 0 | 44.1s | `2026-12-11T08:26:59.158Z` | `reports/html/fr03-webkit/index.html` |
| 4 | `fr10-chromium` | `FR-10` | Chromium | 15 | **12** | **3** | 0 | 31.6s | `2026-12-11T08:27:45.048Z` | `reports/html/fr10-chromium/index.html` |
| 5 | `fr10-firefox` | `FR-10` | Firefox | 15 | **12** | **3** | 0 | 46.0s | `2026-12-11T08:28:18.353Z` | `reports/html/fr10-firefox/index.html` |
| 6 | `fr10-webkit` | `FR-10` | WebKit | 15 | **12** | **3** | 0 | 53.0s | `2026-12-11T08:41:20.793Z` | `reports/html/fr10-webkit/index.html` |
| 7 | `fr15-chromium` | `FR-15` | Chromium | 16 | **9** | **7** | 0 | 29.1s | `2026-12-11T08:30:19.283Z` | `reports/html/fr15-chromium/index.html` |
| 8 | `fr15-firefox` | `FR-15` | Firefox | 16 | **9** | **7** | 0 | 56.2s | `2026-12-11T08:30:50.419Z` | `reports/html/fr15-firefox/index.html` |
| 9 | `fr15-webkit` | `FR-15` | WebKit | 16 | **9** | **7** | 0 | 43.3s | `2026-12-11T08:31:48.657Z` | `reports/html/fr15-webkit/index.html` |
| **10** | **`full-suite`** | **FR-03 + 10 + 15** | **All 3** | **141** | **93 (66.0%)** | **48 (34.0%)** | **0** | **6m 27s** | **`2026-12-11T08:42:15.519Z`** | **`reports/html/full-suite/index.html`** |

> **Nhận xét tính nhất quán đa trình duyệt:** Sau khi hoàn thiện Human Review (đặc biệt là bản sửa SPA navigation `d5e9e74` cho WebKit và cấu hình `NO_PROXY` cục bộ `5e6b559`), kết quả Pass/Fail trên **Chromium**, **Firefox** và **WebKit** đạt độ **đồng nhất 100.0%** trên toàn bộ 47 test cases chính (`31 Pass / 16 Fail` mỗi trình duyệt = `93 Pass / 48 Fail` toàn suite, `0 Flaky`). Toàn bộ 16 ca Fail mỗi trình duyệt đều tương ứng 1-1 với **14 lỗi thật** của EShop SUT.

![Playwright HTML Report — Full Multi-Browser Suite hiển thị rõ Run by: 23120233 và ISO Timestamp](evidence/reports/playwright-full-suite-report.png)

### 3.2. Chi tiết 47 Test Cases Chính & Trạng thái Thực thi

#### Pool A — `FR-03`: Quên mật khẩu & Đặt lại mật khẩu (16 TCs · 10 Pass / 6 Fail × 3 browsers)
- **Pass (10 TCs):** `FR03-TC03` (email rỗng bị `required` chặn), `FR03-TC05` (email chưa đăng ký báo `User not found`), `FR03-TC06` (XSS payload bị từ chối an toàn), `FR03-TC10` (mật khẩu 7 ký tự bị chặn), `FR03-TC11` (thiếu chữ hoa bị chặn), `FR03-TC12` (thiếu số bị chặn), `FR03-TC13` (OTP sai `0000`), `FR03-TC14` (OTP chữ `abcd`), `FR03-TC15` (E2E đổi mật khẩu bằng định dạng SUT chấp nhận `Reset 123A` → đăng nhập lại thành công → tái dùng OTP cũ bị backend trả `400`), `FR03-TC16` (nút `← Quay lại` quay về Bước 1).
- **Fail — Bắt lỗi SUT thật (6 TCs → 5 Bugs):** `FR03-TC01` (`BUG-HW04-FR03-03`), `FR03-TC02` & `FR03-TC04` (`BUG-HW04-FR03-02`), `FR03-TC07` (`BUG-HW04-FR03-01`), `FR03-TC08` (`BUG-HW04-FR03-03` & `BUG-HW04-FR03-04`), `FR03-TC09` (`BUG-HW04-FR03-05`).

#### Pool B — `FR-10`: Trạng thái Đơn hàng (15 TCs · 12 Pass / 3 Fail × 3 browsers)
- **Pass (12 TCs):** `FR10-TC01` (`pending → confirmed`), `FR10-TC02` (`confirmed → shipping`), `FR10-TC03` (`shipping → delivered`), `FR10-TC04` (full lifecycle E2E đồng bộ Web Admin → Web User `/profile`), `FR10-TC05` (Admin hủy `pending`), `FR10-TC06` (Admin hủy `confirmed`), `FR10-TC07` (User hủy `pending`), `FR10-TC08` (User hủy `confirmed`), `FR10-TC11` (Admin `delivered` có 0 nút), `FR10-TC12` (User `delivered` ẩn nút Hủy), `FR10-TC13` (User `canceled` ẩn nút Hủy), `FR10-TC14` (cô lập đơn hàng giữa User A & User B).
- **Fail — Bắt lỗi SUT thật (3 TCs → 3 Bugs):** `FR10-TC09` (`BUG-HW04-FR10-01` — User thấy & bấm được nút Hủy khi `shipping`), `FR10-TC10` (`BUG-HW04-FR10-02` — Admin thấy nút `Đánh dấu Đã giao` khi `canceled`), `FR10-TC15` (`BUG-HW04-FR10-03` — Stored XSS `<img>` qua `dangerouslySetInnerHTML`).

#### Pool C — `FR-15`: Quản lý Sản phẩm CRUD (16 TCs · 9 Pass / 7 Fail × 3 browsers)
- **Pass (9 TCs):** `FR15-TC01` (Create đầy đủ + lưu bền reload), `FR15-TC02` (BVA tên 1 ký tự), `FR15-TC03` (BVA tên 255 ký tự), `FR15-TC05` (tên rỗng bị `required` chặn), `FR15-TC10` (BVA giá `1`), `FR15-TC11` (giá lớn `999999999`), `FR15-TC12` (gán đúng danh mục `Laptop`), `FR15-TC14` (luồng `Sửa → Hủy sửa`), `FR15-TC15` (Xóa sản phẩm + lưu bền reload).
- **Fail — Bắt lỗi SUT thật (7 TCs → 6 Bugs):** `FR15-TC04` (`BUG-HW04-FR15-01` — chấp nhận tên 256 ký tự), `FR15-TC06` (`BUG-HW04-FR15-02` — chấp nhận tên 5 dấu cách), `FR15-TC07` (`BUG-HW04-FR15-03` — thiếu `required` ô giá), `FR15-TC08` & `FR15-TC09` (`BUG-HW04-FR15-04` — chấp nhận giá `0` và `-1000`), `FR15-TC13` (`BUG-HW04-FR15-05` — mass-overwrite tên mọi sản phẩm khi sửa 1 dòng), `FR15-TC16` (`BUG-HW04-FR15-06` — thiếu dấu phân cách hàng nghìn).

---

## 4. Phản biện, Rà soát Thủ công & Phân tích Khoảng trống AI (Human Review & Gap Analysis)

Đây là phần trọng tâm đánh giá năng lực **Bloom-AI G9.3 (Analyse)** và **G9.4 (Collaborate with AI)**. Toàn bộ quá trình sửa lỗi từ bản nháp AI sang bản chuẩn đều được lưu vết minh bạch trong lịch sử Git (12 commits trực tiếp sửa file `.spec.ts`):

| # | Sai sót / Điểm mù của AI | Biểu hiện thực tế quan sát được | Nguyên nhân gốc (*Why AI missed it*) | Khắc phục của Sinh viên (Commit) |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Selector dễ vỡ (`getByLabel`)** | 3/3 test nháp `FR-03` (`5a9af0f`) timeout 5s với lỗi `waiting for getByLabel('Nhập Email của bạn')`. | *Đặc thù SUT + Hạn chế mô hình:* AI mặc định áp dụng best-practice Accessibility của Playwright mà không đọc mã JSX `ForgotPassword.jsx` (nơi `<label>` không gắn `htmlFor`/`id`). | Chuyển sang `ForgotPasswordPage` POM với form-scoped locator ổn định (`4245139`). |
| **2** | **Deadlock khi `window.alert()` chạy đồng bộ** | `FR03-TC09` và `FR03-TC10` treo 10s tại `resetSubmitButton.click()` khi dùng `waitForEvent('dialog')` sau `click()`. | *Hạn chế mô hình (Browser Event Loop):* `ForgotPassword.jsx:28` gọi `alert()` đồng bộ bên trong `onSubmit` trước khi sự kiện click kết thúc; AI sinh mẫu `waitForEvent` phổ biến vốn chỉ an toàn cho `alert()` bất đồng bộ sau API. | Dùng `page.once('dialog', async d => { await d.accept(); resolve(d.message()); })` đăng ký trước khi `click()` ở toàn bộ 4 POM (`6fa641b`). |
| **3** | **Assertion yếu bỏ lọt lỗi Critical (`False Negative`)** | Bản nháp `FR-15` (`e5d56bd`) chỉ kiểm tra `expect(table).toContainText('Updated Demo Product')` nên **PASS giả** ngay cả khi toàn bộ bảng bị ghi đè tên! | *Chất lượng prompt + Thiên kiến Happy Path:* Khi chỉ yêu cầu "test sửa sản phẩm", AI kiểm tra dữ liệu mới tồn tại mà bỏ qua điều kiện bất biến của đặc tả FR-15 (*"các sản phẩm khác giữ nguyên"*). | Đọc toàn bộ bảng `getAllTableProducts()` trước và sau khi sửa để khẳng định từng sản phẩm seed còn nguyên vẹn (`5436313`), bắt trọn `BUG-HW04-FR15-05`. |
| **4** | **Dữ liệu inline, `waitForTimeout()` và thiếu cô lập trạng thái** | Cả 3 bản nháp AI đều hardcode mảng dữ liệu, dùng `waitForTimeout(1000)`, dùng chung `test@eshop.com`, chọn `.first()` trên bảng đơn hàng rỗng và không xóa bản ghi tạo ra. | *Thiên kiến mẫu demo ngắn:* LLM ưu tiên code ngắn chạy minh họa thay vì kiến trúc data-driven cô lập chạy lặp lại được trên 3 trình duyệt dùng chung 1 DB SQLite. | Tách 100% data ra `.json`/`.csv` (`647af2e`, `59e6a03`, `db3d289`), bỏ sạch `waitForTimeout`, cô lập user/order/snapshot ID và dọn trong `finally`. |
| **5** | **Khác biệt hành vi giữa 3 engine trình duyệt (Firefox & WebKit)** | (a) Firefox/WebKit bị từ chối `:5174` vì không tự bỏ qua `http_proxy` cho `localhost` như Chromium; (b) WebKit lỗi 4 test `/profile` ở `FR-10` do `page.goto('/profile')` reload cứng gây race condition `AuthContext`. | *Đặc thù đa trình duyệt ngoài tầm suy luận tĩnh:* Những khác biệt về mạng loopback và hydration vòng đời React chỉ lộ diện khi chạy thật trên đủ 3 engine Blink/Gecko/WebKit. | Thiết lập `NO_PROXY=localhost,127.0.0.1,::1` (`5e6b559`) và chuyển `UserOrdersPage` sang điều hướng SPA qua navbar `a[href="/profile"]` (`d5e9e74`). |
| **6** | **Lệch tiêu đề worker do ISO timestamp động** | Đưa `new Date().toISOString()` trực tiếp vào chuỗi `test.describe(...)` làm worker process báo `Test not found in the worker process`. | *Đặc thù kiến trúc multi-process của Playwright:* Coordinator và Worker nạp file spec ở hai thời điểm lệch nhau vài mili-giây. | Giữ tiêu đề `test.describe` tĩnh `[Run by: 23120233]`, đóng băng `HW04_RUN_TIMESTAMP` trong `playwright.config.ts` và gắn vào `metadata`, `annotations`, banner HTML (`6fa641b`, `5e6b559`). |

### Minh họa `git diff` thực tế từ Human Review (`5a9af0f` → `4245139` ở `FR-03`)

```diff
-// Initial AI-generated draft for FR-03 (before Human Review & Data-Driven refactor)
-const inlineEmails = [
-  { id: 'FR03-DRAFT-01', email: 'test@eshop.com', shouldSucceed: true },
-];
-await page.getByLabel('Nhập Email của bạn').fill(row.email);
-await page.getByRole('button', { name: 'Lấy mã OTP' }).click();
-await page.waitForTimeout(1000);
+// Human Review Pass 1: POM locators, isolated user fixture, deterministic SRS regex
+const user = await registerIsolatedUser(request, 'fr03-rev1');
+const fp = new ForgotPasswordPage(page);
+await fp.goto();
+const otp = await fp.requestOtpExpectSuccess(user.email);
+expect(otp).toMatch(/^\d{6}$/);
```

---

## 5. Các Test Case HW02 Không Thể Tự Động Hóa Thuần Giao Diện Web (§6)

Theo yêu cầu Mục 6 (*"Document any test cases you could not automate and explain why"*), các ca kiểm thử từ `HW02` thuộc tầng cơ sở dữ liệu hoặc tầng API trực tiếp dưới đây **không thể kiểm chứng thuần túy qua thao tác trình duyệt Web UI**:

| Tính năng | Mã TC HW02 không tự động hóa Web UI | Lý do kỹ thuật không tự động hóa qua Web UI | Tầng kiểm thử phù hợp |
| :---: | :--- | :--- | :--- |
| **`FR-03`** | `TC-FR03-DT-008` (Kiểm tra hash mật khẩu trong bảng `users` — `SEC-01`) | Trình duyệt web không có quyền truy cập trực tiếp tệp SQLite `backend/database.sqlite` để đọc cột `password` xem lưu plaintext hay bcrypt. | Database Inspection / Security Audit |
| **`FR-03`** | `TC-FR03-BV-002` (Bypass client regex gọi thẳng `POST /api/reset-password` với mật khẩu yếu) | Frontend chặn bằng `flawedStrongPasswordRegex` trước khi gửi request nên thao tác qua UI không thể đưa payload vượt qua client tới backend. | API Testing (Postman/Newman — HW06) |
| **`FR-03`** | Kiểm tra hết hạn OTP theo thời gian thực (`SEC-07`) | Bảng `users` trong `database.js` không có cột `reset_token_expires` và hệ thống không có cơ chế đồng hồ giả lập thời gian hết hạn OTP. | Code Review / Unit Test Backend |
| **`FR-10`** | Các cặp chuyển trạng thái không có nút trên UI (`pending → delivered`, `shipping → confirmed`, `delivered → pending`) và gọi API Admin bằng token User (`SEC-03`) | Giao diện Web Admin chỉ render các nút ứng với trạng thái hiện tại, không cung cấp dropdown tùy ý để gửi mọi cặp trong ma trận 5×5, và Web Admin chặn đăng nhập tài khoản User ngay tại màn hình Login. | API State-Machine & Authorization Testing |
| **`FR-15`** | `TC-FR15-DT-013..016` (Gọi `POST/PUT/DELETE /api/products` không JWT / bằng User JWT) & `TC-FR15-DT-010` (`category_id = 9999` không tồn tại) | Thẻ `<select>` danh mục trên Web Admin chỉ liệt kê các danh mục đang tồn tại trong DB; thao tác chuột thông thường không thể gửi `category_id` rác hoặc bỏ qua header JWT nếu không dùng công cụ API. | API Security & Validation Testing |

---

## 6. Tổng hợp Báo cáo Lỗi & GitHub Issues (`#55`–`#69`) (§6)

Toàn bộ **15 lỗi phân biệt** (14 lỗi thuộc 3 tính năng chính + 1 lỗi từ `FR-14` Agent Skill Demo) đều tái hiện 100% đồng nhất trên cả 3 trình duyệt, đã được lập báo cáo chi tiết tại [`HW04/bugs/BUG_SUMMARY.md`](bugs/BUG_SUMMARY.md) (15 file `HW04/bugs/BUG-HW04-*.md` + 15 ảnh tại `HW04/evidence/failures/`) và **đăng đầy đủ lên GitHub Issues [`#55`–`#69`](https://github.com/denny188/CSC13003-eshop/issues?q=is%3Aissue+label%3Ahw04-automation)** kèm nhãn phân loại và ảnh chụp lỗi Playwright nhúng trực tiếp:

- **4 lỗi Critical:** `BUG-HW04-FR03-05` ([#59](https://github.com/denny188/CSC13003-eshop/issues/59) — Regex mật khẩu đòi khoảng trắng), `BUG-HW04-FR10-02` ([#61](https://github.com/denny188/CSC13003-eshop/issues/61) — Chuyển `canceled → delivered`), `BUG-HW04-FR10-03` ([#62](https://github.com/denny188/CSC13003-eshop/issues/62) — Stored XSS qua `dangerouslySetInnerHTML` trên Admin Orders), `BUG-HW04-FR15-05` ([#67](https://github.com/denny188/CSC13003-eshop/issues/67) — Sửa 1 sản phẩm làm ghi đè tên toàn bộ bảng sản phẩm).
- **5 lỗi High:** `BUG-HW04-FR03-01` ([#55](https://github.com/denny188/CSC13003-eshop/issues/55) — OTP chỉ 4 số), `BUG-HW04-FR03-04` ([#58](https://github.com/denny188/CSC13003-eshop/issues/58) — Thiếu trường Xác nhận mật khẩu), `BUG-HW04-FR10-01` ([#60](https://github.com/denny188/CSC13003-eshop/issues/60) — User tự hủy được đơn đang `shipping`), `BUG-HW04-FR15-03` ([#65](https://github.com/denny188/CSC13003-eshop/issues/65) — Ô giá thiếu `required`), `BUG-HW04-FR15-04` ([#66](https://github.com/denny188/CSC13003-eshop/issues/66) — Chấp nhận giá `0` và âm `-1000`).
- **5 lỗi Medium:** `BUG-HW04-FR03-02` ([#56](https://github.com/denny188/CSC13003-eshop/issues/56) — Email dùng `type="text"`), `BUG-HW04-FR03-03` ([#57](https://github.com/denny188/CSC13003-eshop/issues/57) — Thiếu Step Indicator & nút Quay lại đăng nhập), `BUG-HW04-FR15-01` ([#63](https://github.com/denny188/CSC13003-eshop/issues/63) — Chấp nhận tên 256 ký tự), `BUG-HW04-FR15-02` ([#64](https://github.com/denny188/CSC13003-eshop/issues/64) — Chấp nhận tên chỉ chứa khoảng trắng), `BUG-HW04-FR14-01` ([#69](https://github.com/denny188/CSC13003-eshop/issues/69) — Form Danh mục thiếu `required` và chấp nhận tên rỗng/khoảng trắng).
- **1 lỗi Low:** `BUG-HW04-FR15-06` ([#68](https://github.com/denny188/CSC13003-eshop/issues/68) — Cột Giá bảng Sản phẩm Admin thiếu dấu phân cách hàng nghìn).

![Bằng chứng 15 GitHub Issues HW04 (#55-#69) trên denny188/CSC13003-eshop](evidence/github-issues/01-github-issues-hw04-list.png)

*(Xem đầy đủ bảng chi tiết, ảnh chụp lỗi Playwright và ảnh chụp các Issue chi tiết `#67`, `#60` tại [`HW04/bugs/BUG_SUMMARY.md`](bugs/BUG_SUMMARY.md)).*

---

## 7. Agent Skill Tái Sử Dụng (`hw04-web-automation-generator`) & Kết quả Demo `FR-14` (§7)

Để hệ thống hóa toàn bộ bài học từ Human Review thành quy trình tái sử dụng cho các bài toán kiểm thử web tương lai, tôi xây dựng Agent Skill tại [`.agent/skills/hw04-web-automation-generator/SKILL.md`](../.agent/skills/hw04-web-automation-generator/SKILL.md) cùng công cụ CLI [`generate_web_suite.mjs`](../.agent/skills/hw04-web-automation-generator/scripts/generate_web_suite.mjs) (tài liệu kiến trúc chi tiết tại [`HW04/agent-skill/design.md`](agent-skill/design.md)).

### Kết quả Kiểm định Tĩnh (Static Quality Gate `QG-01..QG-06`) & Chạy thật trên `FR-14`
- **Static Quality Gate (`HW04/agent-skill/quality-gate-audit.json`):** Toàn bộ **4/4 bộ spec** (`fr03`, `fr10`, `fr15`, `fr14`) đều đạt **PASS 6/6 luật** (dữ liệu ngoài, `>= 12` TCs, `>= 3` mẫu assertion, 0 `waitForTimeout`, 0 XPath tuyệt đối, có `Run by: 23120233` + ISO timestamp).
- **Kết quả thực thi end-to-end `FR-14` (Category CRUD — 12 TCs × 3 trình duyệt = 36 lượt chạy):**
  - `fr14-chromium`: **10 Pass / 2 Fail** (`18.2s`, `2026-12-11T08:22:08.678Z`)
  - `fr14-firefox`: **10 Pass / 2 Fail** (`29.2s`, `2026-12-11T08:22:28.470Z`)
  - `fr14-webkit`: **10 Pass / 2 Fail** (`36.0s`, `2026-12-11T08:22:59.387Z`)
  - `fr14-skill-demo` (All 3 Browsers): **30 Pass / 6 Fail** (`83.2s`, `2026-12-11T08:23:37.238Z`) — phát hiện nhất quán lỗi `BUG-HW04-FR14-01` trên cả 3 trình duyệt!

![Playwright HTML Report — FR-14 Category CRUD Agent Skill Demo (3 Browsers)](evidence/reports/playwright-fr14-skill-report.png)

---

## 8. Kết luận & Trạng thái Nộp bài

- Toàn bộ **12 commits** trực tiếp tạo/sửa các tệp `.spec.ts` (vượt ngưỡng tối thiểu 8 của §12) đã được lưu trữ trên nhánh công khai [`hw04-23120233`](https://github.com/denny188/CSC13003-eshop/tree/hw04-23120233) và xuất chi tiết tại [`HW04/git_commit_log.txt`](git_commit_log.txt).
- **Lưu ý phạm vi:** Phần quay video demo (Task 2 — 15 điểm) không thực hiện trong đợt nộp này và được phản ánh trung thực `0 / 15` trong bảng tự đánh giá tại [`HW04/README.md`](README.md).
