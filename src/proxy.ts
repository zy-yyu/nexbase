import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { validateSessionToken } from "@/lib/auth/session";

/**
 * 请求进入渲染之前的统一入口。
 *
 * 会话校验放在这里，而不是放进控制台外壳：
 * 外壳在 Suspense 里流式输出，等它发现会话无效时响应头已经发出，
 * redirect 发不出去，只能渲染一个「已失效」的界面——而那个界面一旦清 cookie，
 * 用户就被真的登出了（提交表单后跳登录页就是这么来的）。
 *
 * proxy 跑在 Node.js 运行时，可以直接查库；代价是每个控制台请求多一次查询。
 */
export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const isConsole = pathname.startsWith("/console");
  const isLogin = pathname === "/login";

  // 只有控制台与登录页需要判断会话，其它页面直接放行（少一次查库）
  if (isConsole || isLogin) {
    const authenticated = token ? await validateSessionToken(token) : false;

    if (isConsole && !authenticated) {
      const response = NextResponse.redirect(new URL("/login", request.url));
      // 关键：无效会话必须当场清掉 cookie，否则代理会把 /login 又转回 /console，形成死循环
      response.cookies.delete(SESSION_COOKIE);
      response.headers.set("x-request-id", requestId);
      return response;
    }

    if (isLogin && authenticated) {
      const response = NextResponse.redirect(new URL("/console", request.url));
      response.headers.set("x-request-id", requestId);
      return response;
    }

    if (isLogin && token && !authenticated) {
      // 带着过期 cookie 打开登录页：清掉，避免登录后又被代理弹回来
      const response = NextResponse.next({ request: { headers: withRequestId(request, requestId) } });
      response.cookies.delete(SESSION_COOKIE);
      response.headers.set("x-request-id", requestId);
      return response;
    }
  }

  const response = NextResponse.next({ request: { headers: withRequestId(request, requestId) } });
  response.headers.set("x-request-id", requestId);
  return response;
}

function withRequestId(request: NextRequest, requestId: string) {
  const headers = new Headers(request.headers);
  headers.set("x-request-id", requestId);
  return headers;
}

export const config = {
  // 排除静态资源，避免给每个文件请求都加头
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico|css|js)$).*)"],
};
