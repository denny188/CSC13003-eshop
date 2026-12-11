# Thiết kế Agent Skill: `hw04-web-automation-generator` (§7)

- **Mã kỹ năng (Skill Name):** `hw04-web-automation-generator`
- **Vị trí lưu trữ:** `.agent/skills/hw04-web-automation-generator/`
- **Mục tiêu (§7 HW04):** Tái sử dụng trọn vẹn quy trình **AI-First → Human Review → Static Quality Gate → Multi-Browser Execution** cho mọi tính năng web mới trên EShop (và các ứng dụng React/SPA tương tự) mà không lặp lại các sai sót kinh điển của LLM.

---

## 1. Kiến trúc Pipeline 6 Bước

```mermaid
flowchart LR
    SPEC["1. Feature Spec JSON<br/>(Routes, DOM Selectors, >=12 TCs)"]
    CLI["2. generate_web_suite.mjs<br/>(--spec --student-id --out)"]
    OUT["3. Generated Artifacts<br/>CSV Dataset + TS Spec + [AI-02] Stub"]
    REV["4. Human Review & POM Binding<br/>(Strict SRS Oracles + Isolation)"]
    QG["5. Static Quality Gate (--audit-dir)<br/>QG-01..QG-06 Deterministic Checks"]
    RUN["6. 3-Browser Playwright Matrix<br/>Chromium | Firefox | WebKit + HTML Reports"]

    SPEC --> CLI --> OUT --> REV --> QG --> RUN
```

---

## 2. Bộ 6 Luật Kiểm định Tĩnh (Deterministic Static Quality Gate)

| Luật | Tiêu chí kiểm định | Lỗi AI thường gặp được ngăn chặn |
| :---: | :--- | :--- |
| **`QG-01`** | Bắt buộc dùng `loadJsonDataset` hoặc `loadCsvDataset` | AI tự viết mảng dữ liệu inline ngay trong file `.spec.ts` (vi phạm §6). |
| **`QG-02`** | Số lượng test case trong file data ngoài `>= 12` | AI chỉ sinh 3–5 happy-path cơ bản. |
| **`QG-03`** | Có tối thiểu `>= 3` mẫu assertion khác nhau (`DOM_VISIBILITY_TEXT`, `ATTRIBUTE_CLASS_COUNT`, `BROWSER_DIALOG`, `URL_NAVIGATION`, `REGEX_FORMAT`, `POST_CONDITION_INTEGRITY`) | AI chỉ dùng 1 mẫu `toContainText` yếu, bỏ lọt lỗi nghiêm trọng. |
| **`QG-04`** | Không chứa `waitForTimeout(` | AI chèn sleep cứng gây flaky hoặc chậm suite. |
| **`QG-05`** | Không chứa XPath tuyệt đối (`/html/body/...`) | AI sinh locator dễ gãy khi đổi layout. |
| **`QG-06`** | Có nhãn định danh `Run by: {StudentID}` và `RUN_TIMESTAMP` | Quên yêu cầu Anti-AI-Cheat §11. |

---

## 3. Chứng minh Tái sử dụng End-to-End trên `FR-14` (Category CRUD)

Thay vì viết tay từ đầu, `FR-14` được chạy trọn vẹn qua Skill theo 3 lệnh:

1. **Sinh bộ khung & file CSV ngoài (`12 test cases`) + Stub `[AI-02]`:**
   ```powershell
   node .agent/skills/hw04-web-automation-generator/scripts/generate_web_suite.mjs `
     --spec HW04/agent-skill/specs/fr14-spec.json `
     --student-id 23120233 `
     --out HW04/agent-skill/demo_output
   ```
2. **Gắn `AdminCategoriesPage` POM, cơ chế dọn dẹp theo snapshot `cleanupNewCategories()`, rồi chạy Static Quality Gate cho toàn bộ 4 suite (`FR-03`, `FR-10`, `FR-15`, `FR-14`):**
   ```powershell
   node .agent/skills/hw04-web-automation-generator/scripts/generate_web_suite.mjs `
     --audit-dir HW04/automation `
     --student-id 23120233 `
     --report-out HW04/agent-skill/quality-gate-audit.json
   ```
3. **Thực thi `FR-14` trên cả 3 trình duyệt (`Chromium`, `Firefox`, `WebKit`) và xuất HTML report có `Run by: 23120233`:**
   ```powershell
   cd HW04/automation
   npm run test:skill-demo
   ```

Kết quả thực tế trên `FR-14` bắt thành công lỗi thật **`BUG-HW04-FR14-01`** (form Thêm Danh mục thiếu thuộc tính `required` ở ô nhập tên và Backend `POST /api/categories` chấp nhận tạo danh mục rỗng / toàn khoảng trắng — vi phạm trực tiếp `FR-14` & `FR-22`) đồng nhất trên cả 3 trình duyệt!
