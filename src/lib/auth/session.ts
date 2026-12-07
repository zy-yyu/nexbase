import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from "./constants";

export type SessionRole = {
  code: string;
  name: string;
  dataScope: "ALL" | "DEPARTMENT" | "DEPARTMENT_AND_CHILDREN" | "SELF";
};

export type SessionUser = {
  sessionId: string;
  tenant: { id: string; code: string; name: string };
  user: { id: string; name: string; email: string; departmentId: string | null };
  roles: SessionRole[];
  permissions: string[];
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(
  userId: string,
  tenantId: string,
  meta?: { ip?: string; userAgent?: string },
) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      tenantId,
      expiresAt,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
    },
  });

  const store = await cookies();
  // 纯 HTTP 部署（用 IP 访问）时必须关掉 Secure，否则浏览器会丢弃 Cookie。
  // 配好 HTTPS 后把 COOKIE_SECURE 设为 true。
  const secure =
    process.env.COOKIE_SECURE === "true"
      ? true
      : process.env.COOKIE_SECURE === "false"
        ? false
        : process.env.NODE_ENV === "production";

  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return token;
}

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        include: {
          tenant: true,
          roles: {
            include: {
              role: {
                include: {
                  permissions: { include: { permission: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!session) return null;
  if (session.revokedAt) return null;
  if (session.expiresAt.getTime() <= Date.now()) return null;
  if (session.user.status !== "ACTIVE") return null;
  if (session.user.tenant.status !== "ACTIVE") return null;

  const permissions = new Set<string>();
  for (const userRole of session.user.roles) {
    for (const rolePermission of userRole.role.permissions) {
      permissions.add(rolePermission.permission.code);
    }
  }

  return {
    sessionId: session.id,
    tenant: {
      id: session.user.tenant.id,
      code: session.user.tenant.code,
      name: session.user.tenant.name,
    },
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      departmentId: session.user.departmentId,
    },
    roles: session.user.roles.map((userRole) => ({
      code: userRole.role.code,
      name: userRole.role.name,
      dataScope: userRole.role.dataScope,
    })),
    permissions: [...permissions].sort(),
  };
});

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (token) {
    await prisma.session.updateMany({
      where: { tokenHash: hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  store.delete(SESSION_COOKIE);
}

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

/** 具备指定权限码才放行，否则退回工作台 */
export async function requirePermission(code: string): Promise<SessionUser> {
  const session = await requireSession();
  if (!session.permissions.includes(code)) {
    redirect("/console");
  }
  return session;
}
