# Kế hoạch Đánh giá Độ khả dụng & Kịch bản Điều phối (Usability Evaluation Test Plan & Moderator Guide)

- **Sinh viên điều phối:** Nguyễn Lê Hữu Điền (`23120233`)
- **Email:** `23120233@student.hcmus.edu.vn`
- **Học phần:** Kiểm thử Phần mềm (`CSC13003`) — HW03 Task 2
- **Hệ thống thử nghiệm (SUT):** EShop Web Frontend (`http://localhost:5173` + Backend `http://localhost:3000`)
- **Luồng nghiệp vụ đánh giá (End-to-End Flow):**
  `Tạo tài khoản mới (/register) → Đăng nhập (/login) → Cập nhật hồ sơ cá nhân (/profile) → Kiểm tra lịch sử & trạng thái đơn hàng (/profile)` *(có đặt thử 1 đơn nhanh từ Trang chủ nếu tài khoản mới chưa có đơn để trải nghiệm trọn vẹn bảng trạng thái & nút hủy đơn)*

---

## 1. Mục tiêu Đánh giá (Usability Objectives)

Cuộc đánh giá có điều phối (*Moderated Usability Evaluation*) với **1 phiên Pilot + 7 người tham gia thật ngoài lớp học** nhằm trả lời 5 câu hỏi nghiên cứu cụ thể:

| Mã mục tiêu | Câu hỏi nghiên cứu | Chỉ số đo lường (Metrics) |
| :---: | :--- | :--- |
| **OBJ-01** | Người dùng mới có thể **tạo tài khoản và đăng nhập thành công** mà không bị bối rối bởi nhãn sai ngữ cảnh hoặc thông báo lỗi mật khẩu hay không? | Tỷ lệ hoàn thành từng bước (`Completion Rate`), số lần gặp lỗi (`Error Count`), thời gian đăng ký & đăng nhập (`Time-on-Task`). |
| **OBJ-02** | Người dùng có **dễ dàng tìm được trang Hồ sơ cá nhân** sau khi đăng nhập và cập nhật thông tin liên hệ/địa chỉ giao hàng không? | Số lượt click sai / ngập ngừng trên thanh điều hướng (`Hesitation`), tỷ lệ cần người điều phối gợi ý (`Intervention Rate`). |
| **OBJ-03** | Khi gặp thông báo lỗi kiểm tra hợp lệ (*validation error* ở mật khẩu hoặc số điện thoại), người dùng có **hiểu nguyên nhân và tự khắc phục được** (*Error Recovery*) hay bị kẹt hoàn toàn? | Thời gian loay hoay khắc phục lỗi, phản ứng lời nói (*Think-aloud quotes*), số lần thử lại thất bại. |
| **OBJ-04** | Người dùng có **theo dõi được trạng thái đơn hàng và thao tác hủy đơn một cách an tâm** (*Trust & Feedback*) hay không? | Phản hồi trực giác về trạng thái trống (*Empty State*), phản ứng khi bấm thêm giỏ / cập nhật (`alert()`) / hủy đơn không có hộp thoại xác nhận. |
| **OBJ-05** | Mức độ hài lòng tổng thể của người dùng thực tế đối với luồng này đạt bao nhiêu trên thang chuẩn **SUS (System Usability Scale)**? | Điểm SUS cá nhân từng người (`0–100`), điểm SUS trung bình toàn nhóm so với ngưỡng chuẩn công nghiệp (**Benchmark = 68**). |

---

## 2. Đối tượng & Tiêu chí Tuyển chọn Người tham gia (Recruitment Criteria)

- **Số lượng:** **1 người chạy thử (Pilot)** + **7 người tham gia chính thức (`P1` → `P7`)**.
- **Điều kiện bắt buộc (Anti-AI-Cheat):**
  - Hoàn toàn là **người thật bên ngoài lớp học** (bạn bè khác khoa/trường, người thân, anh/chị/em, đồng nghiệp — **tuyệt đối không** mời sinh viên đang học chung HW03).
  - Ưu tiên người dùng phổ thông (**non-IT / non-tester**) hay mua hàng online (Shopee, Lazada, Tiki...) để thu nhận phản hồi tự nhiên nhất; có thể xen kẽ 1–2 sinh viên ngành khác để đa dạng độ tuổi/thói quen.
  - Phải thu thập được **Tên + SĐT hoặc Zalo thật** (trong báo cáo sẽ **che 4 chữ số giữa**, ví dụ `091****567`) vì trợ giảng (TA) có thể gọi ngẫu nhiên 2 người để xác minh.
