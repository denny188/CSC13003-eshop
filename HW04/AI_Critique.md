# AI Critique — HW04 Automation Testing (`23120233`)

- **Sinh viên thực hiện:** Nguyễn Lê Hữu Điền (`23120233`)
- **Bài tập:** HW04 – Automation Testing (`HW04-AI`)
- **Yêu cầu (§10):** Một đoạn văn phản biện từ **200–300 từ**, trả lời 3 câu hỏi: AI sai/thiên kiến/thiếu ở đâu, vì sao không tự phát hiện, và nguyên tắc hợp tác với AI rút ra.

---

<!-- CRITIQUE_BODY_START -->
Trong quá trình tự động hóa kiểm thử ba tính năng web của EShop bằng Playwright, AI bộc lộ bốn nhóm sai sót rõ rệt về định vị phần tử, đồng bộ trình duyệt, độ chặt của assertion và cô lập dữ liệu. Ở bản nháp đầu cho FR-03, AI mặc định gọi `getByLabel()` theo mẫu sách giáo khoa khiến toàn bộ kịch bản timeout do `ForgotPassword.jsx` thiếu thuộc tính `htmlFor`, đồng thời đặt `waitForEvent('dialog')` sau `click()` gây deadlock khi `alert()` chạy đồng bộ ở phía client, chèn `waitForTimeout()` cứng và bỏ qua chuẩn OTP 6 chữ số lẫn regex mật khẩu. Tại FR-10, bản nháp AI chỉ chọn dòng `.first()` nên lỗi trên CSDL trống, bỏ sót quyền tự hủy đơn `shipping` cùng lỗi Stored XSS ở địa chỉ giao hàng, và gặp race condition khi tải lại cứng `/profile` trên WebKit. Nghiêm trọng nhất ở FR-15, assertion yếu `toContainText` chỉ kiểm tra tên mới xuất hiện trong bảng nên bỏ lọt hoàn toàn lỗi ghi đè tên mọi sản phẩm còn lại khi sửa một bản ghi. Nguyên nhân cốt lõi là AI tối ưu theo khuôn mẫu tổng quát từ mô tả tóm tắt, không chủ động đối chiếu DOM thực tế, vòng lặp sự kiện trình duyệt hay bất biến dữ liệu chéo dòng. Nguyên tắc cốt lõi tôi rút ra là để AI dựng khung theo từng bước, nhưng con người phải giữ quyền kiểm định DOM thật, chốt oracle theo SRS, áp dụng cổng kiểm định tĩnh và thực chứng đồng nhất trên đủ ba trình duyệt.
<!-- CRITIQUE_BODY_END -->
