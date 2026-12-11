
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { clearAuthToken, getAuthToken } from "@/lib/api";

function WorkspaceIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z" />
      <path d="M13 3v7h7M8 14h8M8 17h6" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-1 2v-6.5A7.5 7.5 0 1 1 20 11.5Z" />
      <path d="M8 11h8M8 14h5" />
    </svg>
  );
}

export default function DashboardShell({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    if (!getAuthToken()) {
      router.replace("/login");
      return;
    }

    setCheckingAuth(false);
  }, [router, pathname]);

  function handleLogout() {
    clearAuthToken();
    router.replace("/login");
  }

  const navItemClass = (active: boolean) =>
    `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all duration-200 ${active
      ? "bg-blue-50 text-blue-700"
      : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
    }`;

  return (

    <div className="flex min-h-screen bg-[#090b10] text-slate-200">
      {/* Desktop sidebar */}
      <aside className="hidden w-[270px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0d1017] md:flex">
        {/* Brand */}
        <div className="flex h-[88px] items-center border-b border-white/[0.07] px-6">
          <Link href="/dashboard" className="group flex items-center gap-3">

            <div>
              <p className="text-[32px] font-bold tracking-[-1px] text-white">
               RAG<span className="text-blue-400">.</span>
              </p>
              <p className="mt-[-2px] font-mono text-[9px] uppercase tracking-[0.17em] text-slate-500">
                Retrieval intelligence
              </p>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-7">
          <p className="mb-3 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
            Workspace
          </p>

          <Link
            href="/dashboard"
            aria-current={pathname === "/dashboard" ? "page" : undefined}
            className={`mb-2 flex items-center gap-3 rounded-lg border px-3.5 py-3 text-sm transition ${pathname === "/dashboard"
                ? "border-blue-400/20 bg-blue-500/[0.09] text-blue-300"
                : "border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-white"
              }`}
          >
            <WorkspaceIcon />
            <span className="font-medium">Overview</span>
            {pathname === "/dashboard" && (
              <span className="ml-auto h-1.5 w-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_#60a5fa]" />
            )}
          </Link>

          <div className="mb-3 mt-9 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
            Knowledge base
          </div>

          <div className="flex items-center gap-3 rounded-lg px-3.5 py-3 text-sm text-slate-400">
            <FileIcon />
            <span>Documents</span>
          </div>

          <div className="flex items-center gap-3 rounded-lg px-3.5 py-3 text-sm text-slate-400">
            <ChatIcon />
            <span>Conversations</span>
          </div>

          {/* RAG explainer */}
          <div className="mb-3 mt-9 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
            Under the hood
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#111620] p-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                RAG pipeline
              </span>
              <span className="rounded-md border border-blue-400/20 bg-blue-400/10 px-2 py-1 font-mono text-[9px] text-blue-300">
                PROCESS
              </span>
            </div>

            <div className="space-y-0">
              {[
                { number: "01", label: "Ingestion", detail: "Read documents" },
                { number: "02", label: "Chunking", detail: "Split into passages" },
                { number: "03", label: "Embedding", detail: "Create vectors" },
                { number: "04", label: "Retrieval", detail: "Find relevant context" },
                { number: "05", label: "Generation", detail: "Generate grounded answers" },
              ].map((step, index) => (
                <div key={step.number} className="relative flex gap-3 pb-4 last:pb-0">
                  {index !== 4 && (
                    <div className="absolute left-[11px] top-6 h-[calc(100%-12px)] w-px bg-gradient-to-b from-blue-400/40 to-slate-700/30" />
                  )}
                  <div className="relative z-10 flex h-[23px] w-[23px] shrink-0 items-center justify-center rounded-md border border-blue-400/20 bg-[#172337] font-mono text-[9px] text-blue-300">
                    {step.number}
                  </div>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-xs font-medium text-slate-200">{step.label}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{step.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-4 px-3 text-[10px] leading-5 text-slate-600">
            Retrieval-Augmented Generation combines semantic search with language generation.
          </p>
        </nav>

        {/* Account */}
        <div className="border-t border-white/[0.07] p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500/20 to-violet-500/20 font-mono text-sm font-bold text-blue-300">
              V
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-200">
                My workspace
              </p>
              <p className="font-mono text-[10px] text-slate-500">
                PERSONAL ENVIRONMENT
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-3 text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M10 17l5-5-5-5M15 12H3" />
              <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
            </svg>
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="flex h-[68px] items-center justify-between border-b border-white/[0.07] bg-[#0d1017] px-5 md:hidden">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 font-mono font-bold text-blue-400">
              V
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              ViralLens<span className="text-blue-400">.</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg px-3 py-2 text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
          >
            Sign out
          </button>
        </header>

        <main className="min-w-0 flex-1">{children}</main>
      </div>

      {/* Authentication overlay */}
      {checkingAuth && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090b10]/95 backdrop-blur-md">
          <div className="flex flex-col items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-500/10 font-mono text-xl font-bold text-blue-400">
              V
            </div>
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-700 border-t-blue-400" />
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
              Initializing workspace...
            </p>
          </div>
        </div>
      )}
    </div>

  );
}