- **Hình thức thực hiện:** Gặp trực tiếp dùng chung laptop của bạn **hoặc** gọi video chia sẻ màn hình (Google Meet / Zoom / Zalo PC, người dùng điều khiển trình duyệt trên máy hoặc qua UltraViewer/Chrome Remote) + **quay lại màn hình & âm thanh (nếu người tham gia đồng ý)**.

---

## 3. Kịch bản Giao Tiếp Trực Tiếp Giữa Bạn và Người Tham Gia (Moderator-Participant Script)

> **Hướng dẫn sử dụng:** Đọc/nói tự nhiên theo từng bước dưới đây (không cần đọc máy móc từng chữ, nhưng cần giữ đủ **ý trấn an**, **quy tắc Think-Aloud**, **nhiệm vụ không lộ nút bấm**, và **cách chấm SUS**). Thời lượng dự kiến mỗi phiên: **10–15 phút**.

### Giai đoạn A — Chào hỏi, Giới thiệu Bài tập & Trấn an Tâm lý (~2 phút)

**Lời nói gợi ý cho bạn:**
> *"Chào [Tên bạn/anh/chị], cảm ơn [bạn] đã dành khoảng 10–15 phút hỗ trợ mình làm bài thực hành cho môn Kiểm thử Phần mềm ở trường.*
> *Hôm nay mình đang kiểm tra mức độ dễ dùng của một trang web bán hàng thử nghiệm tên là **EShop**. Mục đích là xem giao diện và luồng thao tác trên web có chỗ nào khó hiểu, gây rối hoặc dễ làm người mua nhầm lẫn không, để mình viết báo cáo phân tích cải thiện trải nghiệm người dùng.*
>
> *Trước khi bắt đầu, [bạn] giúp mình nhớ **một nguyên tắc rất quan trọng**: **Hôm nay mình đang test trang web, hoàn toàn KHÔNG phải kiểm tra khả năng dùng máy tính của [bạn].** Không có đúng hay sai từ phía [bạn] cả. Nếu [bạn] thấy khó tìm một nút nào đó, bấm nhầm, hoặc gặp lỗi không đi tiếp được, thì đó **100% là lỗi thiết kế của website** — và chính những chỗ [bạn] khựng lại đó là thông tin quý giá nhất cho bài tập của mình.*
>
> *Vì giảng viên môn học có thể kiểm tra chéo tính xác thực của buổi thử nghiệm, mình xin phép ghi lại tên và SĐT/Zalo của [bạn] (khi nộp bài sẽ che 4 số giữa để bảo mật), và nếu [bạn] đồng ý mình sẽ quay màn hình thao tác trong 10 phút tới để lát nữa ghi chú cho chính xác nha."*

---

### Giai đoạn B — Hướng dẫn "Nói Thành Tiếng" (Think-Aloud) & Những Điều Cần Chú Ý (~1–2 phút)

