# Báo cáo Tích hợp CI/CD — GitHub Actions & Newman (`HW06` · `23120233`)

- **Sinh viên thực hiện:** Nguyễn Lê Hữu Điền (`23120233`)
- **Repository công khai:** [`https://github.com/denny188/CSC13003-eshop`](https://github.com/denny188/CSC13003-eshop) (nhánh `hw06-23120233`)
- **File cấu hình Workflow:** [`.github/workflows/api-tests.yml`](../../.github/workflows/api-tests.yml)
- **Trang tổng quan GitHub Actions:** [`https://github.com/denny188/CSC13003-eshop/actions?query=branch%3Ahw06-23120233`](https://github.com/denny188/CSC13003-eshop/actions?query=branch%3Ahw06-23120233)

---

## 1. Kiến trúc & Cấu hình Pipeline (`.github/workflows/api-tests.yml`)

Pipeline GitHub Actions được cấu hình chạy tự động trên runner `ubuntu-latest` mỗi khi có sự kiện `push`, `pull_request` vào nhánh `hw06-23120233`, hoặc kích hoạt thủ công (`workflow_dispatch`):

1. **Checkout & Runtime (`actions/checkout@v4`, `actions/setup-node@v4`):** Cài đặt Node.js 20 và mã nguồn dự án.
2. **Dependencies Setup:** Cài đặt dependencies cho EShop Backend (`cd backend && npm install --no-audit --no-fund`) cùng `newman` và `newman-reporter-htmlextra`.
3. **Khởi động SUT & Health Check:** Khởi chạy `node backend/server.js > backend-ci.log 2>&1 &`, lưu PID và thăm dò sẵn sàng (`curl -sf -H "X-Student-Id: 23120233" http://localhost:3000/api/products`) tối đa 30 giây.
4. **Thực thi Newman (135 Test Cases):** Chạy toàn bộ bộ kiểm thử `HW06/postman/EShop_HW06_23120233.postman_collection.json` với môi trường `HW06/postman/EShop_CI.postman_environment.json`, xuất báo cáo CLI và `newman-ci-report.html`. Mọi request tự động gắn header `X-Student-Id: 23120233`.
5. **Cleanup & Artifact Upload (`if: always()`):** Dừng tiến trình nền `server.pid` và tải lên artifact `newman-ci-report-23120233` (`newman-ci-report.html` + `backend-ci.log`) bất kể pipeline PASS hay FAIL.

---

## 2. Tổng hợp 2 Sample Commits & Kết quả Thực thi Thật trên GitHub Actions (§6)

Để đảm bảo bộ kiểm thử chính chạy trên **SUT nguyên bản (`85af3ba`)** phản ánh trung thực 14 lỗi thật nhưng vẫn đáp ứng trọn vẹn yêu cầu 2 lần chạy mẫu của §6 (*một commit ALL PASS và một commit 1 TEST CASE FAIL*), quy trình 3 commit minh bạch được thực hiện trên nhánh `hw06-23120233`:

| Mẫu CI | Mục tiêu | Commit SHA | Commit Message | Trạng thái Actions | Thống kê Newman trên CI | Liên kết Trực tiếp |
| :---: | :--- | :---: | :--- | :---: | :--- | :--- |
| **Sample 1** | **ALL PASS** *(100% pass)* | [`505218c`](https://github.com/denny188/CSC13003-eshop/commit/505218c9769c888b287c30272b5b0915c69e710f) | `ci(demo-pass): temporarily patch SUT defects to verify all-passing CI run` | **✅ Success** (`24s`) | `162` requests, **`359 / 359` assertions PASS (`0` failed)**, `135 / 135` TCs PASS | [Actions Run #46866280963](https://github.com/denny188/CSC13003-eshop/actions/runs/46866280963) |
| **Sample 2** | **1 FAIL** *(đúng 1 TC fail)* | [`2778cfa`](https://github.com/denny188/CSC13003-eshop/commit/2778cfa6a3fec1cfe8b4ca86c01f7f632c04a488) | `ci(demo-fail): reintroduce single name-length defect to verify 1-test failure in CI` | **❌ Failure** (`22s`) | `162` requests, **`357 / 359` assertions PASS (`2` failed thuộc duy nhất `TC-IMP-13`)**, `134` PASS / **`1` FAIL** | [Actions Run #46866460247](https://github.com/denny188/CSC13003-eshop/actions/runs/46866460247) |
| **Restore** | **Khôi phục SUT gốc** | [`a0159c1`](https://github.com/denny188/CSC13003-eshop/commit/a0159c1826e632f5f43e80e34968a5642789f9db) | `chore(sut): restore original unpatched backend/server.js` | *(SUT sạch `85af3ba`)* | `git diff 85af3ba -- backend/server.js` trống 100% | [Commit a0159c1](https://github.com/denny188/CSC13003-eshop/commit/a0159c1826e632f5f43e80e34968a5642789f9db) |

---

## 3. Bằng chứng Chụp Màn Hình & Nhật ký Thực thi Trực tiếp

### 3.1. Tổng quan danh sách Workflow Runs trên nhánh `hw06-23120233`

![Tổng quan GitHub Actions HW06](../evidence/cicd/gh-actions-overview.png)

### 3.2. Sample Commit 1 — ALL PASS (`505218c`, Run `#46866280963`)

- **Nội dung thay đổi:** Áp dụng bản vá tạm thời cho toàn bộ 14 lỗi phát hiện ở 3 API trên `backend/server.js` (truy vấn an toàn + Unicode tiếng Việt, kiểm tra giá/số lượng/trùng dòng/xóa giỏ sau checkout, phân quyền `requireAdmin`, giao dịch nguyên tử `BEGIN TRANSACTION`/`ROLLBACK`, kiểm tra độ dài/XSS/JSON error handler).
- **Trích nguyên văn log Newman từ GitHub Actions Job `#143408404461`:**
  ```text
  ┌─────────────────────────┬─────────────────┬─────────────────┐
  │                         │        executed │          failed │
  ├─────────────────────────┼─────────────────┼─────────────────┤
  │              iterations │               1 │               0 │
  │                requests │             162 │               0 │
  │            test-scripts │             149 │               0 │
  │      prerequest-scripts │             160 │               0 │
  │              assertions │             359 │               0 │
  └─────────────────────────┴─────────────────┴─────────────────┘
  total run duration: 2.8s | average response time: 2ms
  ```

![GitHub Actions Run 1 ALL PASS](../evidence/cicd/gh-actions-run1-all-pass.png)

### 3.3. Sample Commit 2 — SINGLE TEST CASE FAILURE (`2778cfa`, Run `#46866460247`)

- **Nội dung thay đổi:** Tái kích hoạt duy nhất 1 khiếm khuyết biên — vô hiệu hóa kiểm tra `row.name.trim().length > 255` trong `POST /api/admin/import-products` (vi phạm ràng buộc độ dài tên sản phẩm tối đa 255 ký tự của FR-15).
- **Kết quả phát hiện hồi quy tức thì:** Toàn bộ `134 / 135` test case còn lại đều PASS; **duy nhất 1 test case `TC-IMP-13`** (*`[Domain BVA] Exceeding upper boundary: name length 256 chars (> 255)`*) FAIL và làm đỏ pipeline với exit code `1`.
- **Trích nguyên văn log Newman từ GitHub Actions Job `#143409033002`:**
  ```text
  ┌─────────────────────────┬─────────────────┬─────────────────┐
  │                         │        executed │          failed │
  ├─────────────────────────┼─────────────────┼─────────────────┤
  │              iterations │               1 │               0 │
  │                requests │             162 │               0 │
  │            test-scripts │             149 │               0 │
  │      prerequest-scripts │             160 │               0 │
  │              assertions │             359 │               2 │
  └─────────────────────────┴─────────────────┴─────────────────┘
  1. AssertionError  Status code is 400 Bad Request
     expected [ 400 ] to include 200
     inside "03 - API 3: POST /api/admin/import-products (FR-16) / TC-IMP-13 | [Domain BVA] Exceeding upper boundary: name length 256 chars (> 255)"
  2. AssertionError  Error response is JSON with {error: string} and no HTML stack trace
     inside "03 - API 3: POST /api/admin/import-products (FR-16) / TC-IMP-13 | [Domain BVA] Exceeding upper boundary: name length 256 chars (> 255)"
  ```

![GitHub Actions Run 2 ONE FAIL](../evidence/cicd/gh-actions-run2-one-fail.png)

---

## 4. Nhận xét Giá trị của CI/CD trong Kiểm thử API

Việc tích hợp Newman vào GitHub Actions chứng minh khả năng **phát hiện hồi quy tự động trong dưới 25 giây** cho mỗi commit: khi chỉ một điều kiện biên đơn lẻ (`name > 255`) bị bỏ quên ở `2778cfa`, pipeline lập tức khóa đỏ và định vị chính xác tới `TC-IMP-13`, đồng thời đính kèm file báo cáo HTML artifact (`newman-ci-report.html`) để lập trình viên chẩn đoán mà không cần dựng lại môi trường cục bộ.
