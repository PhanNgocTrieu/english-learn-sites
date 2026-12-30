import type { ContentOrigin, ReportReason, VersionStatus } from "@/db/schema";

export const STATUS_LABELS: Record<VersionStatus, string> = {
  draft: "Bản nháp",
  approved: "Đã duyệt",
  published: "Đang xuất bản",
  withdrawn: "Đã gỡ",
  superseded: "Đã thay bằng bản mới",
};

export const ORIGIN_LABELS: Record<ContentOrigin, string> = {
  ai_draft: "AI soạn",
  curated: "Chọn lọc",
  adapted: "Soạn lại từ tham khảo",
};

export const REASON_LABELS: Record<ReportReason, string> = {
  wrong_answer: "Đáp án sai",
  unclear: "Khó hiểu hoặc có nhiều đáp án đúng",
  typo: "Lỗi chính tả hoặc hiển thị",
  other: "Lý do khác",
};

const FIELD_LABELS: Record<string, string> = {
  passages: "Bài đọc",
  title: "tiêu đề",
  kind: "loại văn bản",
  text: "nội dung",
  questions: "Câu",
  stem: "câu dẫn",
  choices: "lựa chọn",
  answer: "đáp án",
  explanationVi: "giải thích",
  glossary: "Từ vựng",
  term: "từ",
  meaningVi: "nghĩa",
  source: "Nguồn",
  origin: "cách tạo",
  name: "tên nguồn",
  url: "liên kết",
  license: "giấy phép",
  attributionText: "dòng ghi nguồn",
};

/** Đổi đường dẫn trong file nhập thành chữ, ví dụ `questions[0].answer` → "Câu 1, đáp án". */
export function labelPath(path: PropertyKey[]): string {
  return path
    .reduce<string[]>((parts, part) => {
      if (typeof part === "number") return [...parts.slice(0, -1), `${parts.at(-1)} ${part + 1}`];
      return [...parts, FIELD_LABELS[String(part)] ?? String(part)];
    }, [])
    .join(", ");
}
