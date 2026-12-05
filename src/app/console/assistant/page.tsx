import type { Metadata } from "next";
import { Suspense } from "react";
import { requireSession } from "@/lib/auth/session";
import { AssistantPanel } from "@/components/ai/assistant-panel";

export const metadata: Metadata = {
  title: "智能助手",
};

async function AssistantContent() {
  await requireSession();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">智能助手</h1>
        <p className="mt-1 text-sm text-muted">
          回答来自本校制度文件，每条结论都附依据段落。没有配置模型时自动降级为抽取式回答，不会编造。
        </p>
      </div>
      <AssistantPanel />
    </div>
  );
}

export default function AssistantPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-line/40" />}>
      <AssistantContent />
    </Suspense>
  );
}
