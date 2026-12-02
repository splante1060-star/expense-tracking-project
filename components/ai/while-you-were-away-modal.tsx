"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Sparkles, X } from "lucide-react";

type WhileYouWereAwayModalProps = {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
};

export default function WhileYouWereAwayModal({
  isOpen,
  onClose,
  children,
}: WhileYouWereAwayModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="while-away-title"
      aria-describedby="while-away-description"
      className="m-auto w-[calc(100%-2rem)] max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-(--pocket-blue-soft) bg-white p-o text-(--pocket-blue-dark) shadow-xl backdrop:bg-black/40"
    >
      <div className="p-5 sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Sparkles size={22} className="text-(--pocket-blue)" />

              <h2 id="while-away-title" className="text-xl font-semibold">
                While You Were Away
              </h2>
            </div>

            <p
              id="while-away-description"
              className="text-sm text-(--pocket-blue-medium)"
            >
              Your financial snapshot from the past 7 days.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close financial summary"
            className="rounded-lg p-2 text-(--pocket-blue-medium) hover:bg-(--pocket-blue-light)"
          >
            <X size={20} />
          </button>
        </div>

        {children}
      </div>
    </dialog>
  );
}
