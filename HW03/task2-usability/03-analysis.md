# Báo cáo Phân tích Độ Khả Dụng (Usability Analysis & SUS Synthesis Report)

- **Sinh viên thực hiện:** Nguyễn Lê Hữu Điền (`23120233` — `23120233@student.hcmus.edu.vn`)
- **Học phần:** Kiểm thử Phần mềm (`CSC13003`) — HW03 Task 2 (Phase 3: SUS & Affinity Synthesis)
- **Hệ thống thử nghiệm (SUT):** EShop Web (`http://localhost:5173` + Backend `http://localhost:3000`)
- **Tài liệu nguồn tổng hợp:**
  - Kế hoạch thử nghiệm: [01-test-plan.md](file:///d:/Downloads/CSC13003-eshop/HW03/task2-usability/01-test-plan.md)
  - Sổ danh sách thực tế: [participants.md](file:///d:/Downloads/CSC13003-eshop/HW03/task2-usability/participants.md)
  - Phiếu quan sát gốc: [P1.md](file:///d:/Downloads/CSC13003-eshop/HW03/task2-usability/sessions/P1.md), [P2.md](file:///d:/Downloads/CSC13003-eshop/HW03/task2-usability/sessions/P2.md), [P3.md](file:///d:/Downloads/CSC13003-eshop/HW03/task2-usability/sessions/P3.md)

> [!IMPORTANT]
> **Khai báo Phạm vi & Tính trung thực Dữ liệu (Anti-AI-Cheat Disclosure):**
> - **Quy mô mẫu thực tế:** Chỉ thực hiện được **`3 / 7` người tham gia chính thức (`P1`, `P2`, `P3`)** và **`0 / 1` phiên Pilot** (các tệp mẫu chưa thực hiện gồm `02-pilot.md` và `sessions/P4.md`–`P7.md` đã được sinh viên xóa bỏ trước khi nộp vì không tuyển thêm được người tham gia ngoài lớp học). Sinh viên **không bịa đặt hay nội suy bất kỳ dữ liệu người tham gia giả nào** và chấp nhận rủi ro trừ điểm về kích thước mẫu.
> - **Giới hạn thống kê:** Với `n = 3`, mọi giá trị trung bình, độ lệch chuẩn và tần suất trong báo cáo này chỉ phản ánh định lượng mô tả trên 3 phiên quay thực tế đã ghi nhận (`P1`, `P2`, `P3`), không dùng để suy diễn thống kê tổng thể cho toàn bộ quần thể người dùng.
> - **Tính xác thực hồ sơ:** `P1` (`Nguyễn Lê Nam`), `P2` (`Nguyễn Lê Trung Hiếu`), và `P3` (`Lê Anh Thư` — `19 / Sinh viên / Công nghệ thực phẩm`, mua hàng `Thường xuyên`, hình thức `Video Call`) đều có video ghi hình trực tiếp và SĐT/Zalo đã che 4 số giữa *(riêng ở `P2.md` vẫn giữ nguyên chuỗi `VD: 037****229` theo bản gốc sinh viên điền)*.

---

## 1. Tóm tắt Điều hành (Executive Summary)

1. **Điểm SUS trung bình toàn nhóm đạt `33.33 / 100`** (*Trung vị = `45.0`*, *Min–Max = `10.0 – 45.0`*, *Độ lệch chuẩn mẫu $s = 20.21$*), thấp hơn **34.67 điểm** so với ngưỡng chuẩn công nghiệp **Benchmark = `68.0`** — xếp mức **Grade F (*Unacceptable / Poor*)**, cho thấy **nghiêm trọng không đạt chuẩn khả dụng để phát hành thực tế**.
2. **Tỷ lệ hoàn thành luồng (*Task Completion*) & Chi phí sai sót:** Dù `3/3 (100%)` hoàn tất trọn luồng cuối sau khi được xử lý vướng mắc, chỉ **`1/3 (33.3%)` (`P3`)** tự vượt qua cả 4 chặng mà không cần điều phối chỉ trực tiếp đáp án (song mất tới **`10:46`**, gấp ~2 lần `P1` và `P2`); **`2/3 (66.7%)` (`P1`, `P2`)** bị kẹt và cần **`2` lần can thiệp trực tiếp** mỗi người. Tổng cộng có **`24` lần lỗi / khựng thao tác** across 3 phiên (trung bình **`8.00` lỗi/người**).
3. **3 điểm tắc nghẽn chí mạng (*Top Convergent Failures — `3/3` người dùng đều mắc phải*):**
   - **Bẫy validation nghịch lý (`BUG-GUI-11`):** Regex mật khẩu đòi khoảng trắng nhưng lại viết thông báo cần *ký tự đặc biệt*, và Regex SĐT chặn toàn bộ số bắt đầu bằng `0` nhưng placeholder mẫu lại ghi `0912345678`. `3/3` người dùng đều phải thử sai hoặc bỏ số `0` đầu để "lách luật".
   - **Mù thông tin ở Trang Đăng nhập (`BUG-GUI-01`, `BUG-GUI-03`, `BUG-GUI-06`):** Trang `/login` đặt nhầm tiêu đề `"Đăng Ký"`, ô nhập email ghi `"Username"`, nút bấm ghi `"Sign In"`, và ô mật khẩu dùng `type="text"` lộ toàn bộ plaintext. **`3/3` người dùng** nhập nhầm Họ Tên vào ô `Username` ở lần đầu và đều sững sờ khi thấy chữ `"Đăng Ký"` hoặc mật khẩu bị lộ.
   - **Đứt gãy phản hồi mua sắm & Sụp đổ niềm tin hậu kiểm (`BUG-GUI-08`, `BUG-GUI-10` & Lỗi mất state Hồ sơ):** Bấm `Thêm vào giỏ` không có toast/badge làm **`3/3` người dùng bấm nhầm thành 3 đến >15 sản phẩm trùng lặp** (`P1` >15 chiếc, `P2` 4 chiếc, `P3` 3 chiếc); sau khi thanh toán quay lại `/profile`, **`3/3` đều thấy SĐT & Địa chỉ vừa lưu biến mất trống trơn**; và **`3/3` mất an tâm** khi nút `Hủy đơn` hủy ngay tức thì không có hộp thoại xác nhận.

---

## 2. Kết quả Định lượng (Quantitative Metrics — `n = 3`)

### 2.1. Tổng hợp Điểm SUS Từng Người Tham Gia & Phân Tích Theo Từng Câu Hỏi

Công thức chuẩn hóa (Brooke, 1996): câu lẻ $C_i = X_i - 1$; câu chẵn $C_i = 5 - X_i$; $\text{SUS} = 2.5 \times \sum_{i=1}^{10} C_i$.

| Người tham gia | Tuổi / Nghề | Q1 *(+)* | Q2 *(-)* | Q3 *(+)* | Q4 *(-)* | Q5 *(+)* | Q6 *(-)* | Q7 *(+)* | Q8 *(-)* | Q9 *(+)* | Q10 *(-)* | Tổng $C_i$ (`0–40`) | Điểm SUS (`0–100`) | So với Benchmark (`68`) |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **P1** *(Nguyễn Lê Nam)* | `17 / Học sinh` | `1` *(0)* | `4` *(1)* | `4` *(3)* | `3` *(2)* | `2` *(1)* | `4` *(1)* | `5` *(4)* | `2` *(3)* | `1` *(0)* | `2` *(3)* | **`18`** | **`45.0`** | `-23.0` |
| **P2** *(Nguyễn Lê Trung Hiếu)* | `15 / Học sinh` | `1` *(0)* | `5` *(0)* | `1` *(0)* | `3` *(2)* | `1` *(0)* | `3` *(2)* | `1` *(0)* | `5` *(0)* | `1` *(0)* | `5` *(0)* | **`4`** | **`10.0`** | `-58.0` |
| **P3** *(Lê Anh Thư)* | `19 / Sinh viên (CNTP)` | `3` *(2)* | `1` *(4)* | `1` *(0)* | `5` *(0)* | `3` *(2)* | `4` *(1)* | `5` *(4)* | `3` *(2)* | `3` *(2)* | `4` *(1)* | **`18`** | **`45.0`** | `-23.0` |
| **Trung bình nhóm ($n=3$)** | — | `1.67` *(`0.67`)* | `3.33` *(`1.67`)* | `2.00` *(`1.00`)* | `3.67` *(`1.33`)* | `2.00` *(`1.00`)* | `3.67` *(`1.33`)* | `3.67` *(`2.67`)* | `3.33` *(`1.67`)* | `1.67` *(`0.67`)* | `3.67` *(`1.33`)* | **`13.33`** | **`33.33`** | **`-34.67`** |

> *(Số trong ngoặc `(...)` là điểm đóng góp $C_i \in [0, 4]$ đã đảo chiều chuẩn hóa theo từng câu SUS.)*

- **Thông số mô tả SUS ($n = 3$):**
  - **Mean:** **`33.33 / 100`** | **Median:** **`45.0 / 100`** | **Min – Max:** **`10.0 – 45.0`**
  - **Độ lệch chuẩn mẫu ($s$):** **`20.21`** *(Độ lệch chuẩn tổng thể $\sigma$: `16.50`)*
- **Diễn giải cấu trúc điểm từng câu (*Item-level Diagnosis*):**
  - **Nhóm câu tệ nhất (`0.67 / 4.0` điểm đóng góp):** **`Q1`** (*Muốn dùng thường xuyên*) và **`Q9`** (*Tự tin khi sử dụng*) cùng có điểm thô trung bình `1.67 / 5`. Dù hoàn tất hết các bước, không một ai cảm thấy tự tin hay muốn quay lại mua sắm thật.
  - **Nhóm câu chức năng & dễ dùng (`1.00 / 4.0` điểm đóng góp):** **`Q3`** (*Dễ sử dụng*) và **`Q5`** (*Tích hợp tốt*) chỉ đạt trung bình `2.00 / 5`, phản ánh cảm giác các bước bị rời rạc (ví dụ mất dữ liệu hồ sơ, bấm giỏ không phản hồi).
  - **Rào cản nhận thức & phụ thuộc hỗ trợ (`1.33 / 4.0` điểm đóng góp):** **`Q4`** (*Cần người kỹ thuật hỗ trợ*, raw avg `3.67` — riêng `P3` chấm `5/5` vì tự xoay xở rất chật vật), **`Q6`** (*Thiếu nhất quán*, raw avg `3.67`), và **`Q10`** (*Phải tìm hiểu nhiều thứ trước khi dùng*, raw avg `3.67`).
  - **Nghịch lý "Giao diện tối giản nhưng Quy tắc đánh đố" (`Q7` đạt `2.67 / 4.0`):** Cả `P1` và `P3` đều chấm `Q7 = 5` (cùng việc `P3` chấm `Q2 = 1` không thấy bố cục rắc rối), tức **bề ngoài trang ít nút nên trông có vẻ dễ học**, nhưng khi thao tác thật lại vấp phải hàng loạt bẫy logic ẩn khiến `P2` chấm tụt xuống `10.0` và `P3` chấm `Q3 = 1, Q4 = 5`.

---

### 2.2. Hiệu năng Thao tác Theo Chặng (Task Metrics Across Steps 1–4)

| Chặng / Chỉ số | P1 (`17/HS`) | P2 (`15/HS`) | P3 (`Lê Anh Thư`) | Tổng / Trung bình ($n = 3$) | Khoảng (`Min – Max`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Bước 1: Đăng ký (`/register`)** | `01:29` · `With Help` (`Yes @ 01:14`) · `2` lỗi | `01:23` · `With Help` (`Yes @ 00:49`) · `1` lỗi | `03:39` · `Pass` (`No`) · `2` lỗi | **TB `02:10`** (`130.3s`) · `5` lỗi · `2` gợi ý | `01:23 – 03:39` |
| **Bước 2: Đăng nhập (`/login`)** | `01:17` · `With Help` (`Yes @ 02:23`) · `2` lỗi | `01:12` · `Pass` (`No`) · `2` lỗi | `02:41` · `Pass` (`No`) · `2` lỗi | **TB `01:43`** (`103.3s`) · `6` lỗi · `1` gợi ý | `01:12 – 02:41` |
| **Bước 3: Tìm & Cập nhật Hồ sơ** | `01:46` · `Pass` (`No`) · `2` lỗi | `01:20` · `Pass` (`No`) · `1` lỗi | `02:39` · `Pass` (`No`) · `2` lỗi | **TB `01:55`** (`115.0s`) · `5` lỗi · `0` gợi ý | `01:20 – 02:39` |
| **Bước 4: Đặt & Hủy đơn** | `01:22` · `Pass` (`No`) · `3` lỗi | `01:29` · `With Help` (`Yes @ 04:42`) · `3` lỗi | `01:43` · `Pass` (`No`) · `2` lỗi | **TB `01:31`** (`91.3s`) · `8` lỗi · `1` gợi ý | `01:22 – 01:43` |
| **Tổng cộng toàn phiên** | **`05:54`** (`354s`) · `9` lỗi · `2` gợi ý | **`05:24`** (`324s`) · `7` lỗi · `2` gợi ý | **`10:46`** (`646s`\*) · `8` lỗi · `0` gợi ý đáp án | **TB `07:21`** (`441.3s`) · **`24` lỗi (`8.00/người`)** · **`4` gợi ý** | **`05:24 – 10:46`** |

*\*Ghi chú kỹ thuật về thời lượng `P3`: Toàn chặng thao tác của P3 kéo dài từ `00:48` đến `11:34` = `10:46` (`646s`), gồm tổng 4 bước `642s` (`219+161+159+103`) cộng `4s` chuyển cảnh giữa Bước 1 và Bước 2 (`04:27 → 04:31`). Ở P2 và P3, điều phối có nhắc lại trình tự làm hồ sơ trước khi mua ở Bước 3 và hỏi kiểm tra chung không lộ đáp án; các can thiệp mở khóa nút/định dạng chỉ tính vào cột "gợi ý đáp án".*

- **Nhận xét định lượng chính:**
  - Chặng gây lỗi nhiều nhất là **Bước 4 (`8` lỗi / `2.67` lỗi/người)** vì tụ hội đủ cả thiếu phản hồi `Thêm vào giỏ`, mất dữ liệu hồ sơ sau thanh toán và hủy đơn không xác nhận.
  - Chặng mất nhiều thời gian nhất là **Bước 1 (`TB 02:10`)** và **Bước 3 (`TB 01:55`)** do người dùng phải loay hoay thử lại mật khẩu và số điện thoại khi hệ thống báo lỗi sai bản chất.
  - Khi điều phối **không gợi ý đáp án** ở `P3`, thời gian tự xoay xở bị đẩy từ `~5.5 phút` (`P1`, `P2`) lên **`10:46` (gấp đôi)** — chứng minh nếu không có người hỗ trợ ngồi cạnh, người dùng phổ thông mất gần 4 phút chỉ để vượt qua màn hình Đăng ký (`03:39`).

---

### 2.3. Đối chiếu Trực tiếp 5 Mục tiêu Đánh giá (`OBJ-01` → `OBJ-05`)

| Mã mục tiêu | Kết quả Quan sát Thực tế (`n = 3`) | Kết luận Đạt / Không đạt |
| :---: | :--- | :---: |
| **OBJ-01** *(Tạo tài khoản & Đăng nhập)* | `3/3` người dùng **đều vấp ở cả 2 màn hình**: Bước 1 phải dùng dấu cách thay ký tự đặc biệt (`P1` nhờ gợi ý; `P2` dùng dấu cách sau khi điều phối hỏi nhắc dòng yêu cầu; `P3` tự thử 3 lần mất `03:39`). Bước 2: `3/3` sững sờ vì tiêu đề `"Đăng Ký"`, và `3/3` nhập nhầm **Họ Tên** vào ô `Username` trước khi dùng Email (`6` lỗi đăng nhập). | **Không đạt** |
| **OBJ-02** *(Tìm & Cập nhật Hồ sơ)* | Nhờ vị trí nút `Chào, <Tên>` không quá xa, `2/3` (`P2`, `P3`) bấm trúng ngay khi được nhắc trình tự; riêng `P1` bấm nhầm `Giỏ hàng` & rê qua `Thoát` mất `~13s`. Tuy nhiên `3/3` đều bị vướng ngay tại form cập nhật vì `alert()` từ chối SĐT bắt đầu bằng `0` (`5` lỗi ở Bước 3). | **Đạt một phần** *(dễ tìm nhưng thất bại khi cập nhật tự nhiên)* |
| **OBJ-03** *(Phục hồi sau lỗi — Error Recovery)* | Thông báo lỗi **không giúp tự sửa theo đúng hướng dẫn**: `P1` kết luận *"không biết làm gì, xóa đại"*, `P3` nhận xét *"nó không giúp tôi suy nghĩ được cái để sửa... nhập từ 9 tới 10 tôi không hiểu như thế nào"*. Cách vượt lỗi của cả 3 người đều mang tính **thử-và-sai / lách luật** (bỏ số `0` đầu; thử `+83` rồi bỏ hết) chứ không phải hiểu đúng quy tắc. | **Không đạt** |
| **OBJ-04** *(Theo dõi đơn hàng & An tâm khi hủy)* | **Sụp đổ hoàn toàn về phản hồi & niềm tin**: `3/3` bấm trùng `3` đến `>15` lần ở Trang chủ vì không thấy phản hồi `Thêm vào giỏ`; `3/3` mất dữ liệu SĐT/địa chỉ vừa lưu khi xem lại `/profile`; và `3/3` đều giật mình hoặc cảnh báo rủi ro khi nút `Hủy đơn` chạy thẳng không có xác nhận. | **Không đạt** |
| **OBJ-05** *(Điểm hài lòng SUS vs Benchmark 68)* | Mean SUS = **`33.33 / 100`** (`P1: 45.0`, `P2: 10.0`, `P3: 45.0`), thấp hơn chuẩn công nghiệp (`68.0`) tới **`34.67` điểm**. | **Không đạt (Grade F)** |

---

## 3. Phân tích Định tính & Tổng hợp Affinity Synthesis (Phân tách Bản chất Vấn đề)

Dựa trên băng ghi âm Think-Aloud và 4 câu hỏi phỏng vấn sâu của `P1`, `P2`, `P3`, các vấn đề được phân tách dứt khoát làm **2 nhóm**: **(A) Lỗi cài đặt cục bộ (*Isolated Implementation Bugs*)** và **(B) Vấn đề thiết kế trải nghiệm mang tính hệ thống (*Systemic UX Design Issues*)**.

### 3.1. Nhóm A — Lỗi Cài Đặt Cục Bộ (*Isolated Implementation Bugs*)

Đây là các lỗi phát sinh từ logic code cụ thể tại một màn hình/hàm xử lý, có thể vá dứt điểm mà không cần tái cấu trúc toàn bộ kiến trúc luồng:

1. **Lỗi copy-paste tiêu đề trang Đăng nhập (`BUG-GUI-03`):**
   - *Hiện tượng (`3/3`):* Vào `/login` nhưng thẻ tiêu đề vẫn ghi `"Đăng Ký"`.
   - *Bằng chứng thực tế:* `P1` thốt lên *"Uầy, wow! ... sao nó lại thành Đăng ký nè?!"* và bấm lại link `Đăng nhập` trên Header để thử lại; `P3` nói trong phỏng vấn: *"Lúc mà để phần mình đăng nhập vào thì nó lại để đăng ký"*.
2. **Lỗi logic Regex mật khẩu và SĐT (`BUG-GUI-11`):**
   - *Hiện tượng (`3/3`):* `Register.jsx` đòi khoảng trắng `\s` thay cho ký tự đặc biệt; `Profile.jsx` chặn số `0` đầu ở SĐT Việt Nam.
   - *Bằng chứng thực tế:* `P1` thử `Abc123` rồi khựng hẳn; `P3` thử `Thu@0405` và `Thu@040507` bị kẹt đến mức phải tự thay `@` bằng dấu cách; ở SĐT, `0999999999` (`P1`), `0123456789` (`P2`) và `097****246` (`P3`) đều bị `alert()` từ chối dù đúng `10` chữ số — buộc cả 3 phải xóa số `0` đầu (`999999999`, `123456789`, `97****246`) thì hệ thống mới chịu báo thành công.
3. **Lỗi đặt sai `type="text"` cho ô Mật khẩu tại `/login` (`BUG-GUI-06`):**
   - *Hiện tượng (`3/3`):* Mật khẩu hiển thị plaintext không che dấu chấm.
   - *Phát hiện đa chiều từ người thật:* Ở `P2`, việc lộ chữ vô tình giúp phát hiện mình gõ nhầm `Asc` thay vì `Abc` lúc đăng ký; nhưng ở `P3`, trang Đăng ký thì **che dấu chấm** (che khuất lỗi bộ gõ Telex biến `Thu` thành `Thư 0405`), sang trang Đăng nhập lại **lộ chữ `Thư 0405`** khiến `P3` hoang mang về tốc độ/bảo mật (*"lúc che lúc không che... làm bạn nhớ nhớ quên quên mật khẩu của mình"*).
4. **Lỗi mất dữ liệu SĐT & Địa chỉ sau Checkout / Tải lại `/profile` (*Phát hiện mới từ Task 2 — chưa có ticket riêng ở Task 1*):**
   - *Hiện tượng (`3/3`):* Dù Bước 3 đã báo `alert("Cập nhật thành công!")`, ngay khi đặt xong 1 đơn ở Bước 4 và mở lại `/profile` để kiểm tra lịch sử đơn hàng, cả 2 ô nhập Số điện thoại và Địa chỉ giao hàng đều **trống trơn như chưa từng lưu**.
   - *Bằng chứng thực tế:* `P1` thốt lên *"Rồi số điện thoại mình mất tiêu luôn rồi!"* và khẳng định trong phỏng vấn *"nó cứ mất hoài à... phần cập nhật hồ sơ là khá vô dụng"*; cả `P2` và `P3` đều ghi nhận hiện tượng trống dữ liệu tương tự trên video.
5. **Lỗi thuộc tính UI cục bộ khác (`BUG-GUI-02`, `BUG-GUI-04`):** Nút `Đăng Ký` tô màu đỏ dễ nhầm nút hủy/xóa; `tabIndex={1}` làm đảo thứ tự phím Tab.

---

### 3.2. Nhóm B — Vấn Đề Thiết Kế Trải Nghiệm Hệ Thống (*Systemic UX Design Issues*)

Đây là các sai hỏng lặp lại qua nhiều màn hình, phá vỡ **mô hình tư duy (*Mental Model*)** và **niềm tin giao dịch (*Trust*)** của khách hàng mua sắm trực tuyến:

1. **UX-01 — Mù phản hồi trạng thái hệ thống (*Lack of Visibility & Feedback* — vi phạm Nielsen Heuristic #1):**
   - *Biểu hiện đa màn hình:* (a) Bấm `Thêm vào giỏ` trên Trang chủ không hiện toast xác nhận, không đổi trạng thái nút và thanh Header cũng **không có badge số lượng** (`BUG-GUI-08`); (b) Trang `/profile` chỉ dùng `window.alert()` tạm thời (`BUG-GUI-07`), sau khi tắt popup hoặc chuyển trang không có vùng hiển thị thông tin đã lưu; (c) Empty State lịch sử đơn hàng khô khan (`BUG-GUI-10`).
   - *Tác động hệ thống (`3/3` người dùng bị vạ lây):* Tạo ra **hành vi bấm lặp vô thức** (`P1` bấm >15 chiếc Keychron Q1; `P2` bấm 4 chiếc S24 Ultra lên `157,000,000 ₫`; `P3` bấm 3 chiếc lên `84,000,000 ₫`). Trong phỏng vấn câu 1 và câu 3, `P1` (*"bấm hoài hồi nó spam ra một đống"*) và `P3` (*"làm tôi mua tới ba cái điện thoại"*) đều chỉ đích danh lỗi này làm giảm tốc độ và gây bức xúc.
2. **UX-02 — Đứt gãy Mô hình Tư duy Định danh & Thiếu Nhất quán Ngôn ngữ (*Mental Model & Consistency* — vi phạm Nielsen #2, #4):**
   - *Biểu hiện đa màn hình:* Đăng ký yêu cầu `Họ Tên` + `Email`, nhưng vừa chuyển sang Đăng nhập thì nhãn biến thành tiếng Anh **`Username`** và nút **`Sign In`** (`BUG-GUI-01`), tiêu đề lại ghi **`Đăng Ký`**, nút Đăng xuất trên Navbar ghi **`Thoát`**, và đường vào Hồ sơ chỉ là chữ **`Chào, <Tên>`** (`BUG-GUI-08`). Thêm vào đó là sự bất nhất giữa che/không che mật khẩu giữa Register và Login.
   - *Tác động hệ thống (`3/3` người dùng mắc cùng một sai lầm nhận thức):* Cả `P1` (`gg`), `P2` (`tinmogg`) và `P3` (`Lê Anh Thư`) **100% đều tin rằng `"Username"` là Tên/Họ tên vừa nhập** nên cả 3 đều gõ Họ Tên vào ô này và thất bại liên tiếp! `P2` tóm gọn: *"chỗ ghi tên... không ghi được tên mà phải ghi lại bằng riêng Gmail"*; `P3` khẳng định đây là nguyên nhân hiểu nhầm số 1 về *Clarity*. Đáng chú ý, lỗi này ở Task 1 mới xếp mức *Medium* (lỗi dịch thuật/ngôn ngữ), nhưng Task 2 chứng minh tác động thực tế của nó là **Major Friction (High)** làm nghẽn toàn bộ chặng đăng nhập.
3. **UX-03 — Thông báo Lỗi Phản Tác Dụng, Đổ lỗi cho Người dùng (*Poor Error Recovery* — vi phạm Nielsen #9):**
   - *Biểu hiện đa màn hình:* Hệ thống liên tục đưa ra thông điệp gây hiểu nhầm hoặc vô nghĩa: *"Mật khẩu quá yếu... KÝ TỰ ĐẶC BIỆT"* trong khi lại chặn ký tự đặc biệt; *"Vui lòng nhập đúng 9–10 chữ số"* ngay khi người dùng vừa gõ đúng 10 chữ số `09...`; `"Đăng nhập thất bại"` không gợi ý sai ở định danh hay mật khẩu; `window.alert()` ngắt quãng dòng thao tác (`BUG-GUI-07`, `BUG-GUI-11`).
   - *Tác động hệ thống:* Đánh sập cảm giác tự chủ (`Q9 TB = 1.67`, `Q4 TB = 3.67`). `P2` thậm chí thắc mắc phải dùng `+84` hay bỏ số `0`; `P3` thử `+83` rồi thốt lên *"nhập từ 9 tới 10, tôi không hiểu cái đó là như thế nào"*. Cả 3 người vượt qua được đều là nhờ "đoán mò/xóa bừa" (`P1`: *"xóa đại hồi nó được"*) chứ không phải do giao diện hướng dẫn đúng.
4. **UX-04 — Thiếu Hộp Thoại Phòng Ngừa Cho Thao Tác Hủy Hoại & Suy Giảm Niềm Tin Thương Mại (*Error Prevention & Trust* — vi phạm Nielsen #3, #5):**
   - *Biểu hiện:* Nút `Hủy đơn` thực hiện hủy ngay sau 1 click không hỏi xác nhận (`BUG-GUI-10`), cộng hưởng với việc mất SĐT/Địa chỉ vừa nhập và một số yếu tố dữ liệu mẫu/giá bán gây nghi ngờ (`P1` chê giá điện thoại cũ `30 triệu` và gọi web *"giống lừa đảo... nhìn lỏ lắm"*).
   - *Tác động hệ thống (`3/3` cùng chỉ ra ở Câu 4 — Trust):* Điểm tin cậy bị phá hủy nặng nề nhất ngay ở thao tác cuối cùng (`P1`: *"Tiếc dở hơi rồi!"*; `P2`: *"hủy đơn nó cũng không có nút xác nhận"*; `P3`: *"lỡ khi tôi vô tình bấm phải thì nó hủy đơn hàng của tôi luôn mà tôi không biết"*).
5. **UX-05 — Nhiễu từ Môi trường Phiên cũ & Thiếu Reset State (*Secondary Observation*):**
   - `P1`, `P2`, `P3` đều thấy dropdown Autofill trình duyệt hiện email `ticketbox.vn` cũ ở ô Email (khiến `P2` khựng `11 giây` phải cần điều phối nhắc ở `00:49`), và `P2` còn thấy sót `1 MacBook Pro M3` trong giỏ hàng từ phiên trước khi không dùng cửa sổ Incognito hoàn toàn sạch. Trong môi trường sản phẩm thật, điều này nhắc nhở cần cô lập giỏ hàng theo từng tài khoản/session (`token-scoped cart`) thay vì dùng chung `localStorage` giỏ hàng nặc danh.

---

## 4. Xếp hạng Mức độ Nghiêm trọng & Lộ trình Khắc phục (Severity Prioritization & Remediation Roadmap)

| Mức độ ưu tiên | Vấn đề / Mã Bug liên quan | Loại (Bug / UX) | Tần suất (`n=3`) | Lý do xếp hạng & Hành động đề xuất cụ thể |
| :---: | :--- | :---: | :---: | :--- |
| **P0 — Critical Blocker** | **Lỗi Regex chặn ký tự đặc biệt & SĐT bắt đầu bằng `0`** (`BUG-GUI-11`) | *Isolated Bug* + *UX-03* | **3 / 3 (100%)** | Chặn cứng luồng đăng ký và hồ sơ của mọi người dùng phổ thông; gây sai lệch dữ liệu SĐT thật trong DB.<br>→ **Fix:** Đổi regex SĐT thành chuẩn VN (`/^0[0-9]{9}$/` hoặc `/^(0|\+84)[0-9]{9}$/`), đổi regex mật khẩu chấp nhận tập ký tự đặc biệt chuẩn (`/[!@#$%^&*(),.?":{}|<>_\-]/`) và viết thông báo lỗi chỉ rõ tiêu chí còn thiếu. |
| **P0 — Critical Blocker** | **Mất / Không hiển thị lại SĐT & Địa chỉ sau thanh toán ở `/profile`** *(Phát hiện mới Task 2)* | *Isolated Bug* + *UX-01/UX-04* | **3 / 3 (100%)** | Làm người dùng tin rằng hệ thống hỏng lưu trữ hoặc lừa đảo (`P1`: *"vô dụng"*), không giao được hàng nếu dùng thật.<br>→ **Fix:** Kiểm tra API `GET/PUT /profile` và state đồng bộ trên `Profile.jsx` / `localStorage` khi Checkout hoặc reload `/profile` để luôn bind lại SĐT & Địa chỉ đã lưu. |
| **P0 — Critical Blocker** | **Nút `Thêm vào giỏ` vô hình phản hồi & Thiếu Badge Giỏ hàng** (`BUG-GUI-08` mở rộng) | *Systemic UX-01* | **3 / 3 (100%)** | Gây bấm nhầm 3–15+ lần tạo đơn hàng sai giá trị lên hàng trăm triệu đồng (`84M–157M ₫`).<br>→ **Fix:** Thêm Toast *"Đã thêm [Tên SP] vào giỏ"*, hiệu ứng loading/disable ngắn trên nút `Thêm vào giỏ`, và hiển thị **Badge số lượng sản phẩm** trực tiếp trên icon/chữ `Giỏ hàng` ở Header. |
| **P0 — Critical Blocker** | **Ô Mật khẩu `/login` lộ plaintext (`type="text"`)** (`BUG-GUI-06`) | *Isolated Bug* + *UX-02* | **3 / 3 (100%)** | Lộ thông tin nhạy cảm công khai và tạo sự bất nhất che/hở giữa Register và Login (`P3` bị sót lỗi gõ dấu tiếng Việt ở Telex lúc đăng ký).<br>→ **Fix:** Đặt `type="password"` đồng bộ ở cả Register và Login, kèm nút icon con mắt (*Show/Hide Password*) để người dùng chủ động kiểm tra khi muốn (đặc biệt tránh lỗi Telex). |
| **P1 — Major Friction** | **Hủy đơn tức thì không hộp thoại xác nhận** (`BUG-GUI-10`) | *Systemic UX-04* | **3 / 3 (100%)** | Là tác nhân #1 làm sụp đổ niềm tin mua hàng (*Trust*, Câu 4 của `P1–P3`).<br>→ **Fix:** Bắt buộc mở Modal/Confirm Dialog *"Bạn có chắc muốn hủy đơn #ID này?"* trước khi gửi API hủy, đồng thời ẩn/khóa nút Hủy khi đơn đã ở trạng thái `Đang giao`. |
| **P1 — Major Friction** | **Tiêu đề `"Đăng Ký"` ở `/login` & Nhãn `"Username" / "Sign In"`** (`BUG-GUI-03`, `BUG-GUI-01`) | *Isolated Bug* + *UX-02* | **3 / 3 (100%)** | Gây nhầm trang và khiến 100% người dùng gõ Họ Tên vào ô Email (nâng mức ảnh hưởng thực tế của `BUG-GUI-01` từ *Medium* ở Task 1 lên *Major/High*).<br>→ **Fix:** Sửa tiêu đề `/login` thành `<h1>Đăng Nhập</h1>`, nhãn ô nhập thành **`Email`**, nút thành **`Đăng nhập`**, đồng thời thống nhất tiếng Việt nút `Thoát` → `Đăng xuất`, `Chào, <Tên>` → có thêm nhãn `Hồ sơ cá nhân`. |
| **P2 — Moderate Issue** | **Thay `window.alert()` bằng Inline Toast/Banner & Cải thiện thông báo lỗi Đăng nhập / Empty State** (`BUG-GUI-07`, `BUG-GUI-09`, `BUG-GUI-10`) | *Systemic UX-01 / UX-03* | **3 / 3 (100%)** | `alert()` chặn toàn bộ trình duyệt gây gián đoạn luồng; thông báo lỗi đặt dưới nút Submit dễ bị bỏ qua; form thiếu dấu `*` và xác nhận mật khẩu (`BUG-GUI-05`, `BUG-GUI-09`).<br>→ **Fix:** Dùng Inline Validation ngay dưới từng ô input (`border-red` + text chỉ rõ cách sửa) và Non-blocking Toast cho trạng thái thành công. |
| **P2 — Moderate Issue** | **Cô lập giỏ hàng theo tài khoản & Dữ liệu mẫu thực tế hơn** *(Quan sát P1, P2)* | *Systemic UX-05* | **2 / 3 (P1, P2)** | Giỏ hàng dính đơn của người dùng trước nếu không cô lập theo `userId`; giá sản phẩm cũ bất hợp lý làm giảm cảm giác thật.<br>→ **Fix:** Gắn key giỏ hàng theo `userId` hoặc dọn state giỏ hàng khi đổi tài khoản; cập nhật dữ liệu catalog sát thực tế hơn. |
| **P3 — Minor Cosmetic** | **Màu nút Đăng ký/Quên mật khẩu, `tabIndex={1}`, Responsive bảng mobile & Double-submit lock** (`BUG-GUI-02`, `BUG-GUI-04`, `BUG-GUI-12`) | *Isolated Bug* | *Phát hiện từ Task 1* | Ít chặn luồng chuột desktop ở Task 2 nhưng cần chuẩn hóa theo `FR-21..24` để đạt chất lượng UI hoàn chỉnh (xem chi tiết tại [HW03/bugs/](file:///d:/Downloads/CSC13003-eshop/HW03/bugs/BUG-GUI-01.md)). |

---

## 5. Kết luận & Kiến nghị Cho Bước Tiếp Theo

1. **Tổng kết giá trị bổ sung của Task 2 so với Task 1 (`GUI Checklist`):** Nếu Task 1 giúp phát hiện 12 lỗi UI tĩnh theo checklist `FR-21..24`, thì Task 2 với 3 người dùng thật đã **tái phân loại lại mức độ ưu tiên theo hành vi thật** (đưa `BUG-GUI-01` & thiếu feedback `Thêm vào giỏ` lên nhóm làm tắc luồng thực tế) và **khai quật lỗi mất dữ liệu SĐT/Địa chỉ ở `/profile` sau checkout** — lỗi chỉ lộ ra khi đi hết một chu trình End-to-End thật.
2. **Minh bạch phạm vi mẫu (`n = 3 / 7`):**
   - Toàn bộ bảng biểu, trích dẫn và điểm SUS trong báo cáo chỉ phản ánh đúng `3` phiên người thật đã ghi hình (`P1`, `P2`, `P3`) trong [participants.md](file:///d:/Downloads/CSC13003-eshop/HW03/task2-usability/participants.md); các mẫu trống `Pilot` và `P4–P7` đã được xóa khỏi thư mục nộp bài.