**Lời nói gợi ý cho bạn:**
> *"Trong lúc thao tác trên web, [bạn] giúp mình làm theo phương pháp **'Nói thành tiếng' (Think-Aloud)** — tức là trong đầu nghĩ gì thì cứ nói to ra như đang tự nhủ vậy. Cụ thể, [bạn] để ý giúp mình **4 điểm sau** để cuối buổi còn chấm điểm khảo sát cho chuẩn:*
>
> 1. ***Độ rõ ràng (Clarity):*** *Mình đang muốn bấm chỗ nào? Nhìn tiêu đề, nhãn chữ tiếng Anh/tiếng Việt, màu nút... có làm mình hiểu đúng hay bị hiểu nhầm không?*
> 2. ***Xử lý khi gặp lỗi (Error Recovery):*** *Nếu web báo lỗi (ví dụ nhập mật khẩu hoặc số điện thoại bị từ chối), câu thông báo đó có giúp mình biết sai ở đâu và cách sửa không, hay bị bế tắc?*
> 3. ***Tốc độ & Sự thuận tiện (Speed):*** *Tìm trang mình cần (như trang Hồ sơ hay Giỏ hàng) có nhanh không, hay phải dò chuột đi tìm lung tung?*
> 4. ***Độ tin cậy & An tâm (Trust):*** *Web có chỗ nào khiến mình thấy thiếu an toàn không? Ví dụ lúc nhập mật khẩu, lúc bấm cập nhật, hay lúc thử hủy đơn hàng có cảm giác chắc chắn, rõ ràng không?*
>
> *Trong suốt quá trình [bạn] làm, **mình sẽ hạn chế tối đa việc chỉ dẫn hay trả lời giúp** để quan sát phản ứng tự nhiên nhất. [Bạn] cứ thử tự xoay xở bình thường nhé; chỉ khi nào gặp lỗi kỹ thuật kẹt cứng quá lâu mình mới can thiệp hỗ trợ nhẹ để mình đi tiếp sang bước sau."*

---

### Giai đoạn C — Giao Nhiệm vụ Hướng Mục Tiêu (Task Scenario — ~5–8 phút)

> **QUY TẮC VÀNG:** Chỉ giao **mục tiêu thực tế** bằng ngôn ngữ đời thường, **tuyệt đối KHÔNG đọc tên route** (`/register`, `/profile`), **KHÔNG chỉ tên nút** (`Sign In`, `Chào...`, `Cập nhật`), để người dùng tự tìm đường!

**Đưa/đọc cho người tham gia tình huống sau:**
> **Tình huống của bạn:**
> *"Giả sử bạn là một khách hàng lần đầu biết đến trang mua sắm **EShop** (`http://localhost:5173`). Hãy thực hiện theo đúng thói quen tự nhiên của bạn các việc sau:*
> 1. *Tạo cho mình một tài khoản thành viên mới (bạn có thể dùng một email giả định bất kỳ miễn dễ nhớ, ví dụ `testuser1@gmail.com`) rồi đăng nhập vào hệ thống.*
> 2. *Sau khi vào được tài khoản, hãy tìm cách **cập nhật đầy đủ thông tin cá nhân** của bạn gồm Họ tên, Số điện thoại liên hệ (theo số Việt Nam quen thuộc như `09...`), và Địa chỉ nhận hàng.*
> 3. *Tiếp theo, hãy kiểm tra mục **theo dõi đơn hàng** của bạn. Nếu tài khoản mới chưa có đơn nào, bạn hãy chọn mua thử nhanh 1 sản phẩm bất kỳ rồi quay lại kiểm tra xem trạng thái đơn hàng đó đang là gì, và thử **hủy đơn hàng** đó xem hệ thống phản hồi ra sao.*
>
> *Bạn sẵn sàng chưa? Bất cứ khi nào sẵn sàng thì mình bắt đầu bấm giờ và bạn cứ vừa làm vừa nói ra suy nghĩ nhé!"*

---

### Giai đoạn D — Hướng Dẫn Điều Phối Bí Mật (MODERATOR CHEAT-SHEET — Chỉ Bạn Xem!)

Dưới đây là **5 điểm bẫy có thật trong mã nguồn EShop** mà hầu hết người tham gia sẽ vấp phải. Bạn **không được báo trước**, hãy chuẩn bị sẵn giấy/bút hoặc mở sẵn file `sessions/P*.md` để ghi lại phản ứng thật của họ và áp dụng **quy tắc can thiệp chuẩn**:

