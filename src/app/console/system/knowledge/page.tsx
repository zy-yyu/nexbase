import type { Metadata } from "next";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";
import { PageHeader } from "@/components/console/ui";
import { formatDateTime } from "@/lib/format/date";
import { createKnowledgeDocumentAction, deleteKnowledgeDocumentAction } from "./actions";

export const metadata: Metadata = {
  title: "知识库",
};

const inputClass =
  "w-full rounded-lg border border-line bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-brand/60";

async function KnowledgeBase({ ok, error }: { ok?: string; error?: string }) {
  const session = await requirePermission("system");

  const documents = await prisma.knowledgeDocument.findMany({
    where: { tenantId: session.tenant.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      category: true,
      updatedAt: true,
      _count: { select: { chunks: true } },
    },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="知识库"
        description="把制度文件贴进来，智能助手就会按段落引用作答；没有命中的问题它会直说不知道。"
      />

      {ok ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{ok}</p>
      ) : null}
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      ) : null}

      <section className="rounded-xl border border-line bg-background">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-sm font-semibold">录入文档</h2>
          <p className="mt-1 text-xs text-muted">正文会按句子切成若干段，检索以段为单位，所以段落别太长。</p>
        </div>
        <form action={createKnowledgeDocumentAction} className="space-y-3 px-5 py-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-muted">
              标题
              <input name="title" required placeholder="学生请假管理办法" className={`${inputClass} mt-1`} />
            </label>
            <label className="text-xs text-muted">
              分类（可选）
              <input name="category" placeholder="学籍管理" className={`${inputClass} mt-1`} />
            </label>
          </div>
          <label className="block text-xs text-muted">
            正文
            <textarea
              name="content"
              required
              rows={8}
              placeholder="粘贴制度原文，至少 20 个字。"
              className={`${inputClass} mt-1 leading-6`}
            />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
          >
            入库
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-line bg-background">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-sm font-semibold">已入库文档</h2>
          <span className="text-xs text-muted">
            {documents.length} 篇 · {documents.reduce((sum, doc) => sum + doc._count.chunks, 0)} 段
          </span>
        </div>

        {documents.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">
            还没有文档。贴一篇制度进来，助手就能引用它回答问题。
          </p>
        ) : (
          <div className="divide-y divide-line">
            {documents.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between gap-4 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{doc.title}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {doc.category ?? "未分类"} · {doc._count.chunks} 段 · 更新于 {formatDateTime(doc.updatedAt)}
                  </p>
                </div>
                <form action={deleteKnowledgeDocumentAction}>
                  <input type="hidden" name="id" value={doc.id} />
                  <button type="submit" className="text-xs text-muted transition-colors hover:text-red-600">
                    删除
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default async function KnowledgePage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const params = await searchParams;
  return (
    <Suspense fallback={<div className="text-sm text-muted">加载中…</div>}>
      <KnowledgeBase ok={params.ok} error={params.error} />
    </Suspense>
  );
}
