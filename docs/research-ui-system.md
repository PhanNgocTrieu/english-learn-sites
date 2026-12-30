# Nghiên cứu: UI và hệ thống cho website học tiếng Anh

Ngày: 2026-12-30. Nhãn: **[Nguồn]** = có tài liệu dẫn; **[Đề xuất]** = nhận định thiết kế, chưa kiểm chứng với người dùng.

## 1. Kết luận

Mục tiêu (người dùng chốt 2026-12-30): luyện **TOEIC, IELTS, VSTEP** cho học sinh, sinh viên và người đi làm.

**[Đề xuất]** Website luyện thi theo mục tiêu điểm: chọn kỳ thi, luyện theo từng phần, thi thử có giờ, xem lỗi, rồi ôn lại bằng FSRS. Giữ ý "luôn rõ bước tiếp theo" của Duolingo, nhưng lộ trình đi theo *phần thi*, không theo khóa A1 tổng quát.
Xây mới bằng Next.js + PostgreSQL, tham khảo OpenLingo (MIT), không fork.
Làm **TOEIC Nghe & Đọc trước**: toàn trắc nghiệm nên chấm tự động, chính xác, không cần AI chấm. Phần Nghe/Đọc VSTEP cũng là trắc nghiệm nên dùng lại được phần lớn hệ thống.

## 2. Các mô hình đã so sánh

| Sản phẩm | Điểm mạnh nên học | Điểm yếu |
|---|---|---|
| Duolingo | Một lộ trình, luôn rõ bước tiếp theo; ôn tập nằm trong lộ trình [1][2] | Luyện nói mỏng, thưởng cho việc hoàn thành bài [3] |
| Busuu | Khóa học có cấu trúc A1–C1; người bản xứ sửa bài [3][4] | Cần cộng đồng đủ lớn |
| ELSA Speak | Chỉ ra lỗi phát âm cụ thể [3] | Không phải khóa học đầy đủ |
| Speak | Hội thoại AI [3] | Cần mạng; chi phí AI theo lượt dùng |
| Babbel | Giải thích ngữ pháp rõ, hội thoại thực tế [3] | Ít yếu tố tạo thói quen |

Độ tin cậy: các bài so sánh ứng dụng phần lớn do bên bán hoặc trang affiliate viết. Duolingo không công bố số liệu đo được cho thiết kế lộ trình (2022); bài 2026 chỉ nói tương tác "cao hơn", không có con số.

## 3. UI

### Điều hướng [Đề xuất]
Bốn mục: **Học · Luyện đề · Ôn tập · Tiến độ**. Thanh dưới trên điện thoại, cột trái trên desktop.

### Màn hình
- **Bắt đầu:** chọn kỳ thi, điểm mục tiêu, ngày thi; làm bài kiểm tra đầu vào ngắn (bỏ qua được).
- **Học:** một nút chính là việc cần làm tiếp theo, bên dưới là lộ trình theo phần thi, ưu tiên phần yếu.
- **Luyện đề:** hai chế độ. *Luyện tập*: giải thích ngay sau mỗi câu. *Thi thử*: đủ thời gian, không gợi ý, nộp bài mới xem kết quả.
- **Làm bài:** desktop chia đôi (đoạn văn bên trái, câu hỏi bên phải); điện thoại chuyển qua lại giữa hai phần. Có đồng hồ, bảng số câu, đánh dấu xem lại, tự lưu.
- **Xem lại:** đáp án, giải thích tiếng Việt, câu dẫn chứng trong bài, transcript; lưu từ mới vào Ôn tập.
- **Ôn tập:** từ vựng và câu từng sai, xếp lịch bằng FSRS.
- **Tiến độ:** tỉ lệ đúng theo phần thi và dạng câu hỏi. Điểm quy đổi luôn ghi là *ước tính*.

### Nguyên tắc
- Đơn giản nhưng rõ; tiêu đề ở vị trí cố định; ít kiểu chữ; dùng khoảng trắng thay cho khung bao [2] [Nguồn].
- Đúng/sai luôn có icon và chữ, không chỉ dùng màu; vùng chạm từ 44px; dùng được bằng bàn phím; WCAG 2.2 AA [Đề xuất].
- Font phải hiển thị tốt cả dấu tiếng Việt lẫn ký hiệu IPA, ví dụ Be Vietnam Pro cho giao diện và Noto Sans cho IPA; cần thử thực tế [Đề xuất].

