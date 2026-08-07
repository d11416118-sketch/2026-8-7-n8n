import { uploadKnowledge } from "@/src/lib/n8n/extensions";
import { integrationResponse, validationError } from "@/src/lib/route-utils";
import { requireApiRole } from "@/src/lib/demo-auth";

export async function POST(request: Request) {
  const unauthorized = await requireApiRole("seller");
  if (unauthorized) return unauthorized;
  const form = await request.formData();
  const file = form.get("file");
  const scope = form.get("scope");
  const documentType = form.get("document_type");
  if (!(file instanceof File) || file.size === 0 || !["platform", "store"].includes(String(scope)) || !documentType) {
    return validationError({ file: "請選擇 PDF 或 TXT 檔案，並填寫文件資料。" });
  }
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!extension || !["pdf", "txt"].includes(extension)) return validationError({ file: "僅支援 PDF 或 TXT。" });
  return integrationResponse(await uploadKnowledge(form));
}
