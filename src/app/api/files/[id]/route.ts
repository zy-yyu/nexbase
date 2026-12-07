import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { readUpload } from "@/lib/storage";

/** 附件下载：必须登录，且只能取本租户的文件 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return new Response("登录已失效，请重新登录", { status: 401 });
  }

  const { id } = await params;
  const attachment = await prisma.attachment.findFirst({
    where: { id, tenantId: session.tenant.id },
    select: { filename: true, mimeType: true, storageKey: true },
  });

  if (!attachment) {
    return new Response("文件不存在", { status: 404 });
  }

  let data: Buffer;
  try {
    data = await readUpload(attachment.storageKey);
  } catch {
    return new Response("文件已丢失", { status: 410 });
  }

  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Length": String(data.byteLength),
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(attachment.filename)}`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
