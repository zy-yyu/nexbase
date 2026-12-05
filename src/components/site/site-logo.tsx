import Link from "next/link";

export function SiteLogo({ tone = "light" }: { tone?: "light" | "dark" }) {
  const text = tone === "dark" ? "text-white" : "text-foreground";
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="云枢 NexBase 首页">
      <svg viewBox="0 0 24 24" className="size-7 text-brand" fill="none" aria-hidden="true">
        <path d="M12 2.8 21 7.9v8.2L12 21.2 3 16.1V7.9z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="2.4" fill="currentColor" />
        <path d="M12 2.8v6.8M12 14.4v6.8M3 7.9l6.6 3.4M21 7.9l-6.6 3.4" stroke="currentColor" strokeWidth="1.1" opacity="0.45" />
      </svg>
      <span className={`text-[15px] font-semibold tracking-tight ${text}`}>
        云枢<span className="ml-1.5 text-muted">NexBase</span>
      </span>
    </Link>
  );
}