### Gamification [Đề xuất]
Có streak (kèm ngày nghỉ) và mục tiêu ngày. Chưa làm bảng xếp hạng, và không dùng "tim" chặn người học khi sai.
Các phân tích tổng hợp cho kết quả rất chênh lệch (g = 0,257 cho động lực nội tại; r = 0,31; d = 1,12 với khoảng tin cậy rộng) và không đo riêng cho học ngoại ngữ [5]. Vì vậy đây là phần hỗ trợ, không phải lõi.

## 4. Hệ thống

| Phần | Chọn | Lý do |
|---|---|---|
| Web | Next.js, TypeScript, Tailwind, PWA | Một codebase; các dự án nguồn mở cùng loại dùng nhiều |
| Dữ liệu | PostgreSQL + Drizzle | Tiến độ và lịch sử ôn là dữ liệu quan hệ |
| Đăng nhập | Better Auth | OpenLingo dùng; dữ liệu nằm trong DB của mình |
| Ôn tập | `ts-fsrs` (MIT, cần Node >= 24) | Xem bên dưới |
| Nội dung | File có schema trong Git, nạp vào DB | Kiểm duyệt và quản lý phiên bản được |
| Audio, ảnh (GĐ 2) | File ở kho lưu trữ (R2/S3); database chỉ lưu đường dẫn, transcript, thời lượng, nguồn | Database nhẹ, phát audio nhanh |
| Phát âm (GĐ 4) | Azure Speech, sau một adapter | Chấm tới từng âm; en-US đầy đủ nhất [6] |
| AI soạn nội dung; nhận xét Viết (GĐ 3) | LLM qua server, có hạn mức | Kiểm soát chi phí, không lộ API key |

**FSRS:** trong benchmark gồm khoảng 350 triệu lượt ôn được đánh giá, FSRS-7 với tham số mặc định có log loss 0,362, còn HLR của Duolingo là 0,469 (thấp hơn là tốt hơn) [7]. Đây là khả năng *dự đoán trí nhớ* trên người dùng Anki, không phải bằng chứng trực tiếp rằng người học giỏi hơn.

**Luồng lõi:** trả lời → lưu → câu sai và từ mới thành thẻ FSRS → trang Học chọn việc tiếp theo.

**Thực thể:** User, Goal, Exam, ExamPart, Stimulus (đoạn văn/audio/ảnh), Question, TestForm, TestAttempt, Answer, VocabItem, ReviewCard, ReviewLog, ContentSource.
Cấu trúc kỳ thi là *dữ liệu cấu hình*, không viết cứng trong code, để thêm kỳ thi hoặc đổi định dạng dễ dàng.

### Mã nguồn mở
| Repo | Giấy phép | Nhận xét |
|---|---|---|
| pretzelai/openlingo | MIT | Gần nhất về stack; 9 dạng bài. Dùng SM-2, trọng tâm là chat AI. Cập nhật cuối 05/2026 |
| sanidhyy/duolingo-clone | MIT | Tham khảo UI lộ trình; còn cập nhật (12/2026) |
| kantord/LibreLingo | AGPL-3.0 | Đã lưu trữ; giấy phép ràng buộc. Không nên dùng |

## 5. Cấu trúc kỳ thi

**TOEIC Nghe & Đọc** [9, chính thức]: 200 câu, 2 giờ; mỗi kỹ năng 5–495 điểm.

| Part | Nội dung | Số câu |
|---|---|---|
| 1 | Mô tả ảnh | 6 |
| 2 | Hỏi – đáp | 25 |
| 3 | Hội thoại | 39 |
| 4 | Bài nói | 30 |
| 5 | Hoàn thành câu | 30 |
| 6 | Hoàn thành đoạn văn | 16 |
| 7 | Đọc hiểu (đoạn đơn 29, nhiều đoạn 25) | 54 |

