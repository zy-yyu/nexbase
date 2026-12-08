import type { Prisma } from "@/generated/prisma/client";

type Tx = Prisma.TransactionClient;

export type NotificationInput = {
  tenantId: string;
  userId: string;
  type: "TASK_ASSIGNED" | "INSTANCE_FINISHED" | "INSTANCE_REJECTED";
  title: string;
  body?: string;
  link?: string;
  /** 关联的流程实例：实例删除时通知会级联清理 */
  instanceId?: string;
};

/** 在业务事务里写通知，保证"任务建好"和"通知发出"同生共死 */
export async function createNotification(
  tx: Tx,
  input: NotificationInput,
): Promise<{ id: string }> {
  return tx.notification.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      link: input.link ?? null,
      instanceId: input.instanceId ?? null,
    },
    select: { id: true },
  });
}

export function taskText(definitionName: string, nodeName: string) {
  return {
    title: `待办：${nodeName}`,
    body: `「${definitionName}」有一条新的待办等你处理`,
  };
}

export function finishedText(definitionName: string) {
  return {
    title: `已办结：${definitionName}`,
    body: "你的申请已通过全部审批",
  };
}

export function rejectedText(definitionName: string) {
  return {
    title: `已驳回：${definitionName}`,
    body: "你的申请被驳回，可查看流转记录了解原因",
  };
}
