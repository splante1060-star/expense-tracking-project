"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@clerk/nextjs";
import { Sparkles } from "lucide-react";

import type { WhileYouWereAwaySummary } from "@/lib/ai/summary-tools";
import WhileYouWereAwayModal from "../while-you-were-away-modal";
import SummaryContent from "./summary-content";
import type { SummaryTab } from "./summary-content";

type LoadingStatus = "idle" | "loading" | "success" | "error";

const SUMMARY_STORAGE_KEY = "pocket:while-away:shown-session";

export default function SummaryLauncher() {
  const { isLoaded, isSignedIn, session } = useSession();

  const router = useRouter();
  const [selectedTab, setSelectedTab] = useState<SummaryTab>("overview");

  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<LoadingStatus>("idle");
  const [summary, setSummary] = useState<WhileYouWereAwaySummary | null>(null);

  const activeRequest = useRef<AbortController | null>(null);
  const attemptedSession = useRef<string | null>(null);

  function handleAskPocketAI() {
    activeRequest.current?.abort();
    setIsOpen(false);

    router.push(`/ai?fromSummary=${selectedTab}`);
  }

  const fetchSummary = useCallback(async (automatic: boolean) => {
    activeRequest.current?.abort();

    const controller = new AbortController();
    activeRequest.current = controller;

    if (!automatic) {
      setIsOpen(true);
    }

    setStatus("loading");

    try {
      const response = await fetch("/api/ai/summary", {
        cache: "no-store",
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error("Unable to retrieve financial summary");
      }

      const data: WhileYouWereAwaySummary = await response.json();

      if (controller.signal.aborted) return;

      setSummary(data);
      setStatus("success");
      setIsOpen(true);
    } catch (error) {
      if (controller.signal.aborted) return;

      console.error("Pocket summary request failed:", error);
      setStatus("error");

      // automatic failures should not interrupt the dashboard
      if (!automatic) {
        setIsOpen(true);
      }
    }
  }, []);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !session?.id) return;

    const sessionId = session.id;

    if (attemptedSession.current === sessionId) return;
    attemptedSession.current = sessionId;

    try {
      const previousSession = localStorage.getItem(SUMMARY_STORAGE_KEY);

      if (previousSession === sessionId) return;

      // mark before loading to prevent repeated automatic attempts
      localStorage.setItem(SUMMARY_STORAGE_KEY, sessionId);
    } catch {
      // continue safely if browser storage is unavailable.
    }

    queueMicrotask(() => void fetchSummary(true));
  }, [isLoaded, isSignedIn, session?.id, fetchSummary]);

  function closeSummary() {
    activeRequest.current?.abort();
    setIsOpen(false);
  }

  function openSummary() {
    void fetchSummary(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={openSummary}
        disabled={status === "loading"}
        className="group inline-flex h-10 items-center justify-center gap-2 rounded-full bg-(--white) px-4 text-sm font-semibold border border-(--pocket-blue-dark) text-(--pocket-blue-dark) shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-(--pocket-blue-light)"
      >
        <Sparkles size={18} />
        View Summary
      </button>

      <WhileYouWereAwayModal isOpen={isOpen} onClose={closeSummary}>
        {status === "loading" && (
          <div role="status" className="space-y-3 py-5">
            <div className="h-5 w-2/3 animate-pulse rounded bg-(--pocket-blue-light)" />
            <div className="h-20 animate-pulse rounded-xl bg-(--pocket-blue-light)" />
            <div className="h-20 animate-pulse rounded-xl bg-(--pocket-blue-light)" />

            <p className="text-sm text-(--pocket-blue-medium)">
              Preparing your financial snapshot...
            </p>
          </div>
        )}

        {status === "success" && summary && (
          <SummaryContent summary={summary} onTabChange={setSelectedTab} />
        )}

        {status === "error" && (
          <div className="space-y-3 py-5">
            <p className="text-sm text-(--pocket-blue-dark)">
              Sorry, we couldn&apos;t load your financial snapshot. Your
              dashboard is still available.
            </p>

            <button
              type="button"
              onClick={openSummary}
              className="rounded-lg bg-(--pocket-blue) px-4 py-2 text-sm font-medium text-white"
            >
              Try again
            </button>
          </div>
        )}

        {status === "success" && summary && (
          <div className="mt-5 flex justify-end border-t border-(--pocket-blue-soft) pt-4">
            <button
              type="button"
              onClick={handleAskPocketAI}
              className="inline-flex items-center gap-2 rounded-full bg-(--pocket-blue) px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-(--pocket-blue-dark)"
            >
              <Sparkles size={18} />
              Ask Pocket AI
            </button>
          </div>
        )}
      </WhileYouWereAwayModal>
    </>
  );
}
