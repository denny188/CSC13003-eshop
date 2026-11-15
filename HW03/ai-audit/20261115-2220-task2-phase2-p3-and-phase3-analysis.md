# AI Audit Log — HW03 Task 2 Phase 2 (`P3`) & Phase 3 (`03-analysis.md`)

- **Thời điểm ghi nhận:** `2026-11-15 22:25` (`UTC+7`)
- **Sinh viên thực hiện:** Nguyễn Lê Hữu Điền (`23120233`)
- **Phạm vi công việc:** Trích xuất dữ liệu phiên thật của `P3` từ bản ghi hình `D:\Downloads\video4786170286.mp4` (`17:40`) vào phiếu quan sát, cập nhật sổ danh sách thực tế (`n = 3/7`) và chạy tổng hợp định lượng SUS + Affinity Synthesis cho `03-analysis.md`.

## 1. Dữ liệu Đầu vào & Công cụ Sử dụng

- **Nguồn video/âm thanh `P3` trực tiếp:** `D:\Downloads\video4786170286.mp4` (`17:40`, kích thước `16,056,345` bytes, lưu lúc `15/11/2026 22:11:46`).
- **Phiếu quan sát đã hoàn thiện trước đó (đọc đối chiếu số liệu):**
  - `HW03/task2-usability/sessions/P1.md` (`Nguyễn Lê Nam`, SUS `45.0`)
  - `HW03/task2-usability/sessions/P2.md` (`Nguyễn Lê Trung Hiếu`, SUS `10.0`)
- **Tài liệu chuẩn & lỗi tham chiếu:** `HW03/task2-usability/01-test-plan.md`, `HW03/bugs/BUG-GUI-01.md` → `BUG-GUI-12.md`.
- **Công cụ AI & Script hỗ trợ:**
  - Multimodal Video/Audio Reading (`read_file` trên `video4786170286.mp4`) để ghi chép timeline từng giây, lỗi thao tác, câu trích dẫn Think-Aloud, câu trả lời 4 chiều và 10 điểm SUS thô của `P3`.
  - Script Node.js tính toán chính xác toàn bộ điểm đóng góp SUS, giá trị trung bình (`33.33`), trung vị (`45.0`), độ lệch chuẩn mẫu (`20.21`), thời lượng trung bình từng chặng và tổng lỗi/gợi ý trên 3 phiên (`P1`, `P2`, `P3`).

## 2. Kết quả Kiểm tra Độc lập & Ràng buộc Anti-AI-Cheat

| Tệp được tạo / cập nhật | Nội dung thực tế đã ghi nhận | Kiểm tra trung thực (Anti-AI-Cheat) |
| :--- | :--- | :--- |
| `HW03/task2-usability/sessions/P3.md` | Timeline `00:48 → 11:34` (`10:46`), `8` lỗi (`2+2+2+2`), `0` gợi ý đáp án, SUS thô `[3,1,1,5,3,4,5,3,3,4]` = `45.0`, 4 trích dẫn phỏng vấn nguyên văn (`11:35 → 14:12`) và hồ sơ sinh viên điền thủ công (`19 / Sinh viên / Công nghệ thực phẩm`, `Thường xuyên`, `Video Call`). | **Đạt:** Không tự bịa thông tin cá nhân; AI chỉ trích xuất nội dung video và sinh viên tự xác nhận hồ sơ + che 4 số giữa (`097****246`). |
| `HW03/task2-usability/participants.md` | Đồng bộ thông tin thật `P1`, `P2`, `P3`; khai báo `3 / 7` người chính thức và `0 / 1` Pilot. | **Đạt:** Lược bỏ `Pilot` (`02-pilot.md`) và `P4–P7` đúng theo tình trạng không tuyển thêm được ứng viên của sinh viên. |
| `HW03/task2-usability/03-analysis.md` | Phân tích SUS (`Mean = 33.33`, `Median = 45.0`, `SD = 20.21`), tổng hợp `OBJ-01..05`, tách *Isolated Bugs* vs *Systemic UX Issues*, và ma trận ưu tiên khắc phục `P0–P3`. | **Đạt:** Mọi con số, trích dẫn và mã `BUG-GUI-01..12` đều đối chiếu trực tiếp từ `P1.md`, `P2.md`, `P3.md`, `HW03/bugs/` và kết quả chạy Node. |

## 3. Quyết định & Xác nhận Trước Khi Commit (Human-in-the-Loop)

1. Sinh viên tự hoàn thiện hồ sơ `P3` trong `P3.md`, xóa các phiếu mẫu chưa chạy (`sessions/P4.md`–`P7.md`), và chỉ thị AI xóa tiếp `02-pilot.md` trước khi commit.
2. Toàn bộ thư mục `HW03/task2-usability/` và `HW03/ai-audit/` chỉ chứa dữ liệu thật `P1`, `P2`, `P3` và đã được xác nhận commit theo yêu cầu của sinh viên.