Nghe khoảng 45 phút, Đọc 75 phút. **TOEIC Nói & Viết** [10, chính thức]: Nói 11 câu, khoảng 20 phút; Viết 8 câu.

**VSTEP bậc 3–5** [11, Quyết định 729/QĐ-BGDĐT, 2015]:

| Kỹ năng | Thời gian | Nội dung |
|---|---|---|
| Nghe | khoảng 40 phút | 3 phần, 35 câu trắc nghiệm |
| Đọc | 60 phút | 4 bài, 40 câu trắc nghiệm, tổng 1.900–2.050 từ |
| Viết | 60 phút | Thư khoảng 120 từ (1/3 điểm); luận khoảng 250 từ (2/3 điểm) |
| Nói | 12 phút | 3 phần |

Mỗi kỹ năng thang 10; trung bình 4 kỹ năng: 4,0–5,5 = bậc 3; 6,0–8,0 = bậc 4; 8,5–10 = bậc 5.

**IELTS** [12]: Nghe 40 câu (khoảng 30 phút); Đọc 40 câu (60 phút); Viết 2 bài (60 phút, Task 2 nặng gấp đôi); Nói 3 phần (11–14 phút). Có nhiều dạng câu hỏi ngoài trắc nghiệm. IELTS bỏ dần thi giấy từ giữa 2026, định dạng không đổi [13], nên giao diện thi trên máy càng có ích.

Âm cuối tiếng Anh là điểm khó của người Việt [8]; dùng cho phần Nói ở giai đoạn 4.

## 6. Quy trình nội dung

Ba nguồn: **(a)** AI soạn, người dùng sửa; **(b)** đọc tài liệu, chọn lọc phần phù hợp; **(c)** tổng hợp hoặc soạn lại từ tài liệu tham khảo, ghi nguồn rõ ràng.

Cả ba đi chung một luồng: `nháp → kiểm tra tự động → người duyệt → xuất bản`. Chỉ nội dung đã duyệt mới hiện cho người học.

- Kiểm tra tự động: đúng schema và số lựa chọn, có một đáp án đúng, có giải thích, độ dài phù hợp, không trùng câu cũ, có nguồn.
- Người duyệt: đáp án có thật sự duy nhất không, tiếng Anh tự nhiên, độ khó đúng phần thi.
- Mỗi mục lưu: cách tạo (a/b/c), nguồn, URL, giấy phép, người duyệt, ngày duyệt.

**Bản quyền: ghi nguồn không thay cho xin phép.**

| Tài liệu | Cách dùng |
|---|---|
| Đề ETS, IELTS/Cambridge, sách luyện thi | Chỉ học *cấu trúc và dạng câu hỏi*, rồi viết câu mới. Không chép, không chỉ đổi vài từ. ETS không cho đăng tài liệu của họ trên web công khai [14]; IELTS yêu cầu đồng ý bằng văn bản [15] |
| Câu Tatoeba | Dùng được kèm ghi nguồn (mặc định CC BY 2.0 FR); audio phải kiểm tra từng người đóng góp |
| LibriVox | Được liệt kê là phạm vi công cộng; kiểm tra lại từng bản thu |
| VOA, Oxford 3000/5000, English Profile | Chưa xác nhận điều khoản; chưa dùng |

TOEIC và IELTS là nhãn hiệu: không dùng logo, ghi rõ website không được ETS hay IELTS bảo trợ. Đây không phải tư vấn pháp lý.

## 7. Lộ trình [Đề xuất]

1. **MVP:** TOEIC Part 5, 6, 7 (chưa cần audio), luyện tập và thi thử, xem lại, ôn FSRS, công cụ soạn và duyệt nội dung.
2. TOEIC Part 1–4 (audio, ảnh); VSTEP Nghe và Đọc.
3. IELTS Nghe và Đọc (thêm dạng câu hỏi); Viết với AI nhận xét, ghi rõ là tham khảo.
4. Phần Nói và phát âm.

## 8. Chưa xác minh

