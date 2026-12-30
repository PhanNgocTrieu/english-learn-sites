import type { ContentOrigin, VersionStatus } from "@/db/schema";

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
