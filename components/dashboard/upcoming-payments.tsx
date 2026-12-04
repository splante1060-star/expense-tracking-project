"use client";

import { useState } from "react";

import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ReceiptText,
  RefreshCw,
  Zap,
} from "lucide-react";

import { categoryIconMap } from "@/lib/category-icons";
import UpcomingPaymentDialog from "@/components/dashboard/upcoming-payment-dialog";

type UpcomingPayment = {
  id: string;
  name: string;
  amount: number;
  dueDate: Date | string;
  category: string;
  isAutoPay: boolean;
  source: "BILL" | "RECURRING";
};

type UpcomingPaymentsProps = {
  payments: UpcomingPayment[];
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function formatCategory(category: string) {
  return category
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getDaysUntil(date: Date | string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dueDate = new Date(date);
  dueDate.setHours(0, 0, 0, 0);

  return Math.ceil(
    (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );
}

export default function UpcomingPayments({ payments }: UpcomingPaymentsProps) {
  const [selectedPayment, setSelectedPayment] =
    useState<UpcomingPayment | null>(null);

  const total = payments.reduce((sum, payment) => sum + payment.amount, 0);

  return (
    <>
      <section className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Header */}
        <div className="flex items-start justify-between px-5 pt-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Upcoming Payments
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Next 4 scheduled payments
            </p>
          </div>

          <Link
            href="/bills"
            className="inline-flex items-center gap-1 text-xs font-semibold text-(--pocket-orange) transition-opacity hover:opacity-70"
          >
            View all
            <ArrowRight size={13} />
          </Link>
        </div>

        {/* Payments */}
        <div className="mt-4 flex-1 px-5">
          {payments.length === 0 ? (
            <div className="flex h-full min-h-48 flex-col items-center justify-center text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-(--pocket-orange-light) text-(--pocket-orange)">
                <CalendarDays size={20} />
              </div>

              <p className="mt-3 text-sm font-medium text-slate-700">
                No upcoming payments
              </p>

              <p className="mt-1 text-xs text-slate-400">
                No future payments are currently scheduled.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {payments.map((payment) => {
                const Icon =
                  categoryIconMap[
                    payment.category as keyof typeof categoryIconMap
                  ] ?? ReceiptText;

                const dueDate = new Date(payment.dueDate);
                const daysUntil = getDaysUntil(payment.dueDate);

                return (
                  <button
                    key={`${payment.source}-${payment.id}`}
                    type="button"
                    onClick={() => setSelectedPayment(payment)}
                    className="grid w-full cursor-pointer grid-cols-[48px_1fr_auto] items-center gap-3 rounded-xl px-2 py-3.5 text-left transition-colors hover:bg-slate-50"
                  >
                    {/* Date */}
                    <div className="text-center">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-(--pocket-orange)">
                        {dueDate.toLocaleDateString("en-US", {
                          month: "short",
                        })}
                      </p>

                      <p className="mt-0.5 text-lg font-bold leading-none text-slate-800">
                        {dueDate.getDate()}
                      </p>
                    </div>

                    {/* Payment */}
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-(--pocket-orange-light) text-(--pocket-orange)">
                        <Icon size={17} strokeWidth={1.8} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {payment.name}
                        </p>

                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                          <span>{formatCategory(payment.category)}</span>

                          {payment.isAutoPay && (
                            <>
                              <span>•</span>

                              <span className="inline-flex items-center gap-1 text-yellow-500">
                                <Zap size={10} />
                                AutoPay
                              </span>
                            </>
                          )}

                          {payment.source === "RECURRING" && (
                            <>
                              <span>•</span>

                              <span className="inline-flex items-center gap-1 text-(--pocket-purple)">
                                <RefreshCw size={10} />
                                Recurring
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="text-right">
                      <p className="text-sm font-semibold text-slate-900">
                        {formatCurrency(payment.amount)}
                      </p>

                      {daysUntil >= 0 && daysUntil <= 7 && (
                        <p className="mt-0.5 text-[10px] font-medium text-(--pocket-orange)">
                          {daysUntil === 0
                            ? "Due today"
                            : daysUntil === 1
                              ? "Due tomorrow"
                              : `In ${daysUntil} days`}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {payments.length > 0 && (
          <div className="mx-5 mb-5 mt-2 flex items-center justify-between rounded-xl bg-(--pocket-orange-light) px-4 py-3">
            <span className="text-xs font-medium text-(--pocket-orange-dark)">
              {payments.length} upcoming{" "}
              {payments.length === 1 ? "payment" : "payments"}
            </span>

            <div className="text-right">
              <span className="mr-1.5 text-xs text-(--pocket-orange)">
                Listed total
              </span>

              <span className="text-sm font-bold text-slate-900">
                {formatCurrency(total)}
              </span>
            </div>
          </div>
        )}
      </section>

      <UpcomingPaymentDialog
        payment={selectedPayment}
        isOpen={selectedPayment !== null}
        onClose={() => setSelectedPayment(null)}
      />
    </>
  );
}
