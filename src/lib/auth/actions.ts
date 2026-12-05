"use server";

import { compare } from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, destroySession } from "./session";

export type LoginState = { error: string; email?: string };

const loginSchema = z.object({
  email: z.string().trim().min(1, "请输入邮箱").email("邮箱格式不正确"),
  password: z.string().min(6, "密码至少 6 位"),
  tenant: z.string().trim().optional(),
});

const INVALID = "账号或密码不正确";

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    tenant: formData.get("tenant") ?? undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "输入有误" };
  }

  const { email, password, tenant } = parsed.data;

  const users = await prisma.user.findMany({
    where: {
      email: email.toLowerCase(),
      ...(tenant ? { tenant: { code: tenant } } : {}),
    },
    include: { tenant: true },
    orderBy: { createdAt: "asc" },
  });

  const candidate = users.find(
    (user) => user.status === "ACTIVE" && user.tenant.status === "ACTIVE",
  );

  if (!candidate) {
    return { error: INVALID, email };
  }

  const passwordMatches = await compare(password, candidate.passwordHash);
  if (!passwordMatches) {
    return { error: INVALID, email };
  }

  await createSession(candidate.id, candidate.tenantId);
  await prisma.user.update({
    where: { id: candidate.id },
    data: { lastLoginAt: new Date() },
  });

  redirect("/console");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