- Giá Azure Speech: trang giá không hiển thị số. Free tier có 5 giờ audio/tháng, chưa rõ có gồm chấm phát âm không.
- Chấm phát âm trực tiếp trong trình duyệt: tài liệu đã đọc chỉ có mẫu Node.js. Có báo cáo điểm thấp sai cho âm /th/, nên cần thử với giọng Việt trước khi cam kết.
- Chưa trực tiếp dùng thử các ứng dụng và chưa phỏng vấn người học.
- Tin TOEIC 4 kỹ năng đổi định dạng từ 08/2026: chỉ thấy ở trang luyện thi; chưa thấy trang ETS nào xác nhận.
- Quyết định 729 có bị thay thế sau 2015 không: chưa xác nhận; các bài viết 2026 vẫn mô tả cùng số câu.
- Bảng quy đổi điểm thô TOEIC/IELTS thay đổi theo đề, nên điểm trên website chỉ là ước tính.

## Nguồn
1. https://blog.duolingo.com/new-duolingo-home-screen-design
2. https://blog.duolingo.com/core-tabs-redesign
3. Tổng hợp từ kết quả tìm kiếm, chưa đọc toàn văn: https://www.clozemaster.com/blog/?p=7678 , https://toolradar.com/guides/best-apps-to-learn-english , https://www.ibtimes.com.au/best-ai-apps-learning-english-2027-1880395
4. https://www.lingq.com/blog/busuu-review/ (đối thủ của Busuu; đọc qua kết quả tìm kiếm)
5. Qua kết quả tìm kiếm: https://pmc.ncbi.nlm.nih.gov/articles/PMC10591086/ , https://link.springer.com/doi/10.1007/s11423-023-10337-7 , https://journals.sagepub.com/doi/10.1177/21582440261421375
6. https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment
7. https://github.com/open-spaced-repetition/srs-benchmark
8. Qua kết quả tìm kiếm: https://mdpi.com/2226-471X/9/10/327 , https://ctujs.ctu.edu.vn/index.php/ctujs/article/view/448
9. ETS, Examinee Handbook – TOEIC Listening & Reading (PDF, tải từ https://www.ets.org/toeic/test-takers/about/listening-reading.html)
10. ETS, Examinee Handbook – TOEIC Speaking & Writing (PDF, cùng trang)
11. https://hoatieu.vn/phap-luat/quyet-dinh-729-qd-bgddt-nam-2015-ve-dang-de-thi-danh-gia-nang-luc-su-dung-tieng-anh-tu-bac-3-den-bac-5-111605 (bản đăng lại toàn văn)
12. Qua kết quả tìm kiếm: https://takeielts.britishcouncil.org/take-ielts/test-format
13. Qua kết quả tìm kiếm: https://ielts.org/news-and-insights/updates-to-ielts-test-delivery
14. Qua kết quả tìm kiếm: https://www.ets.org/legal/permissions/licensing.html
15. Qua kết quả tìm kiếm: https://ielts.org/legal/ielts-copyright-and-trade-mark-statement

## Lệnh spec-kit tiếp theo

```text
/speckit-constitution Dựa trên docs/research-ui-system.md: ưu tiên hiệu quả học hơn gamification; chỉ xuất bản nội dung đã được người duyệt và có nguồn, giấy phép; không chép đề có bản quyền; mobile-first; WCAG 2.2 AA; có test cho logic chấm bài và lịch ôn; giảm thiểu dữ liệu cá nhân; giữ kiến trúc đơn giản.

/speckit-specify MVP website luyện thi cho người Việt, bắt đầu với TOEIC Part 5, 6, 7: đặt mục tiêu; luyện theo part có giải thích tiếng Việt; thi thử tính giờ và xem lại; câu sai và từ mới vào ôn tập ngắt quãng; tiến độ theo part; người quản trị soạn, nhập và duyệt nội dung kèm nguồn. Cấu trúc kỳ thi phải mở rộng được cho VSTEP và IELTS. Chưa gồm phần Nghe, Nói, Viết, thanh toán. Tham khảo docs/research-ui-system.md.

/speckit-clarify

/speckit-plan Next.js, TypeScript, Tailwind, PostgreSQL, Drizzle, Better Auth, ts-fsrs. Nội dung là file có schema trong repo. Xem mục 4 của docs/research-ui-system.md.

/speckit-tasks
/speckit-implement
/speckit-converge
```
