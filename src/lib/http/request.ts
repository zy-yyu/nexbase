import { headers } from "next/headers";

export type RequestContext = { ip: string | null; userAgent: string | null };

/**
 * 取请求的 IP 与 UA。
 * 生产环境经过 Nginx 反代，真实 IP 在 x-forwarded-for 的第一段。
 */
export async function getRequestContext(): Promise<RequestContext> {
  try {
    const headerList = await headers();
    const forwarded = headerList.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || headerList.get("x-real-ip") || null;
    const userAgent = headerList.get("user-agent")?.slice(0, 200) ?? null;
    return { ip, userAgent };
  } catch {
    // 在非请求上下文（如构建期）调用时不要抛错
    return { ip: null, userAgent: null };
  }
}
