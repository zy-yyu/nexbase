import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { NOTIFICATION_TYPES, resolveChoice, type ChannelChoice, type NotificationTypeKey } from "./types";

export {
  DEFAULT_CHOICE,
  NOTIFICATION_TYPES,
  NOTIFICATION_TYPE_LABEL,
  resolveChoice,
  type ChannelChoice,
  type NotificationTypeKey,
} from "./types";

export async function loadChoices(userId: string): Promise<ChannelChoice[]> {
  const rows = await prisma.notificationPreference.findMany({
    where: { userId },
    select: { type: true, inApp: true, email: true },
  });
  return NOTIFICATION_TYPES.map((type) => resolveChoice(rows, type));
}

type Tx = Prisma.TransactionClient;

/** 事务内读取偏好：通知与业务同生共死，偏好也读同一份数据 */
export async function choiceInTx(tx: Tx, userId: string, type: NotificationTypeKey): Promise<ChannelChoice> {
  const row = await tx.notificationPreference.findUnique({
    where: { userId_type: { userId, type } },
    select: { inApp: true, email: true },
  });
  return row ? { inApp: row.inApp, email: row.email } : { inApp: true, email: true };
}
