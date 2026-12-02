"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

import type { WhileYouWereAwaySummary } from "@/lib/ai/summary-tools";
import WhileYouWereAwayModal from "../while-you-were-away-modal";
import SummaryContent from "./summary-content";

type LoadingStatus = "idle" | "loading" | "success" | "error";

export default function SummaryLauncher() {
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<LoadingStatus>("idle");
  const [summary, setSummary] = useState<WhileYouWereAwaySummary | null>(null);

  async function openSummary() {
    setIsOpen(true);
    setStatus("loading");

    try {
      const response = await fetch("/api/ai/summary", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to retrieve financial summary");
      }

      const data: WhileYouWereAwaySummary = await response.json();

      setSummary(data);
      setStatus("success");
    } catch (error) {
      console.error("Pocket summary request failed:", error);
      setStatus("error");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openSummary}
        disabled={status === "loading"}
        className="inline-flex items-center gap-2 rounded-lg border border-(--pocket-blue-soft) bg-white px-4 py-2 text-sm font-medium text-(--pocket-blue-dark) transition-colors hover:bg-(--pocket-blue-light) disabled:opacity-50"
      >
        <Sparkles size={18} />
        Preview While You Were Away
      </button>

      <WhileYouWereAwayModal isOpen={isOpen} onClose={() => setIsOpen(false)}>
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
          <SummaryContent summary={summary} />
        )}

        {status === "error" && (
          <div className="space-y-3 py-5">
            <p className="text-sm text-(--pocket-blue-dark)">
              Sorry, we couldn't load your financial snapshot. Your dashboard is
              still available.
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
      </WhileYouWereAwayModal>
    </>
  );
}
