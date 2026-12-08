import { prisma } from "@/lib/db";
import { readSmtpConfig, sendMail } from "./smtp";

/**
 * 把通知以邮件形式发出去。
 *
 * 调用时机必须在**事务提交之后**：SMTP 是外部慢操作，
 * 放进事务会把数据库连接一直占着，且邮件发出却回滚会造成误导。
 *
 * 失败只记日志，不影响主流程——邮件是附加能力，不是业务前提。
 */
export async function dispatchNotificationEmails(notificationIds: string[]): Promise<void> {
  if (notificationIds.length === 0) return;
  if (!readSmtpConfig()) return; // 未配置 SMTP 时静默跳过

  const notifications = await prisma.notification.findMany({
    where: { id: { in: notificationIds } },
    include: { user: { select: { email: true, name: true } } },
  });

  for (const notification of notifications) {
    const to = notification.user.email;
    if (!to) continue;

    try {
      await sendMail({
        from: "",
        to,
        subject: notification.title,
        text: [notification.body ?? "", notification.link ?? ""].filter(Boolean).join("\n\n"),
      });
    } catch (error) {
      console.error("[mail] 发送失败", notification.id, (error as Error).message);
    }
  }
}
