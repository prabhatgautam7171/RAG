
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  fetchConversations,
  fetchConversationMessages,
  sendChatMessage,
  type ChatMessage,
  type Conversation,
} from "@/lib/chat-api";
import MessageContent from "../chat/MessageContent";

export default function ChatWorkspace() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    try {
      const data = await fetchConversations();
      setConversations(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load conversations."
      );
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, sending]);

  async function selectConversation(id: string) {
    if (sending) return;

    setSelectedConversation(id);
    setMessages([]);
    setError("");
    setLoadingMessages(true);

    try {
      const data = await fetchConversationMessages(id);
      setMessages(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load conversation."
      );
    } finally {
      setLoadingMessages(false);
    }
  }

  function startNewConversation() {
    if (sending) return;

    setSelectedConversation(null);
    setMessages([]);
    setQuestion("");
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || sending) return;

    setError("");
    setQuestion("");
    setSending(true);

    const temporaryUserId = crypto.randomUUID();
    const temporaryAssistantId = crypto.randomUUID();

    let streamStarted = false;

    setStreamingMessageId(temporaryAssistantId);

    const temporaryUserMessage: ChatMessage = {
      id: temporaryUserId,
      conversationId: selectedConversation ?? "",
      role: "USER",
      content: trimmedQuestion,
      createdAt: new Date().toISOString(),
    };

    const temporaryAssistantMessage: ChatMessage = {
      id: temporaryAssistantId,
      conversationId: selectedConversation ?? "",
      role: "ASSISTANT",
      content: "",
      citations: [],
      createdAt: new Date().toISOString(),
    };

    setMessages((current) => [
      ...current,
      temporaryUserMessage,
      temporaryAssistantMessage,
    ]);

    try {
      await sendChatMessage(
        trimmedQuestion,
        selectedConversation ?? undefined,
        {
          onStart: (event) => {
            streamStarted = true;

            setSelectedConversation(event.conversationId);

            // Replace the temporary user message ID with its database ID.
            setMessages((current) =>
              current.map((message) =>
                message.id === temporaryUserId
                  ? {
                    ...message,
                    id: event.userMessageId,
                    conversationId: event.conversationId,
                  }
                  : message
              )
            );
          },

          onToken: (token) => {
            // Append each incoming Gemini text chunk.
            setMessages((current) =>
              current.map((message) =>
                message.id === temporaryAssistantId
                  ? {
                    ...message,
                    content: message.content + token,
                  }
                  : message
              )
            );
          },

          onDone: (message) => {
            // Replace the temporary assistant message with the saved one.
            setMessages((current) =>
              current.map((existing) =>
                existing.id === temporaryAssistantId
                  ? message
                  : existing
              )
            );

            setStreamingMessageId(null);
          },
        }
      );

      await loadConversations();
    } catch (err) {
      // The user message is already saved if the stream started.
      // Preserve it, but remove the incomplete assistant response.
      setMessages((current) =>
        current.filter((message) => {
          if (message.id === temporaryAssistantId) {
            return false;
          }

          if (!streamStarted && message.id === temporaryUserId) {
            return false;
          }

          return true;
        })
      );

      if (!streamStarted) {
        setQuestion(trimmedQuestion);
      } else {
        await loadConversations();
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate your answer."
      );
    } finally {
      setSending(false);
      setStreamingMessageId(null);
    }
  }

  return (
    <div className="flex h-[750px] min-h-[600px] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#090d14] font-mono text-slate-200 shadow-2xl shadow-black/20">

      {/* CONVERSATION SIDEBAR */}
      <aside className="hidden w-[260px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0d1017] md:flex">

        <div className="border-b border-white/[0.07] p-5">
          <button
            type="button"
            onClick={startNewConversation}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-blue-400/20 bg-blue-500/[0.08] px-4 py-3 text-xs font-semibold text-blue-300 transition hover:border-blue-400/40 hover:bg-blue-500/[0.14]"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 5v14M5 12h14" />
            </svg>
            NEW QUERY SESSION
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <div className="flex items-center justify-between px-3 py-3">
            <p className="text-[9px] uppercase tracking-[0.17em] text-slate-500">
              Query history
            </p>
            <span className="text-[9px] text-slate-600">
              {conversations.length.toString().padStart(2, "0")}
            </span>
          </div>

          {loadingHistory ? (
            <p className="p-3 text-xs text-slate-500">
              Loading sessions...
            </p>
          ) : conversations.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.025] text-slate-500">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-1 2v-6.5A7.5 7.5 0 1 1 20 11.5Z" />
                </svg>
              </div>
              <p className="mt-3 text-[10px] text-slate-500">
                NO QUERY SESSIONS
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => selectConversation(conversation.id)}
                  className={`group w-full rounded-lg border px-3 py-3 text-left transition ${selectedConversation === conversation.id
                      ? "border-blue-400/20 bg-blue-400/[0.07] text-white"
                      : "border-transparent text-slate-400 hover:bg-white/[0.035] hover:text-slate-200"
                    }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${selectedConversation === conversation.id
                          ? "bg-blue-400"
                          : "bg-slate-600"
                        }`}
                    />
                    <span className="block truncate text-xs font-medium">
                      {conversation.title}
                    </span>
                  </div>

                  <span className="mt-2 block pl-3.5 text-[9px] text-slate-600">
                    {new Date(conversation.updatedAt).toLocaleDateString()}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-white/[0.07] p-4">
          <div className="rounded-lg border border-white/[0.06] bg-white/[0.025] p-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-400/10 text-blue-300">
                <span className="text-[10px]">AI</span>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-slate-300">
                  RAG engine
                </p>
                <p className="mt-0.5 text-[9px] text-slate-500">
                  Document-grounded responses
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN QUERY CONSOLE */}
      <section className="flex min-w-0 flex-1 flex-col bg-[#090d14]">

        {/* HEADER */}
        <header className="flex items-center justify-between border-b border-white/[0.07] bg-[#0d1017] px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-xs font-semibold text-white sm:text-sm">
                RAG Query Console
              </h2>
              <span className="hidden rounded border border-blue-400/20 bg-blue-400/[0.06] px-1.5 py-0.5 text-[8px] text-blue-300 sm:inline">
                BETA
              </span>
            </div>
            <p className="mt-1 truncate text-[9px] text-slate-500 sm:text-[10px]">
              Semantic retrieval / Context-aware generation
            </p>
          </div>

          <button
            type="button"
            onClick={startNewConversation}
            className="rounded-lg border border-white/[0.08] px-3 py-2 text-[10px] text-slate-400 transition hover:border-blue-400/30 hover:text-white md:hidden"
          >
            + NEW
          </button>

          <div className="hidden items-center gap-2 rounded-md border border-emerald-400/15 bg-emerald-400/[0.04] px-3 py-2 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span className="text-[9px] uppercase tracking-wider text-emerald-400">
              Query interface ready
            </span>
          </div>
        </header>

        {/* QUERY AREA */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-7">

          {loadingMessages ? (
            <div className="flex h-full items-center justify-center gap-3 text-xs text-slate-500">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-700 border-t-blue-400" />
              Loading query history...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex min-h-full flex-col items-center justify-center py-10 text-center">


            

              <h3 className="mt-4 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Ask your knowledge base.
              </h3>

              <p className="mt-3 max-w-md font-sans text-sm leading-7 text-slate-500">
                Ask a question about your uploaded documents.
                ViralLens retrieves relevant passages and uses them
                as context to generate a grounded response.
              </p>

              <div className="mt-9 grid w-full max-w-lg grid-cols-3 gap-2">
                {[
                  { n: "01", title: "Retrieve", sub: "Find passages" },
                  { n: "02", title: "Augment", sub: "Add context" },
                  { n: "03", title: "Generate", sub: "Form answer" },
                ].map((step) => (
                  <div
                    key={step.n}
                    className="rounded-lg border border-white/[0.07] bg-[#0d1017] p-3 text-left"
                  >
                    <p className="text-[9px] text-blue-400">{step.n}</p>
                    <p className="mt-2 text-[11px] font-semibold text-slate-200">
                      {step.title}
                    </p>
                    <p className="mt-1 text-[9px] text-slate-500">
                      {step.sub}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-9 w-full max-w-lg text-left">
                <p className="mb-3 text-[9px] uppercase tracking-[0.16em] text-slate-600">
                  Try a query
                </p>

                <div className="flex flex-wrap justify-center gap-2">
                  {[
                    "Summarize my document",
                    "What are the key findings?",
                    "Explain the main conclusions",
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setQuestion(suggestion)}
                      className="rounded-lg border border-white/[0.08] bg-white/[0.025] px-3 py-2.5 text-[10px] text-slate-400 transition hover:border-blue-400/30 hover:bg-blue-400/[0.06] hover:text-blue-300"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-9">
              {messages.map((message) => {
                const isStreaming =
                  message.id === streamingMessageId;

                return (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${message.role === "USER"
                        ? "justify-end"
                        : "justify-start"
                      }`}
                  >
                    {message.role === "ASSISTANT" && (
                      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-400/20 bg-blue-400/[0.07] text-blue-300">
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                          <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" />
                        </svg>
                      </div>
                    )}

                    <div className="max-w-[90%] sm:max-w-[85%]">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="text-[9px] uppercase tracking-wider text-slate-500">
                          {message.role === "USER"
                            ? "YOU / QUERY"
                            : "VIRALLENS / RESPONSE"}
                        </span>

                        {isStreaming && (
                          <span className="flex items-center gap-1.5 text-[8px] uppercase tracking-wider text-blue-400">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-400" />
                            Streaming
                          </span>
                        )}
                      </div>

                      <div
                        className={`rounded-xl border px-5 py-4 ${message.role === "USER"
                            ? "rounded-br-sm border-blue-400/20 bg-blue-500/[0.12] text-blue-50"
                            : "rounded-bl-sm border-white/[0.08] bg-[#111720] text-slate-200"
                          }`}
                      >
                        <MessageContent content={message.content} />

                        {isStreaming && (
                          <span className="ml-1 inline-block h-4 w-1 animate-pulse rounded-sm bg-blue-400 align-middle" />
                        )}
                      </div>

                      {message.role === "ASSISTANT" &&
                        !isStreaming &&
                        message.citations &&
                        message.citations.length > 0 && (
                          <div className="mt-4">
                            <div className="mb-3 flex items-center gap-2">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                              <p className="text-[9px] uppercase tracking-[0.16em] text-slate-500">
                                Retrieved source references
                              </p>
                            </div>

                            <div className="space-y-2">
                              {message.citations.map((citation) => (
                                <div
                                  key={citation.chunkId}
                                  className="flex items-start gap-3 rounded-lg border border-white/[0.07] bg-[#0d1017] p-3 transition hover:border-blue-400/20"
                                >
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-blue-400/20 bg-blue-400/[0.06] text-[9px] text-blue-300">
                                    [{citation.sourceNumber}]
                                  </span>

                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[10px] font-semibold text-slate-300">
                                      {citation.documentName}
                                    </p>

                                    <p className="mt-1 text-[9px] text-slate-500">
                                      {citation.pageNumber !== null
                                        ? `PAGE ${citation.pageNumber}`
                                        : "PAGE NOT AVAILABLE"}
                                      {" / "}
                                      SOURCE CHUNK
                                    </p>
                                  </div>

                                  <span className="text-[9px] text-emerald-400">
                                    RETRIEVED
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                      <p className="mt-2 text-[9px] text-slate-600">
                        {new Date(message.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>

                    {message.role === "USER" && (
                      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-[9px] text-slate-300">
                        YOU
                      </div>
                    )}
                  </div>
                );
              })}

              {sending &&
                streamingMessageId &&
                messages.some(
                  (message) =>
                    message.id === streamingMessageId &&
                    !message.content
                ) && (
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-400/20 bg-blue-400/[0.07] text-blue-300">
                      ✦
                    </div>

                    <div className="rounded-xl border border-white/[0.08] bg-[#111720] px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-700 border-t-blue-400" />
                        <span className="text-[10px] text-slate-400">
                          Generating response...
                        </span>
                      </div>
                      <p className="mt-2 text-[9px] text-slate-600">
                        Streaming retrieved-context generation
                      </p>
                    </div>
                  </div>
                )}

              <div ref={messagesEndRef} />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mx-auto mt-4 max-w-3xl rounded-lg border border-red-400/20 bg-red-400/[0.06] p-3 text-xs text-red-300"
            >
              <span className="mr-2 font-semibold">ERROR</span>
              {error}
            </div>
          )}
        </div>

        {/* QUERY INPUT */}
        <div className="border-t border-white/[0.07] bg-[#0d1017] px-4 py-4 sm:px-7">
          <form
            onSubmit={handleSubmit}
            className="mx-auto flex max-w-3xl items-end gap-3 rounded-xl border border-white/[0.1] bg-[#151b25] p-2 transition focus-within:border-blue-400/40 focus-within:ring-2 focus-within:ring-blue-400/[0.06]"
          >
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Ask something about your documents..."
              rows={1}
              maxLength={8000}
              disabled={sending}
              className="max-h-36 min-h-11 flex-1 resize-y bg-transparent px-3 py-3 text-xs text-slate-100 outline-none placeholder:text-slate-600 disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={sending || !question.trim()}
              className="flex h-11 items-center gap-2 rounded-lg bg-blue-500 px-4 text-[10px] font-semibold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>{sending ? "GENERATING" : "EXECUTE QUERY"}</span>
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m22 2-7 20-4-9-9-4Z" />
                <path d="M22 2 11 13" />
              </svg>
            </button>
          </form>

          <div className="mx-auto mt-3 flex max-w-3xl flex-col justify-between gap-1 sm:flex-row sm:items-center">
            <p className="text-[9px] text-slate-600">
              ENTER TO EXECUTE / SHIFT + ENTER FOR NEW LINE
            </p>
            <p className="text-[9px] text-slate-600">
              AI OUTPUT MAY REQUIRE VERIFICATION
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
