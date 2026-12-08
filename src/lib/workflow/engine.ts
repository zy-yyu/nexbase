import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import {
  findStartNode,
  pickNextNode,
  workflowSchemaSchema,
  type WorkflowNode,
  type WorkflowSchema,
} from "./schema";
import { createNotification, finishedText, rejectedText, taskText } from "@/lib/notification";
import { dispatchNotificationEmails } from "@/lib/mail/dispatch";

type Tx = Prisma.TransactionClient;

export type EngineResult<T> = { ok: true; data: T } | { ok: false; error: string };

export type StartInput = {
  tenantId: string;
  definitionCode: string;
  initiatorId: string;
  formCode?: string;
  formData?: Record<string, unknown>;
};

export type CompleteInput = {
  tenantId: string;
  taskId: string;
  actorId: string;
  action: "approve" | "reject";
  comment?: string;
};

function parseSchema(raw: unknown): WorkflowSchema {
  const parsed = workflowSchemaSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`流程定义不合法：${parsed.error.issues[0]?.message ?? "未知错误"}`);
  }
  return parsed.data;
}

async function resolveAssignee(tx: Tx, tenantId: string, node: WorkflowNode): Promise<string> {
  const assignee = node.assignee;
  if (!assignee) throw new Error(`节点「${node.name}」没有配置处理人`);

  if (assignee.type === "user") return assignee.value;

  const userRole = await tx.userRole.findFirst({
    where: {
      role: { tenantId, code: assignee.value },
      user: { tenantId, status: "ACTIVE" },
    },
    include: { user: true },
    orderBy: { createdAt: "asc" },
  });

  if (!userRole) {
    throw new Error(`节点「${node.name}」找不到角色 ${assignee.value} 下的处理人`);
  }
  return userRole.user.id;
}

/** 从当前节点往后推进一步：结束则归档，审批则建待办 */
async function advance(
  tx: Tx,
  params: {
    instanceId: string;
    tenantId: string;
    fromNodeId: string;
    schema: WorkflowSchema;
    formData: Record<string, unknown> | null;
    actorId: string | null;
    definitionName: string;
    /** 事务提交后再发邮件，这里只收集通知 id */
    onNotification?: (id: string) => void;
  },
) {
  const { instanceId, tenantId, fromNodeId, schema, formData, actorId, definitionName } = params;
  const next = pickNextNode(schema, fromNodeId, formData);

  if (!next) {
    throw new Error("流程配置缺少可走的连线，实例已停留在当前节点");
  }

  if (next.type === "end") {
    await tx.workflowInstance.update({
      where: { id: instanceId },
      data: { status: "APPROVED", currentNodeId: next.id, endedAt: new Date() },
    });
    await tx.workflowLog.create({
      data: {
        instanceId,
        nodeId: next.id,
        nodeName: next.name,
        action: "FINISH",
        actorId,
        comment: "流程结束",
      },
    });

    const instance = await tx.workflowInstance.findUnique({
      where: { id: instanceId },
      select: { initiatorId: true },
    });
    if (instance) {
      const text = finishedText(definitionName);
      const created = await createNotification(tx, {
        tenantId,
        userId: instance.initiatorId,
        type: "INSTANCE_FINISHED",
        title: text.title,
        body: text.body,
        link: `/console/workflow/${instanceId}`,
        instanceId,
      });
      params.onNotification?.(created.id);
    }
    return;
  }

  const assigneeId = await resolveAssignee(tx, tenantId, next);

  await tx.workflowTask.create({
    data: {
      tenantId,
      instanceId,
      nodeId: next.id,
      nodeName: next.name,
      assigneeId,
    },
  });

  await tx.workflowInstance.update({
    where: { id: instanceId },
    data: { currentNodeId: next.id },
  });

  await tx.workflowLog.create({
    data: {
      instanceId,
      nodeId: next.id,
      nodeName: next.name,
      action: "TASK_CREATED",
      actorId,
      comment: `待办已分派`,
    },
  });

  // 自己分派给自己就不打扰了
  if (assigneeId !== actorId) {
    const text = taskText(definitionName, next.name);
    const created = await createNotification(tx, {
      tenantId,
      userId: assigneeId,
      type: "TASK_ASSIGNED",
      title: text.title,
      body: text.body,
      link: `/console/workflow/${instanceId}`,
      instanceId,
    });
    params.onNotification?.(created.id);
  }
}

