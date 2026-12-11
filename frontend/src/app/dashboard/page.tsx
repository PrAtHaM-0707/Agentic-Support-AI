"use client";

import { useEffect, useRef, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Send,
  Loader2,
  LogOut,
  MessageSquare,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { createTicket, listTickets, ApiError, TicketItem } from "@/lib/api";

interface TraceDetail {
  label: string;
  value: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  kind?: "trace" | "response";
  content: string;
  meta?: string;
  trace?: {
    node: string;
    summary: string;
    details: TraceDetail[];
  };
}

interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const CHATS_PAGE_SIZE = 12;
const MESSAGES_PAGE_SIZE = 10;

export default function DashboardPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [userLabel, setUserLabel] = useState("User");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [allChats, setAllChats] = useState<ChatThread[]>([]);
  const [hasMoreChats, setHasMoreChats] = useState(false);
  const [loadingMoreChats, setLoadingMoreChats] = useState(false);

  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [visibleMsgCount, setVisibleMsgCount] = useState(MESSAGES_PAGE_SIZE);
  const [loadingMoreMsgs, setLoadingMoreMsgs] = useState(false);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showWorkflow, setShowWorkflow] = useState(true);
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});

  const chatListRef = useRef<HTMLDivElement>(null);
  const messagesBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const googleUser = localStorage.getItem("google_user");
    if (!token && !googleUser) {
      toast.error("Please sign in to access the support dashboard.");
      router.replace("/login");
      return;
    }

    if (googleUser) {
      try {
        const parsed = JSON.parse(googleUser);
        setUserLabel(parsed.email || parsed.name || "Google User");
      } catch {
        setUserLabel("Authenticated User");
      }
    } else {
      setUserLabel("Authenticated User");
    }

    const loadInitialTickets = async () => {
      try {
        const res = await listTickets(0, CHATS_PAGE_SIZE, token);
        const mapped: ChatThread[] = res.items.map((t: TicketItem) => ({
          id: `ticket-${t.id}`,
          title: t.content.slice(0, 36),
          updatedAt: t.created_at
            ? new Date(t.created_at).toLocaleDateString()
            : "Saved",
          messages: [
            { id: `u-${t.id}`, role: "user", content: t.content },
            ...(t.response
              ? [
                  {
                    id: `a-${t.id}`,
                    role: "assistant" as const,
                    content: t.response,
                    meta: [t.category, t.priority, t.action]
                      .filter(Boolean)
                      .join(" · "),
                  },
                ]
              : []),
          ],
        }));

        const newChat: ChatThread = {
          id: `chat-${Date.now()}`,
          title: "New Support Ticket",
          updatedAt: "Just now",
          messages: [],
        };

        if (mapped.length > 0) {
          setAllChats((prev) => {
            const unsaved = prev.filter((c) => c.messages.length === 0);
            const existingIds = new Set(mapped.map((m) => m.id));
            const uniqueUnsaved = unsaved.filter((u) => !existingIds.has(u.id));
            return uniqueUnsaved.length > 0
              ? [...uniqueUnsaved, ...mapped]
              : [newChat, ...mapped];
          });
          setActiveChatId(newChat.id);
          setHasMoreChats(res.has_more);
        } else {
          setAllChats((prev) => {
            if (prev.length > 0) return prev;
            setActiveChatId(newChat.id);
            return [newChat];
          });
        }
      } catch (err) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Failed to load ticket history."
        );
      } finally {
        setAuthChecked(true);
      }
    };

    loadInitialTickets();
  }, [router]);

  const activeChat = allChats.find((c) => c.id === activeChatId) ?? null;
  const visibleChats = allChats;
  const totalMsgs = activeChat?.messages.length ?? 0;
  const visibleMessages = activeChat
    ? activeChat.messages.slice(Math.max(0, totalMsgs - visibleMsgCount))
    : [];

  const handleChatListScroll = async () => {
    const el = chatListRef.current;
    if (!el || loadingMoreChats || !hasMoreChats) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) {
      setLoadingMoreChats(true);
      try {
        const token = localStorage.getItem("access_token");
        const res = await listTickets(allChats.length, CHATS_PAGE_SIZE, token);
        const mapped: ChatThread[] = res.items.map((t: TicketItem) => ({
          id: `ticket-${t.id}`,
          title: t.content.slice(0, 36),
          updatedAt: t.created_at
            ? new Date(t.created_at).toLocaleDateString()
            : "Saved",
          messages: [
            { id: `u-${t.id}`, role: "user", content: t.content },
            ...(t.response
              ? [
                  {
                    id: `a-${t.id}`,
                    role: "assistant" as const,
                    content: t.response,
                    meta: [t.category, t.priority, t.action]
                      .filter(Boolean)
                      .join(" · "),
                  },
                ]
              : []),
          ],
        }));
        setAllChats((prev) => [...prev, ...mapped]);
        setHasMoreChats(res.has_more);
      } catch {
        toast.error("Failed to load more tickets.");
      } finally {
        setLoadingMoreChats(false);
      }
    }
  };

  const handleMessagesScroll = () => {
    const el = messagesBoxRef.current;
    if (!el || loadingMoreMsgs || !activeChat) return;
    if (el.scrollTop <= 20 && visibleMsgCount < activeChat.messages.length) {
      setLoadingMoreMsgs(true);
      const prevHeight = el.scrollHeight;
      setTimeout(() => {
        setVisibleMsgCount((c) =>
          Math.min(c + MESSAGES_PAGE_SIZE, activeChat.messages.length)
        );
        setLoadingMoreMsgs(false);
        requestAnimationFrame(() => {
          if (messagesBoxRef.current) {
            messagesBoxRef.current.scrollTop =
              messagesBoxRef.current.scrollHeight - prevHeight;
          }
        });
      }, 350);
    }
  };

  const handleSelectChat = (id: string) => {
    setActiveChatId(id);
    setVisibleMsgCount(MESSAGES_PAGE_SIZE);
    requestAnimationFrame(() => {
      if (messagesBoxRef.current) {
        messagesBoxRef.current.scrollTop = messagesBoxRef.current.scrollHeight;
      }
    });
  };

  const handleNewChat = () => {
    const existingEmpty = allChats.find((c) => c.messages.length === 0);
    if (existingEmpty) {
      setActiveChatId(existingEmpty.id);
      setVisibleMsgCount(MESSAGES_PAGE_SIZE);
      return;
    }

    const newChat: ChatThread = {
      id: `chat-${Date.now()}`,
      title: "New Support Ticket",
      updatedAt: "Just now",
      messages: [],
    };
    setAllChats((prev) => [newChat, ...prev]);
    setActiveChatId(newChat.id);
    setVisibleMsgCount(MESSAGES_PAGE_SIZE);
    toast.success("Started a new support thread.");
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !activeChat || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    setAllChats((prev) =>
      prev.map((c) =>
        c.id === activeChat.id
          ? {
              ...c,
              title: c.messages.length === 0 ? trimmed.slice(0, 36) : c.title,
              updatedAt: "Just now",
              messages: [...c.messages, userMsg],
            }
          : c
      )
    );
    setInput("");
    setSending(true);

    try {
      const token = localStorage.getItem("access_token");
      const res = await createTicket(trimmed, token);
      const ts = Date.now();

      const traceSteps: ChatMessage[] = [
        {
          id: `t1-${ts}`,
          role: "assistant",
          kind: "trace",
          content: "",
          trace: {
            node: "01 · Analyzer",
            summary: `${res.analysis?.category || res.metadata?.category || "general"} · ${res.analysis?.urgency || res.metadata?.priority || "medium"} urgency`,
            details: [
              { label: "Category", value: String(res.analysis?.category || res.metadata?.category || "general") },
              { label: "Urgency", value: String(res.analysis?.urgency || res.metadata?.priority || "medium") },
              { label: "Sentiment", value: String(res.analysis?.sentiment || res.metadata?.sentiment || "neutral") },
            ],
          },
        },
        {
          id: `t2-${ts}`,
          role: "assistant",
          kind: "trace",
          content: "",
          trace: {
            node: "02 · Planner & Supervisor",
            summary: `${res.plan?.complexity || "standard"} plan · ${res.plan?.steps_count ?? 1} step(s)`,
            details: [
              { label: "Complexity", value: String(res.plan?.complexity || "standard") },
              { label: "Steps", value: String(res.plan?.steps_count ?? 1) },
            ],
          },
        },
        {
          id: `t3-${ts}`,
          role: "assistant",
          kind: "trace",
          content: "",
          trace: {
            node: "03 · Decision & Tools",
            summary: `Action: ${res.action || "respond"}`,
            details: [
              { label: "Action", value: String(res.action || "respond") },
              {
                label: "Tools Used",
                value: res.tools_used?.length ? res.tools_used.join(", ") : "Knowledge Base / Direct",
              },
            ],
          },
        },
        {
          id: `t4-${ts}`,
          role: "assistant",
          kind: "trace",
          content: "",
          trace: {
            node: "04 · Evaluator",
            summary: `Guardrails: ${res.evaluation?.guardrails_passed ? "Passed" : "Checked"}`,
            details: [
              { label: "Quality Score", value: String(res.evaluation?.quality_score ?? "N/A") },
              { label: "Guardrails", value: res.evaluation?.guardrails_passed ? "Passed" : "Checked" },
              { label: "Iterations", value: String(res.evaluation?.iteration_count ?? 0) },
            ],
          },
        },
      ];

      const aiMsg: ChatMessage = {
        id: `a-${ts}`,
        role: "assistant",
        kind: "response",
        content:
          res.response ||
          "Ticket processed. No additional response text returned.",
        meta: [
          res.metadata?.category || res.category,
          res.metadata?.priority || res.priority,
          res.action,
        ]
          .filter(Boolean)
          .join(" · "),
      };

      const appendMessage = (msg: ChatMessage) => {
        setAllChats((prev) =>
          prev.map((c) =>
            c.id === activeChat.id
              ? { ...c, messages: [...c.messages, msg] }
              : c
          )
        );
        requestAnimationFrame(() => {
          if (messagesBoxRef.current) {
            messagesBoxRef.current.scrollTop =
              messagesBoxRef.current.scrollHeight;
          }
        });
      };

      for (const stepMsg of traceSteps) {
        appendMessage(stepMsg);
        await new Promise((r) => setTimeout(r, 240));
      }
      appendMessage(aiMsg);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Failed to reach the support agent."
      );
    } finally {
      setSending(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("google_user");
    toast.success("Signed out.");
    router.push("/login");
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6]">
        <Loader2 className="h-6 w-6 animate-spin text-stone-700" />
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden bg-[#FAF9F6] text-stone-900">
      {/* Left Collapsible Sidebar */}
      <aside
        className={`relative flex flex-col border-r border-stone-200 bg-[#F2EFE9] transition-all duration-300 ${
          sidebarOpen ? "w-72" : "w-0 overflow-hidden border-r-0"
        }`}
      >
        <div className="h-14 shrink-0 flex items-center justify-between px-4 border-b border-stone-200">
          <Link href="/" className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#E04F33]" />
            <span className="text-xs font-bold uppercase tracking-tight">
              Agentic Support
            </span>
          </Link>
          <button
            onClick={handleNewChat}
            title="New ticket"
            className="rounded-lg border border-stone-300 bg-white p-1.5 text-stone-700 hover:bg-stone-100 transition-colors"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div
          ref={chatListRef}
          onScroll={handleChatListScroll}
          className="flex-1 overflow-y-auto custom-scrollbar px-2.5 py-3 pb-14 space-y-1"
        >
          {visibleChats.map((chat) => {
            const isActive = chat.id === activeChatId;
            return (
              <button
                key={chat.id}
                onClick={() => handleSelectChat(chat.id)}
                className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors flex items-start gap-2.5 ${
                  isActive
                    ? "bg-stone-900 text-white"
                    : "text-stone-700 hover:bg-stone-200/70"
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5 mt-0.5 shrink-0 opacity-70" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">{chat.title}</p>
                  <p
                    className={`text-[10px] mt-0.5 ${
                      isActive ? "text-stone-300" : "text-stone-400"
                    }`}
                  >
                    {chat.updatedAt}
                  </p>
                </div>
              </button>
            );
          })}

          {loadingMoreChats && (
            <div className="flex justify-center py-3">
              <Loader2 className="h-4 w-4 animate-spin text-stone-500" />
            </div>
          )}
        </div>

        {/* Bottom blur fade */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#F2EFE9] via-[#F2EFE9]/85 to-transparent backdrop-blur-[2px]" />
      </aside>

      {/* Right Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 shrink-0 flex items-center justify-between border-b border-stone-200 px-4 bg-[#FAF9F6]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Toggle sidebar"
              className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-700 hover:bg-stone-100 transition-colors"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
            <h1 className="truncate text-sm font-semibold text-stone-900">
              {activeChat?.title || "Support Agent"}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowWorkflow((w) => !w)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                showWorkflow
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
              }`}
            >
              Workflow: {showWorkflow ? "On" : "Off"}
            </button>
            <span className="hidden sm:inline text-xs font-mono text-stone-500">
              {userLabel}
            </span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </header>

        {/* Messages */}
        <div
          ref={messagesBoxRef}
          onScroll={handleMessagesScroll}
          className="flex-1 overflow-y-auto custom-scrollbar px-4 sm:px-8 py-6 space-y-4"
        >
          {loadingMoreMsgs && (
            <div className="flex justify-center py-2">
              <Loader2 className="h-4 w-4 animate-spin text-stone-500" />
            </div>
          )}

          {visibleMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <p className="text-sm font-semibold text-stone-900">
                Start a conversation
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Describe your issue below. The multi-agent pipeline will analyze,
                retrieve context, and respond.
              </p>
            </div>
          ) : (
            visibleMessages
              .filter((msg) => showWorkflow || msg.kind !== "trace")
              .map((msg) => {
                if (msg.kind === "trace" && msg.trace) {
                  const isOpen = Boolean(expandedTraces[msg.id]);
                  return (
                    <div key={msg.id} className="flex justify-start animate-fade-in-up">
                      <div className="w-full max-w-xl rounded-xl border border-stone-200 bg-[#F2EFE9]/70 px-3.5 py-2.5 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTraces((prev) => ({
                              ...prev,
                              [msg.id]: !prev[msg.id],
                            }))
                          }
                          className="w-full flex items-center justify-between gap-2 text-left"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono font-semibold text-[#E04F33]">
                              {msg.trace.node}
                            </span>
                            <span className="truncate text-stone-500">
                              {msg.trace.summary}
                            </span>
                          </div>
                          {isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-stone-500" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-stone-500" />
                          )}
                        </button>
                        {isOpen && (
                          <div className="mt-2.5 pt-2.5 border-t border-stone-200/80 grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {msg.trace.details.map((d) => (
                              <div key={d.label}>
                                <div className="text-[10px] font-mono uppercase text-stone-400">
                                  {d.label}
                                </div>
                                <div className="text-xs font-medium text-stone-800 capitalize">
                                  {d.value}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={`flex ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-xl rounded-xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-stone-900 text-white"
                          : "border border-stone-200 bg-white text-stone-800 shadow-xs"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      {msg.meta && (
                        <p className="mt-2 text-[10px] font-mono uppercase tracking-wider text-stone-400">
                          {msg.meta}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2.5 rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs text-stone-600">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E04F33]" />
                <span>AI is thinking — analyzing, retrieving context &amp; verifying...</span>
              </div>
            </div>
          )}
        </div>

        {/* Input Box */}
        <form
          onSubmit={handleSend}
          className="border-t border-stone-200 bg-[#FAF9F6] px-4 sm:px-8 py-4"
        >
          <div className="mx-auto max-w-3xl flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              placeholder="Describe your support issue..."
              className="flex-1 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none disabled:bg-stone-100"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center justify-center rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