| Bước | Bẫy thực tế trong EShop (Code SUT) | Phản ứng tự nhiên cần quan sát & ghi lại | Khi nào được can thiệp? (Intervention Rule) |
| :---: | :--- | :--- | :--- |
| **1. Đăng ký** (`/register`) | Gợi ý ghi cần *"chữ hoa, chữ thường, số và **ký tự đặc biệt**"*, nhưng regex code (`Register.jsx:15`) lại đòi **khoảng trắng (`\s`)** và **chặn mọi ký tự đặc biệt** như `!`, `@`, `#`! Nút `Đăng Ký` lại tô **màu đỏ** như nút Xóa/Hủy. | Người dùng nghĩ nút đỏ là hủy, hoặc nhập đúng mật khẩu mạnh (`Abc1234!`) nhưng vẫn bị báo *"Mật khẩu quá yếu!"* → bối rối, thử lại 2–3 lần. | **Đợi họ tự thử ít nhất 2 lần (~45–60s)** và nói ra sự khó hiểu. Nếu họ kẹt hoàn toàn không qua nổi bước tạo tài khoản, can thiệp nhẹ: *"Hệ thống này đang có bug nhận nhầm dấu cách thay cho ký tự đặc biệt — bạn thử thay dấu `!` bằng 1 dấu cách (space) ở giữa mật khẩu xem sao nhé"* và **đánh dấu `[Can thiệp ở bước 1]`**. |
| **2. Đăng nhập** (`/login`) | Chuyển sang `/login` nhưng tiêu đề to đùng lại ghi **`"Đăng Ký"`**, ô email ghi **`"Username"`**, nút ghi **`"Sign In"`**, và **ô Mật khẩu là `type="text"` lộ toàn bộ ký tự chữ thường** không che dấu chấm! | Người dùng tưởng đăng ký lỗi bị quay lại trang Đăng ký; giật mình khi thấy mật khẩu hiện rõ mồn một trên màn hình. | **Không cần can thiệp** (trừ khi họ bấm nhầm link `Đăng ký ngay` bên dưới đi vòng lại >45s thì mới hỏi nhẹ: *"Bạn thử đọc kỹ các chữ trên form xem trang này đang làm chức năng gì?"*). |
| **3. Tìm Hồ sơ** (Navbar) | Sau khi đăng nhập, web về Trang chủ (`/`). Thanh trên cùng **không có nút `"Hồ sơ"` hay `"Tài khoản"`**, chỉ có chữ màu vàng **`Chào, <Tên>`** và nút đỏ **`Thoát`**. | Người dùng tìm quanh trang chủ, rà chuột lên header, phân vân không biết bấm vào tên mình có ra trang sửa hồ sơ không. | Đợi tối đa **45–60 giây** xem họ có tự phát hiện click vào `Chào, <Tên>` không. Nếu họ bảo "Không thấy chỗ sửa thông tin đâu cả", mới gợi ý thử bấm vào phần tên tài khoản trên góc phải và ghi `[Can thiệp tìm Hồ sơ]`. |
| **4. Cập nhật SĐT** (`/profile`) | Placeholder ghi `VD: 0912345678`, nhưng regex code (`Profile.jsx:43`) lại là `/^[1-9][0-9]{8,9}$/` **chặn toàn bộ số bắt đầu bằng `0`**! Khi lỗi hay thành công đều bật `window.alert()` chặn màn hình. | 100% người Việt nhập `09xxxxxxxx` sẽ bị popup báo *"Số điện thoại không hợp lệ"* dù đúng 10 số theo gợi ý! Khi sửa thành công thì alert báo thành công nhưng không có thông báo inline rõ ràng. | **Đợi họ tự thử sửa 2 lần (~45–60s)** xem họ phản ứng với sự mâu thuẫn giữa placeholder `0912345678` và lỗi ra sao. Nếu họ kẹt hoàn toàn không lưu được, nói: *"Đúng rồi đó, hệ thống này đang lỗi chặn số 0 ở đầu; bạn thử bỏ số 0 đầu hoặc nhập đại 9 số bắt đầu từ 9 để qua bước kiểm tra đơn hàng tiếp theo nhé"* và ghi `[Can thiệp lỗi SĐT]`. |
| **5. Đặt & Hủy đơn** (Home → Cart → Profile) | Bấm `Thêm vào giỏ` trên Trang chủ **không có bất kỳ thông báo/badge nào hiện lên** (người dùng tưởng chưa bấm được, bấm 2–3 lần). Vào `/profile` lần đầu thấy bảng trống trơn chỉ có 1 dòng chữ khô khan. Sau khi đặt xong quay lại `/profile` bấm **`Hủy đơn`**: **không có popup hỏi xác nhận**, hủy ngay lập tức! | Bối rối khi bấm `Thêm vào giỏ` không thấy phản ứng; giật mình hoặc mất cảm giác an toàn khi bấm `Hủy đơn` mà đơn bị hủy thẳng không hỏi lại *"Bạn có chắc không?"*. | Nếu ở Trang chủ họ bấm `Thêm vào giỏ` nhiều lần rồi thắc mắc "Sao không thấy nhảy số?", **không trả lời vội**, hỏi ngược lại: *"Bạn đoán thử xem sản phẩm đã vào giỏ chưa, bạn sẽ kiểm tra ở đâu?"* để quan sát khả năng tự khám phá! |

