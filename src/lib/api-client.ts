export type ApiResponse<T> =
  | { status: "ok"; data: T }
  | { status: "error"; code: string; message: string; data: Record<string, unknown> }
  /** Không tới được máy chủ, hoặc máy chủ đang lỗi: có thể thử lại. */
  | { status: "unreachable" };

export async function callApi<T>(method: string, url: string, body?: unknown): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status >= 500) return { status: "unreachable" };
    const data = response.status === 204 ? null : await response.json();
    if (response.ok) return { status: "ok", data };
    return { status: "error", code: data.error.code, message: data.error.message, data };
  } catch {
    return { status: "unreachable" };
  }
}

export const UNREACHABLE_MESSAGE = "Không kết nối được với máy chủ. Hãy kiểm tra mạng rồi thử lại.";
