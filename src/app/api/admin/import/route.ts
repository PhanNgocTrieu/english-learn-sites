import { getDb } from "@/db/client";
import { ApiError, withApiErrors } from "@/lib/api-error";
import { requireAdmin } from "@/lib/current-user";
import { importContent, MAX_IMPORT_BYTES } from "@/modules/content/import";

export const POST = withApiErrors(async (request: Request) => {
  await requireAdmin();
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) throw new ApiError("invalid_input", "Hãy chọn một file JSON.");
  if (file.size > MAX_IMPORT_BYTES) throw new ApiError("invalid_input", "File lớn hơn 5 MB.");
  return Response.json(await importContent(getDb(), await file.text()));
});
