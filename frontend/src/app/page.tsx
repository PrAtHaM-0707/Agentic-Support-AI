"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, LogOut } from "lucide-react";

const PIPELINE = [
  {
    step: "01",
    name: "Analyzer",
    detail: "Classifies sentiment, urgency, and ticket category.",
  },
  {
    step: "02",
    name: "Planner & Supervisor",
    detail: "Builds a resolution plan and routes the workflow.",
  },
  {
    step: "03",
    name: "RAG Retriever",
    detail: "Queries Qdrant vector storage for grounded context.",
  },
  {
    step: "04",
    name: "Decision & Responder",
    detail: "Executes payment/refund tools and drafts the response.",
  },
  {
    step: "05",
    name: "Evaluator",
    detail: "Validates quality and guardrails before delivery.",
  },
];

export default function HomePage() {
  const [userLabel, setUserLabel] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const googleUser = localStorage.getItem("google_user");
    if (googleUser) {
      try {
        const parsed = JSON.parse(googleUser);
        setUserLabel(parsed.email || parsed.name || "Google User");
      } catch {
        setUserLabel("Authenticated User");
      }
    } else if (token) {
      setUserLabel("Authenticated User");
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("google_user");
    setUserLabel(null);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-stone-900">
      {/* Top Bar */}
      <header className="border-b border-stone-200">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="h-3 w-3 rounded-sm bg-[#E04F33]" />
            <span className="text-sm font-bold tracking-tight uppercase">
              Agentic Support
            </span>
          </div>

          <nav className="flex items-center gap-3">
            {userLabel ? (
              <>
                <span className="hidden sm:inline text-xs font-mono text-stone-500">
                  {userLabel}
                </span>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3 py-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="rounded-lg bg-stone-900 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-stone-800 transition-colors"
                >
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Main Editorial Content */}
      <main className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
        <div className="max-w-2xl animate-fade-in-up">
          <p className="text-xs font-mono uppercase tracking-widest text-[#E04F33] mb-4">
            LangGraph · Qdrant RAG · Groq
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-stone-900 leading-[1.12]">
            Automated customer support with verifiable multi-agent reasoning.
          </h1>
          <p className="mt-5 text-base text-stone-600 leading-relaxed">
            Instead of a single prompt, every support ticket passes through
            specialized agents that analyze intent, retrieve documentation,
            execute tools, and evaluate the final response.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {userLabel ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 transition-colors"
              >
                <span>Open Support Dashboard</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 transition-colors"
                >
                  <span>Sign in to use the Agent</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-100 transition-colors"
                >
                  Create an account
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Pipeline Spec Table */}
        <section className="mt-20 border-t border-stone-200 pt-10">
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-stone-900">
              Agent Pipeline
            </h2>
            <span className="text-xs font-mono text-stone-400">5 stages</span>
          </div>

          <div className="divide-y divide-stone-200 border-y border-stone-200">
            {PIPELINE.map((item) => (
              <div
                key={item.step}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 py-4 items-baseline"
              >
                <span className="sm:col-span-1 font-mono text-xs text-stone-400">
                  {item.step}
                </span>
                <span className="sm:col-span-4 text-sm font-semibold text-stone-900">
                  {item.name}
                </span>
                <span className="sm:col-span-7 text-sm text-stone-600">
                  {item.detail}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
