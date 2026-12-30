import { z } from "zod";
import { ApiError } from "./api-error";

export async function readJson<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  const parsed = schema.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) throw new ApiError("invalid_input");
  return parsed.data;
}

/** Tham số trên đường dẫn: sai định dạng nghĩa là không có tài nguyên đó. */
export function readParam<T extends z.ZodType>(value: unknown, schema: T): z.infer<T> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new ApiError("not_found");
  return parsed.data;
}

export const idParam = z.uuid();
export const positionParam = z.string().regex(/^[1-9]\d{0,3}$/).transform(Number);
