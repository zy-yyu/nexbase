"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

/** 把当前用户的通知全部标记为已读 */
export async function markAllReadAction(): Promise<void> {
  const session = await getSession();
  if (!session) return;

  await prisma.notification.updateMany({
    where: { tenantId: session.tenant.id, userId: session.user.id, readAt: null },
    data: { readAt: new Date() },
  });

  revalidatePath("/console/notifications");
  revalidatePath("/console");
}
