"use client";

import { useEffect, useRef, useState } from "react";
import type { SubmitEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  ChartPie,
  ChevronDown,
  ReceiptText,
  Trash2,
  Sparkles,
  Wallet,
  MessageCircle,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const starterTopics = [
  {
    label: "Monthly spending",
    icon: Wallet,
    questions: [
      "How much have I spent this month?",
      "How much did I spend on groceries this month?",
      "What was my total spending last month?",
    ],
  },
  {
    label: "Upcoming bills",
    icon: CalendarDays,
    questions: [
      "What bills do I have coming up in the next 45 days?",
      "Do I have any overdue bills?",
      "What bills are due in the next 7 days?",
    ],
  },
  {
    label: "Budget status",
    icon: ChartPie,
    questions: [
      "How are my budgets looking this month?",
      "How much do I have left in my dining budget?",
      "Which budgets are getting close to their limits?",
    ],
  },
  {
    label: "Recent transactions",
    icon: ReceiptText,
    questions: [
      "What are my most recent transactions?",
      "Show my expenses from the last 30 days.",
      "Have I received any income in the last 30 days?",
    ],
  },
];

const summaryQuestions = {
  overview: {
    label: "Your financial overview",
    questions: [
      "What happened in my finances over the past seven days?",
      "Give me a quick explanation of my recent financial activity, bills, and budgets.",
      "What should I pay attention to in my financial summary?",
    ],
  },
  activity: {
    label: "Your recent activity",
    questions: [
      "Show my recent completed transactions from the past seven days.",
      "How much income and spending did I have in the past seven days?",
      "What were my five most recent completed transactions?",
    ],
  },
  bills: {
    label: "Your bills",
    questions: [
      "Which bills are due in the next seven days, and do I have any overdue bills?",
      "How much do my overdue bills total?",
      "What upcoming payments should I know about?",
    ],
  },
  budgets: {
    label: "Your budgets",
    questions: [
      "How are my current monthly budgets looking?",
      "Which of my budgets are getting close to or over their limits?",
      "How much do I have remaining in my configured budgets?",
    ],
  },
} as const;

type SummaryContext = keyof typeof summaryQuestions;

export default function ChatInterface() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isRestoring, setIsRestoring] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<number | null>(null);

  const requestInProgress = useRef(false);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const searchParams = useSearchParams();
  const fromSummary = searchParams.get("fromSummary");

  const summaryContext: SummaryContext | null =
    fromSummary && Object.hasOwn(summaryQuestions, fromSummary)
      ? (fromSummary as SummaryContext)
      : null;

  useEffect(() => {
    const container = messagesContainerRef.current;

    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isLoading, error]);

  useEffect(() => {
    if (messages.length === 0 && messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = 0;
    }
  }, [selectedTopic, messages.length]);

  useEffect(() => {
    const controller = new AbortController();

    async function restoreConversation() {
      try {
        const response = await fetch("/api/ai", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Could not load conversation");
        }

        const data = await response.json();

        if (!Array.isArray(data.messages)) {
          throw new Error("Invalid conversation response");
        }

        if (!controller.signal.aborted) {
          setMessages(data.messages);
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        if (process.env.NODE_ENV === "development") {
          console.warn("Pocket AI history restore failed:", error);
        }

        setError(
          "Your previous conversation couldn't be loaded. Please refresh and try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsRestoring(false);
        }
      }
    }

    void restoreConversation();

    return () => controller.abort();
  }, []);

  function selectQuestion(question: string) {
    setInput(question);
    inputRef.current?.focus();
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (requestInProgress.current || isRestoring) return;

    const text = input.trim();

    if (!text) return;

    requestInProgress.current = true;

    const newMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    };

    const recentMessages = [...messages, newMessage].slice(-10);

    const firstUserIndex = recentMessages.findIndex(
      (message) => message.role === "user",
    );

    const conversation = recentMessages
      .slice(firstUserIndex)
      .map(({ role, content }) => ({ role, content }));

    setMessages((previous) => [...previous, newMessage]);
    setInput("");
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversation }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);

        const errorMessage =
          typeof errorData?.error === "string"
            ? errorData.error
            : "Failed to get a response.";

        if (process.env.NODE_ENV === "development") {
          console.warn("Pocket AI request failed:", {
            status: response.status,
            message: errorMessage,
          });
        }

        throw new Error(errorMessage);
      }

      const data = await response.json();

      if (typeof data?.message !== "string" || !data.message.trim()) {
        throw new Error("Invalid assistant response");
      }

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.message,
      };

      setMessages((previous) => [...previous, assistantMessage]);
    } catch (error) {
      if (process.env.NODE_ENV === "development") {
        console.warn("Pocket AI request error:", error);
      }

      setMessages((previous) =>
        previous.filter((message) => message.id !== newMessage.id),
      );

      setInput(text);

      setError(
        "Sorry, Pocket AI couldn't respond right now. Please try again.",
      );
    } finally {
      requestInProgress.current = false;
      setIsLoading(false);
    }
  }

  async function handleClearConversation() {
    if (isLoading || isRestoring || isClearing || requestInProgress.current) {
      return;
    }

    const confirmed = window.confirm(
      "Clear your Pocket AI conversation? This will permanently delete your saved messages.",
    );

    if (!confirmed) return;

    setIsClearing(true);
    setError(null);

    try {
      const response = await fetch("/api/ai", {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Unable to clear conversation");
      }

      setMessages([]);
      setInput("");
      setSelectedTopic(null);

      if (messagesContainerRef.current) {
        messagesContainerRef.current.scrollTop = 0;
      }
    } catch (error) {
      if (process.env.NODE_ENV === "development") {
        console.warn("Pocket AI conversation clearing failed:", error);
      }

      setError("Your conversation couldn't be cleared. Please try again.");
    } finally {
      setIsClearing(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-col gap-0">
      <div className="flex items-center justify-between gap-3 rounded-t-xl border border-b-0 border-(--pocket-blue-soft) bg-(--pocket-blue-light) px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <MessageCircle size={18} className="shrink-0 text-(--pocket-blue)" />

          <div>
            <p className="text-sm font-semibold text-(--pocket-blue-dark)">
              Your conversation
            </p>
            <p className="text-xs text-(--pocket-blue-medium)">
              Recent messages are saved automatically
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClearConversation}
          disabled={
            messages.length === 0 || isLoading || isRestoring || isClearing
          }
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-(--pocket-blue-medium) transition-colors hover:bg-white/70 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 size={15} />
          <span>{isClearing ? "Clearing..." : "Clear chat"}</span>
        </button>
      </div>

      <div
        ref={messagesContainerRef}
        role="log"
        aria-label="Pocket AI conversation"
        aria-live="polite"
        aria-relevant="additions text"
        className="h-[clamp(16rem,62dvh,27rem)] overflow-y-auto overscroll-contain rounded-b-xl border border-(--pocket-blue-soft) bg-white p-4"
      >
        {isRestoring ? (
          <p className="text-sm text-(--pocket-blue-medium)">
            Loading your conversation...
          </p>
        ) : messages.length === 0 ? (
          summaryContext ? (
            <div className="flex min-h-full flex-col items-center justify-center gap-4 py-6">
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-(--pocket-blue-light)">
                  <Sparkles size={24} className="text-(--pocket-blue)" />
                </div>

                <h2 className="text-lg font-semibold text-(--pocket-blue-dark)">
                  Let&apos;s explore your summary
                </h2>

                <p className="max-w-md text-sm text-(--pocket-blue-medium)">
                  {summaryQuestions[summaryContext].label}
                </p>
              </div>

              <div className="flex w-full max-w-xl flex-col gap-2">
                <p className="text-sm font-medium text-(--pocket-blue-dark)">
                  Suggested questions
                </p>

                {summaryQuestions[summaryContext].questions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => selectQuestion(question)}
                    className="rounded-lg border border-(--pocket-blue-soft) bg-white px-4 py-3 text-left text-sm text-(--pocket-blue-dark) transition-colors hover:bg-(--pocket-blue-light)"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex min-h-full flex-col items-center justify-center gap-4 py-4">
              {selectedTopic === null && (
                <div
                  className={`grid w-full transition-[grid-template-rows,opacity] motion-reduce:transition-none duration-300 ease-in-out ${
                    selectedTopic === null
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                  aria-hidden={selectedTopic !== null}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="flex flex-col items-center gap-2 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-(--pocket-blue-light)">
                        <Sparkles size={24} className="text-(--pocket-blue)" />
                      </div>

                      <h2 className="text-lg font-semibold text-(--pocket-blue-dark)">
                        How can I help you today?
                      </h2>

                      <p className="max-w-md text-sm text-(--pocket-blue-medium)">
                        Your money, your questions. Explore your Pocket
                        finances.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                {starterTopics.map((topic, index) => {
                  const Icon = topic.icon;
                  const isSelected = selectedTopic === index;

                  return (
                    <button
                      key={topic.label}
                      type="button"
                      aria-expanded={isSelected}
                      aria-controls="pocket-ai-suggestions"
                      onClick={() =>
                        setSelectedTopic(isSelected ? null : index)
                      }
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left transaction-colors ${
                        isSelected
                          ? "border-(--pocket-blue) bg-(--pocket-blue-light)"
                          : "border-(--pocket-blue-soft) bg-white hover:bg-(--pocket-blue-light)"
                      }`}
                    >
                      <Icon
                        size={20}
                        className="shrink-0 text-(--pocket-blue)"
                      />
                      <span className="flex-1 text-sm font-medium text-(--pocket-blue-dark)">
                        {topic.label}
                      </span>

                      <ChevronDown
                        size={16}
                        className={`shrink-0 text-(--pocket-blue-medium) transition-transform ${isSelected ? "rotate-180" : ""}`}
                      />
                    </button>
                  );
                })}
              </div>

              {selectedTopic !== null && (
                <div
                  className={`grid w-full max-w-xl transition-[grid-template-rows,opacity] motion-reduce:transition-none duration-300 ease-in-out ${
                    selectedTopic !== null
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    {selectedTopic !== null && (
                      <div
                        id="pocket-ai-suggestions"
                        className="flex flex-col gap-2"
                      >
                        <p className="text-sm font-medium text-(--pocket-blue-dark)">
                          Suggested questions
                        </p>

                        {starterTopics[selectedTopic].questions.map(
                          (question) => (
                            <button
                              key={question}
                              type="button"
                              onClick={() => selectQuestion(question)}
                              className="rounded-lg border border-(--pocket-blue-soft) bg-white px-4 py-3 text-left text-sm text-(--pocket-blue-dark) transition-colors hover:bg-(--pocket-blue-light)"
                            >
                              {question}
                            </button>
                          ),
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        ) : (
          <div className="flex flex-col gap-3">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-xl px-4 py-3 text-sm ${
                    message.role === "user"
                      ? "bg-(--pocket-blue) text-white whitespace-pre-wrap"
                      : "bg-(--pocket-blue-light) text-(--pocket-blue-dark)"
                  }`}
                >
                  {message.role === "assistant" ? (
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => (
                          <p className="mb-3 last:mb-0">{children}</p>
                        ),
                        ul: ({ children }) => (
                          <ul className="mb-3 list-disc space-y-1 pl-5 last:mb-0">
                            {children}
                          </ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="mb-3 list-decimal space-y-1 pl-5 last:mb-0">
                            {children}
                          </ol>
                        ),
                        strong: ({ children }) => (
                          <strong className="font-semibold">{children}</strong>
                        ),
                        h2: ({ children }) => (
                          <h2 className="mb-2 mt-3 font-semibold first:mt-0">
                            {children}
                          </h2>
                        ),
                        h3: ({ children }) => (
                          <h3 className="mb-2 mt-3 font-semibold first:mt-0">
                            {children}
                          </h3>
                        ),
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>
                  ) : (
                    message.content
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <p className="text-sm text-(--pocket-blue-medium)">
                Pocket AI is thinking...
              </p>
            )}
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-3 flex shrink-0 gap-2">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Ask Pocket AI..."
          aria-label="Message Pocket AI"
          className="min-w-0 flex-1 rounded-lg border border-(--pocket-blue-soft) bg-white px-4 py-3 text-sm text-(--pocket-blue-dark)"
        />

        <button
          type="submit"
          disabled={!input.trim() || isLoading || isRestoring}
          className="rounded-lg bg-(--pocket-blue) px-5 py-3 text-white disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}
