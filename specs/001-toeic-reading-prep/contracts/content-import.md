# Contract: File nhập nội dung

File JSON, UTF-8, tối đa 5 MB và 500 mục. Zod trong `src/modules/content` là bản thực thi của định dạng này.

```json
{
  "schemaVersion": 1,
  "exam": "toeic-reading",
  "items": [
    {
      "externalId": "p5-0001",
      "part": "5",
      "passages": [],
      "questions": [
        {
          "stem": "The manager asked all employees to submit their reports ______ Friday.",
          "choices": { "A": "by", "B": "until", "C": "since", "D": "during" },
          "answer": "A",
          "explanationVi": "\"By\" chỉ hạn chót: nộp muộn nhất là thứ Sáu."
        }
      ],
      "glossary": [{ "term": "submit", "meaningVi": "nộp" }],
      "source": {
        "origin": "ai_draft",
        "name": "Bản nháp do AI soạn cho dự án",
        "url": null,
        "license": "Nội dung của dự án",
        "attributionRequired": false,
        "attributionText": null
      }
    }
  ]
}
```

## Quy tắc

- `passages`: danh sách `{ "title": string | null, "kind": string, "text": string }`. Theo `format` của part trong cấu hình kỳ thi: `sentence` (Part 5) để trống; `cloze` (Part 6) và `reading` (Part 7) có ít nhất một bài. Chỗ trống của `cloze` ghi là `[[1]]`, `[[2]]`, khớp thứ tự câu hỏi, và `stem` được để trống.
- `choices`: khóa là các chữ cái liên tiếp từ `A`, đúng số lựa chọn của part.
- `origin`: `ai_draft`, `curated` hoặc `adapted`.
- Văn bản là chữ thuần. HTML không được hiển thị như HTML.
- **Lỗi, không nhập mục đó**: sai cấu trúc hoặc kiểu, part không tồn tại, sai số hoặc lặp lựa chọn, thiếu `stem`, sai chỗ trống, `source.url` không phải http(s), đáp án không nằm trong lựa chọn, `externalId` trùng trong file hoặc đã có trong hệ thống.
- **Cảnh báo, vẫn thành bản nháp**: thiếu giải thích, nguồn hoặc giấy phép; nội dung trùng. Các mục thiếu này bị chặn ở bước duyệt.
- Trường lạ bị báo lỗi. Vì vậy file không thể khai `status` hay người duyệt.
- JSON không đọc được hoặc sai `schemaVersion` hay `exam`: từ chối cả file.

## Kết quả

```json
{
  "imported": 98,
  "failed": 2,
  "issues": [
    {
      "severity": "error",
      "path": "items[4].questions[0].answer",
      "externalId": "p5-0005",
      "message": "Đáp án \"E\" không có trong các lựa chọn."
    }
  ]
}
```

Các mục hợp lệ được ghi trong một transaction. Nhập lại cùng file không tạo bản sao đối với mục có `externalId`.