---

### Giai đoạn E — Hướng Dẫn Chấm Khảo Sát SUS & Phỏng vấn 4 Chiều Sau Khi Làm (~3–5 phút)

**Lời nói gợi ý chuyển tiếp sang phần khảo sát:**
> *"Rồi, vậy là [bạn] đã trải nghiệm xong toàn bộ luồng từ tạo tài khoản đến kiểm tra/hủy đơn hàng rồi! Bây giờ [bạn] giúp mình trả lời nhanh **10 câu chấm điểm SUS** và **4 câu hỏi cảm nhận ngắn** nhé.*
>
> *Lưu ý cách chấm **bảng 10 câu SUS** cho thật chuẩn với trải nghiệm vừa rồi của [bạn]:*
> - *Mỗi câu có thang từ **1 (Rất không đồng ý)** đến **5 (Rất đồng ý)**.*
> - *Bạn cứ dựa theo **cảm giác trực giác đầu tiên** vừa trải qua ở trên (nghĩ lại xem lúc nãy có bị khựng ở mật khẩu, số điện thoại, hay tiêu đề không), đừng suy nghĩ đắn đo quá lâu.*
> - *Chú ý đọc kỹ chiều của câu hỏi nhé: **các câu lẻ (1, 3, 5, 7, 9)** là câu khen/tích cực (chọn 5 nếu thấy web tốt); còn **các câu chẵn (2, 4, 6, 8, 10)** là câu chê/tiêu cực (chọn 5 nếu thấy web rắc rối, lủng củng; chọn 1 nếu thấy không bị rối)."*

---

## 4. Bộ Công Cụ Đo Lường Chuẩn Hóa (Instruments)

### 4.1. Bảng Câu hỏi System Usability Scale — SUS (Song ngữ Anh–Việt)

*Thang điểm mỗi câu: **1** = Rất không đồng ý (Strongly Disagree) | **2** = Không đồng ý | **3** = Trung lập (Neutral) | **4** = Đồng ý | **5** = Rất đồng ý (Strongly Agree)*

