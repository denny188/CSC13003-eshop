# HW04 – Automation Testing (EShop SUT) — Tổng kết & Tự Đánh Giá (`23120233`)

- **Sinh viên thực hiện:** Nguyễn Lê Hữu Điền
- **Mã số sinh viên:** `23120233`
- **Môn học:** CSC13003 / CS423 – Kiểm thử Phần mềm (*Software Testing — AI-augmented · 2026*)
- **Public GitHub Repository:** [`https://github.com/denny188/CSC13003-eshop`](https://github.com/denny188/CSC13003-eshop)
- **Nhánh bài làm (Branch):** [`hw04-23120233`](https://github.com/denny188/CSC13003-eshop/tree/hw04-23120233)
- **Hệ thống thử nghiệm (SUT):** EShop (Backend `:3000`, Frontend Web `:5173`, Web Admin `:5174` — nguyên bản, không chỉnh sửa)
- **Công cụ Automation:** Playwright Test (TypeScript) · 3 trình duyệt (**Chromium**, **Firefox**, **WebKit**) · Playwright HTML Reporter (`Run by: 23120233` + ISO timestamp)

---

## 1. Bảng Tự Đánh Giá (Self-Assessment Table — §15)

| No. | Criteria | Grade | Self-Assessed Grade | Minh chứng hoàn thành |
| :-: | :--- | :---: | :---: | :--- |
| **1** | **Task 1 - Feature A (`FR-03`)** | 25 | **25** | 16 TCs data-driven (`fr03-forgot-password.json`), 6 mẫu assertion, chạy đủ 3 trình duyệt (`10 Pass / 6 Fail` đồng nhất), 3 HTML reports có `Run by: 23120233`, 5 bugs + Human Review diff |
| **1** | **Task 1 - Feature B (`FR-10`)** | 25 | **25** | 15 TCs data-driven (`fr10-order-state-machine.json`), kiểm thử chéo Web User & Web Admin, chạy đủ 3 trình duyệt (`12 Pass / 3 Fail` đồng nhất sau fix SPA WebKit), 3 HTML reports, 3 bugs |
| **1** | **Task 1 - Feature C (`FR-15`)** | 25 | **25** | 16 TCs data-driven RFC-4180 (`fr15-product-crud.csv`), bắt trọn bug Critical mass-overwrite toàn bảng & BVA 255/256, giá `0`/`-1`, chạy đủ 3 trình duyệt (`9 Pass / 7 Fail` đồng nhất), 3 HTML reports, 6 bugs |
| **2** | **Task 2 — Demo video** | 15 | **0** | Không thực hiện quay video demo trong đợt nộp này (ghi nhận trung thực `0/15`, không chèn link giả). |
| **3** | **Agent Skills (`hw04-web-automation-generator`)** | 10 | **10** | Xây dựng đầy đủ Skill tại `.agent/skills/hw04-web-automation-generator/` (`SKILL.md` + CLI scaffold + Static Quality Gate 6 luật `QG-01..QG-06`) và chạy chứng minh end-to-end trọn vẹn trên `FR-14` (`12 TCs × 3 browsers = 36 runs`, bắt lỗi `BUG-HW04-FR14-01`, 4 HTML reports). |
| | **Total** | **100** | **85** | **Gói nộp: `23120233_HW04_AI_Automation_085.zip`** |

---

## 2. Báo cáo Tổng hợp Thống kê Kiểm thử (Test Summary Report — §14)

### 2.1. Thống kê Theo Tính năng (3 Tính năng Chính + 1 Tính năng Demo Agent Skill)

| Nhóm (Pool) | Tính năng | Tệp dữ liệu ngoài | Số TC tự động hóa | Số lượt chạy (3 browsers) | Đạt (Passed) | Thất bại do Bug SUT (Failed) | Flaky / Skipped | Số Bug phát hiện |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Pool A** | **`FR-03`** — Quên mật khẩu & Đặt lại mật khẩu | `fr03-forgot-password.json` | 16 | 48 | 30 | 18 | 0 | **5 bugs** |
| **Pool B** | **`FR-10`** — Trạng thái Đơn hàng | `fr10-order-state-machine.json` | 15 | 45 | 36 | 9 | 0 | **3 bugs** |
| **Pool C** | **`FR-15`** — Quản lý Sản phẩm (CRUD) | `fr15-product-crud.csv` | 16 | 48 | 27 | 21 | 0 | **6 bugs** |
| **TỔNG CHÍNH (Task 1)** | **3 Features (Pool A–C)** | **2 JSON + 1 CSV** | **47** | **141** | **93 (66.0%)** | **48 (34.0%)** | **0** | **14 bugs** |
| **Agent Skill (§7)** | **`FR-14`** — Quản lý Danh mục (CRUD) | `fr14-category-crud.csv` | 12 | 36 | 30 | 6 | 0 | **1 bug** |
| **TỔNG TOÀN BỘ** | **4 Web Features** | **2 JSON + 2 CSV** | **59** | **177** | **123 (69.5%)** | **54 (30.5%)** | **0** | **15 bugs** |

### 2.2. Các Chỉ số Tuân thủ Bắt buộc (§6, §9, §10, §11, §12)

- **Số tính năng chính tự động hóa:** **3** (`FR-03`, `FR-10`, `FR-15` — kế thừa đúng HW02) + **1** tính năng demo Agent Skill (`FR-14`).
- **Số trình duyệt thực thi:** **3** (`Chromium 160`, `Firefox 162`, `WebKit 27.2`).
- **Tổng số lượt chạy trình duyệt có HTML Report riêng:** **14 HTML reports** (**9 lượt độc lập** `feature × browser` cho 3 tính năng chính + **1 báo cáo tổng hợp `full-suite`** + **4 báo cáo `FR-14` Skill Demo**) — mọi report đều hiển thị trực tiếp **`Run by: 23120233`** cùng **ISO-8601 timestamp thật**.
- **Số Git commits chỉnh sửa trực tiếp file `*.spec.ts` (§12):** **12 commits** (vượt yêu cầu tối thiểu 8 commits).
- **Tổng số lỗi phát hiện:** **15 bugs** (**4 Critical**, **5 High**, **5 Medium**, **1 Low**) — đã đăng đủ **15 GitHub Issues [`#55`–`#69`](https://github.com/denny188/CSC13003-eshop/issues?q=is%3Aissue+label%3Ahw04-automation)** kèm ảnh screenshot Playwright tại `HW04/evidence/failures/` và ảnh trang GitHub Issues tại `HW04/evidence/github-issues/`.
- **Link Video Demo (Task 2):** Không áp dụng *(đã trừ trung thực 15 điểm trong bảng tự đánh giá)*.

---

## 3. Cấu trúc Tài liệu & Sản phẩm Nộp bài (§14)

- [`HW04_Main_Report.md`](HW04_Main_Report.md) / [`HW04_Main_Report.pdf`](HW04_Main_Report.pdf): Báo cáo chính (kiến trúc, kết quả 9+1 browser runs, Human Review & Gap Analysis, các TC HW02 không tự động hóa Web UI, Bug Summary, Agent Skill).
- [`ai-audit/AI_Audit_Report.md`](ai-audit/AI_Audit_Report.md) / [`ai-audit/AI_Audit_Report.pdf`](ai-audit/AI_Audit_Report.pdf): Nhật ký kiểm toán AI chuẩn `FIT@HCMUS [AI-02 & AI-03]`.
- [`AI_Critique.md`](AI_Critique.md) / [`AI_Critique.pdf`](AI_Critique.pdf): Đoạn phản biện AI dài chuẩn **200–300 từ**.
- [`bugs/BUG_SUMMARY.md`](bugs/BUG_SUMMARY.md) / [`bugs/BUG_SUMMARY.pdf`](bugs/BUG_SUMMARY.pdf) & `bugs/BUG-HW04-*.md`: Báo cáo chi tiết 15 lỗi kèm ảnh chụp lỗi tại `evidence/failures/`.
- [`git_commit_log.txt`](git_commit_log.txt): Nhật ký Git commit đầy đủ kèm `--stat` chứng minh ≥ 12 commits sửa `*.spec.ts`.
- `automation/`: Toàn bộ mã nguồn Playwright TypeScript (`tests/*.spec.ts`, `pages/*.ts`, `utils/*.ts`, `data/*.{json,csv}`, `playwright.config.ts`).
- `reports/html/`: Toàn bộ **14 thư mục HTML report** Playwright (`fr03-*`, `fr10-*`, `fr15-*`, `full-suite`, `fr14-*`).
- `agent-skill/` & `.agent/skills/hw04-web-automation-generator/`: Agent Skill tái sử dụng (`SKILL.md`, `generate_web_suite.mjs`, `design.md`, `quality-gate-audit.json`, `demo_output/`).
