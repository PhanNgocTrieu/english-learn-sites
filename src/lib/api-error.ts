export const API_ERRORS = {
  invalid_input: { status: 400, message: "Dữ liệu gửi lên không hợp lệ." },
  sign_in_required: { status: 401, message: "Bạn cần đăng nhập để dùng chức năng này." },
  forbidden: { status: 403, message: "Bạn không có quyền dùng chức năng này." },
  not_found: { status: 404, message: "Không tìm thấy nội dung." },
  already_submitted: { status: 409, message: "Bài này đã được nộp." },
  deadline_passed: { status: 409, message: "Đã hết giờ làm bài." },
  not_enough_content: { status: 409, message: "Chưa đủ câu hỏi đã xuất bản." },
  attempt_in_progress: { status: 409, message: "Bạn đang có một lượt làm dở." },
} as const;

export type ApiErrorCode = keyof typeof API_ERRORS;

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string = API_ERRORS[code].message,
    /** Dữ liệu kèm theo phản hồi, ví dụ `attemptId` của lượt đang làm dở. */
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Bọc một route handler: lỗi đã biết thành JSON đúng contract, lỗi khác để Next.js ghi log và trả 500. */
export function withApiErrors<Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      return Response.json(
        { ...error.details, error: { code: error.code, message: error.message } },
        { status: API_ERRORS[error.code].status },
      );
    }
  };
}