| STT | Nội dung câu hỏi (Tiếng Việt / English Original — Brooke, 1996) | Điểm (1 → 5) |
| :---: | :--- | :---: |
| **Q1** | Tôi nghĩ rằng tôi muốn sử dụng trang web này thường xuyên.<br>*(I think that I would like to use this system frequently.)* | `[ ]` |
| **Q2** | Tôi thấy trang web này phức tạp một cách không cần thiết.<br>*(I found the system unnecessarily complex.)* | `[ ]` |
| **Q3** | Tôi nghĩ trang web này dễ sử dụng.<br>*(I thought the system was easy to use.)* | `[ ]` |
| **Q4** | Tôi nghĩ rằng tôi cần sự hỗ trợ của người có kỹ thuật mới sử dụng được trang web này.<br>*(I think that I would need the support of a technical person to be able to use this system.)* | `[ ]` |
| **Q5** | Tôi thấy các chức năng khác nhau trên trang web được tích hợp khá tốt.<br>*(I found the various functions in this system were well integrated.)* | `[ ]` |
| **Q6** | Tôi nghĩ trang web này có quá nhiều điểm thiếu nhất quán (tiếng Anh/Việt lẫn lộn, màu nút, tiêu đề...).<br>*(I thought there was too much inconsistency in this system.)* | `[ ]` |
| **Q7** | Tôi hình dung rằng hầu hết mọi người sẽ học cách sử dụng trang web này rất nhanh.<br>*(I would imagine that most people would learn to use this system very quickly.)* | `[ ]` |
| **Q8** | Tôi thấy trang web này rất rườm rà / khó chịu khi sử dụng.<br>*(I found the system very cumbersome to use.)* | `[ ]` |
| **Q9** | Tôi cảm thấy rất tự tin khi sử dụng trang web này.<br>*(I felt very confident using the system.)* | `[ ]` |
| **Q10** | Tôi cần phải tìm hiểu rất nhiều thứ trước khi có thể bắt đầu thao tác trên trang web này.<br>*(I needed to learn a lot of things before I could get going with this system.)* | `[ ]` |

> **Công thức tính điểm chuẩn SUS (sẽ tính ở Bước 3):**
> - Các câu lẻ (`Q1, Q3, Q5, Q7, Q9`): $\text{Điểm thành phần} = X_i - 1$
> - Các câu chẵn (`Q2, Q4, Q6, Q8, Q10`): $\text{Điểm thành phần} = 5 - X_i$
> - $\text{Tổng điểm SUS} = 2.5 \times \sum_{i=1}^{10} \text{Điểm thành phần}$ *(Thang `0 – 100`; mức trung bình chuẩn ngành = `68`)*

### 4.2. Bộ 4 Câu Hỏi Phỏng Vấn Sâu Sau Tác Vụ (Post-Task Open-Ended Probes)

Sau khi người dùng điền xong bảng SUS, bạn hỏi thêm 4 câu mở sau (kèm nhắc lại đúng chi tiết họ vừa vấp ở trên màn hình):

1. **Độ rõ ràng (*Clarity*):** *"Trong suốt quá trình từ lúc đăng ký đến lúc kiểm tra đơn hàng, màn hình hoặc dòng chữ/nút bấm nào làm bạn bối rối hay hiểu nhầm nhất? Vì sao?"*
2. **Khả năng phục hồi sau lỗi (*Error Recovery*):** *"Lúc gặp báo lỗi (ví dụ khi tạo mật khẩu hoặc nhập số điện thoại), thông báo của hệ thống có giúp bạn biết mình sai gì để tự sửa không, hay bạn thấy bế tắc hoàn toàn?"*
3. **Tốc độ & Luồng thao tác (*Speed*):** *"Bạn mất thời gian nhất ở bước nào? Nếu được rút gọn hoặc đổi vị trí một nút/chức năng để làm nhanh hơn, bạn muốn đổi chỗ nào?"*
4. **Độ tin cậy (*Trust*):** *"Trải nghiệm nào trên trang web vừa rồi làm bạn cảm thấy thiếu an toàn hoặc mất tin tưởng nhất khi sử dụng thực tế (nếu đây là một shop mua hàng thật)?"*

---

## 5. Danh sách Kiểm tra Chuẩn bị Trước Mỗi Phiên (Pre-Session Checklist)

1. Mở terminal khởi động sẵn Backend (`cd backend && npm start` → cổng `3000`) và Frontend (`cd frontend-web && npm run dev` → cổng `5173`).
2. Kiểm tra nhanh `http://localhost:5173` tải bình thường trên trình duyệt sạch (hoặc mở tab **Ẩn danh / Incognito** mới cho mỗi người tham gia để không bị dính `localStorage` / giỏ hàng / tài khoản của người trước!).
3. Bật phần mềm quay màn hình (OBS, Xbox Game Bar `Win + G`, hoặc tính năng Record của Google Meet/Zoom) nếu người tham gia đồng ý ghi hình.
4. Mở sẵn phiếu ghi chép tương ứng (`sessions/P1.md` → `sessions/P7.md`) và đồng hồ bấm giờ.