export async function startInstance(input: StartInput): Promise<EngineResult<{ instanceId: string }>> {
  const definition = await prisma.workflowDefinition.findUnique({
    where: { tenantId_code: { tenantId: input.tenantId, code: input.definitionCode } },
  });

  if (!definition) return { ok: false, error: "流程不存在" };
  if (definition.status !== "PUBLISHED") return { ok: false, error: "流程尚未发布" };

  let schema: WorkflowSchema;
  try {
    schema = parseSchema(definition.schema);
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  const startNode = findStartNode(schema);
  if (!startNode) return { ok: false, error: "流程缺少开始节点" };

  try {
    const emailIds: string[] = [];
    const instanceId = await prisma.$transaction(async (tx) => {
      const instance = await tx.workflowInstance.create({
        data: {
          tenantId: input.tenantId,
          definitionId: definition.id,
          definitionVersion: definition.version,
          initiatorId: input.initiatorId,
          formCode: input.formCode ?? null,
          formData: (input.formData ?? {}) as Prisma.InputJsonValue,
          currentNodeId: startNode.id,
        },
      });

      await tx.workflowLog.create({
        data: {
          instanceId: instance.id,
          nodeId: startNode.id,
          nodeName: startNode.name,
          action: "START",
          actorId: input.initiatorId,
          comment: "发起流程",
        },
      });

      await advance(tx, {
        instanceId: instance.id,
        tenantId: input.tenantId,
        fromNodeId: startNode.id,
        schema,
        formData: input.formData ?? null,
        actorId: input.initiatorId,
        definitionName: definition.name,
        onNotification: (id) => emailIds.push(id),
      });

      return instance.id;
    });

    // 事务提交之后再发邮件：SMTP 慢操作不能占着数据库连接
    void dispatchNotificationEmails(emailIds);

    return { ok: true, data: { instanceId } };
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }
}

export async function completeTask(input: CompleteInput): Promise<EngineResult<{ instanceId: string }>> {
  const task = await prisma.workflowTask.findFirst({
    where: { id: input.taskId, tenantId: input.tenantId },
    include: { instance: { include: { definition: true } } },
  });

  if (!task) return { ok: false, error: "待办不存在" };
  if (task.assigneeId !== input.actorId) return { ok: false, error: "你不是该待办的处理人" };
  if (task.status !== "PENDING") return { ok: false, error: "该待办已处理" };
  if (task.instance.status !== "RUNNING") return { ok: false, error: "流程已结束" };

  let schema: WorkflowSchema;
  try {
    schema = parseSchema(task.instance.definition.schema);
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  try {
    const emailIds: string[] = [];
    await prisma.$transaction(async (tx) => {
      await tx.workflowTask.update({
        where: { id: task.id },
        data: {
          status: input.action === "approve" ? "APPROVED" : "REJECTED",
          comment: input.comment ?? null,
          completedAt: new Date(),
        },
      });

      await tx.workflowLog.create({
        data: {
          instanceId: task.instanceId,
          nodeId: task.nodeId,
          nodeName: task.nodeName,
          action: input.action === "approve" ? "APPROVE" : "REJECT",
          actorId: input.actorId,
          comment: input.comment ?? null,
        },
      });

      if (input.action === "reject") {
        await tx.workflowInstance.update({
          where: { id: task.instanceId },
          data: { status: "REJECTED", endedAt: new Date() },
        });

        const text = rejectedText(task.instance.definition.name);
        const created = await createNotification(tx, {
          tenantId: input.tenantId,
          userId: task.instance.initiatorId,
          type: "INSTANCE_REJECTED",
          title: text.title,
          body: text.body,
          link: `/console/workflow/${task.instanceId}`,
          instanceId: task.instanceId,
        });
        emailIds.push(created.id);
        return;
      }

      await advance(tx, {
        instanceId: task.instanceId,
        tenantId: input.tenantId,
        fromNodeId: task.nodeId,
        schema,
        formData: (task.instance.formData as Record<string, unknown> | null) ?? null,
        actorId: input.actorId,
        definitionName: task.instance.definition.name,
        onNotification: (id) => emailIds.push(id),
      });
    });

    void dispatchNotificationEmails(emailIds);

    return { ok: true, data: { instanceId: task.instanceId } };
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }
}

export type CancelInput = {
  tenantId: string;
  instanceId: string;
  actorId: string;
  comment?: string;
};

/**
 * 发起人撤回申请：只能撤回自己发起、且仍在进行中的流程。
 * 待办任务一并关闭，避免处理人看到已经作废的单子。
 */
export async function cancelInstance(input: CancelInput): Promise<EngineResult<{ instanceId: string }>> {
  const emailIds: string[] = [];
  try {
    const result = await prisma.$transaction(async (tx): Promise<EngineResult<{ instanceId: string }>> => {
      const instance = await tx.workflowInstance.findFirst({
        where: { id: input.instanceId, tenantId: input.tenantId },
        include: { definition: { select: { name: true } } },
      });

      if (!instance) return { ok: false, error: "流程实例不存在" };
      if (instance.initiatorId !== input.actorId) return { ok: false, error: "只有发起人可以撤回申请" };
      if (instance.status !== "RUNNING") return { ok: false, error: "该申请已结束，无法撤回" };

      const pending = await tx.workflowTask.findMany({
        where: { instanceId: instance.id, status: "PENDING" },
        select: { id: true, assigneeId: true, nodeName: true },
      });

      if (pending.length > 0) {
        await tx.workflowTask.updateMany({
          where: { instanceId: instance.id, status: "PENDING" },
          data: { status: "CANCELED", completedAt: new Date(), comment: "发起人撤回" },
        });
      }

      await tx.workflowInstance.update({
        where: { id: instance.id },
        data: { status: "CANCELED", endedAt: new Date(), currentNodeId: null },
      });

      await tx.workflowLog.create({
        data: {
          instanceId: instance.id,
          nodeId: instance.currentNodeId ?? "start",
          nodeName: pending[0]?.nodeName ?? "发起",
          action: "CANCEL",
          actorId: input.actorId,
          comment: input.comment ?? "发起人撤回申请",
        },
      });

      // 通知正在处理的人，避免他们点开一个已经作废的单子
      for (const task of pending) {
        const created = await createNotification(tx, {
          tenantId: input.tenantId,
          userId: task.assigneeId,
          type: "INSTANCE_FINISHED",
          title: `申请已撤回：${instance.definition.name}`,
          body: "发起人撤回了该申请，无需继续处理。",
          link: `/console/workflow/${instance.id}`,
          instanceId: instance.id,
        });
        emailIds.push(created.id);
      }

      return { ok: true, data: { instanceId: instance.id } };
    });

    if (result.ok) void dispatchNotificationEmails(emailIds);
    return result;
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }
}
