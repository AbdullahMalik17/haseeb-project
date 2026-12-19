"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Banknote, CreditCard, Loader2, Smartphone, TrendingUp } from "lucide-react";
import { useToast } from "@/components/Toast";
import { formatDateDisplay, formatMethodLabel, formatPKR } from "@/lib/format";
import type { PaymentRow } from "@/lib/types";

interface PaymentSummary {
  total_revenue: number;
  cash_total: number;
  online_total: number;
  transaction_count: number;
}

export default function PaymentsPage() {
  const { notify } = useToast();
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [summary, setSummary] = useState<PaymentSummary>({
    total_revenue: 0,
    cash_total: 0,
    online_total: 0,
    transaction_count: 0,
  });
  const [loading, setLoading] = useState(true);
  const [methodFilter, setMethodFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (methodFilter !== "all") qs.set("method", methodFilter);
      if (dateFilter) qs.set("date", dateFilter);
      const res = await fetch(`/api/payments?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load payments");
      setPayments(data.payments);
      setSummary(data.summary);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load payments", "error");
    } finally {
      setLoading(false);
    }
  }, [methodFilter, dateFilter, notify]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Payments & Revenue
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Complete PKR (Rs.) settlement ledger across Cash and Online transactions.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-500/25 bg-[#0f1714] p-5">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-zinc-400">
            Total Revenue
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="tabular-nums mt-2.5 text-3xl font-bold text-white">
            {formatPKR(summary.total_revenue)}
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            {summary.transaction_count} transaction(s)
          </p>
        </div>

        <div className="rounded-2xl border border-white/8 bg-[#0f1714] p-5">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-zinc-400">
            Cash Total
            <Banknote className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="tabular-nums mt-2.5 text-3xl font-bold text-emerald-300">
            {formatPKR(summary.cash_total)}
          </div>
          <p className="mt-1 text-xs text-zinc-500">Collected at counter</p>
        </div>

        <div className="rounded-2xl border border-white/8 bg-[#0f1714] p-5">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-zinc-400">
            Online Total
            <Smartphone className="h-4 w-4 text-sky-400" />
          </div>
          <div className="tabular-nums mt-2.5 text-3xl font-bold text-sky-300">
            {formatPKR(summary.online_total)}
          </div>
          <p className="mt-1 text-xs text-zinc-500">JazzCash / EasyPaisa / Bank</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/8 bg-[#0f1714] p-4">
        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500/60"
        >
          <option value="all">All Methods</option>
          <option value="cash">Cash</option>
          <option value="online">Online</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500/60"
        />
        {(methodFilter !== "all" || dateFilter) && (
          <button
            type="button"
            onClick={() => {
              setMethodFilter("all");
              setDateFilter("");
            }}
            className="rounded-xl px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            Clear
          </button>
        )}
      </div>

      {/* Ledger Table */}
      <div className="overflow-hidden rounded-2xl border border-white/8 bg-[#0f1714]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-white/8 bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-5 py-3.5">Payment</th>
                <th className="px-5 py-3.5">Member</th>
                <th className="px-5 py-3.5">Table / Staff</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Method</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-zinc-400">
                    <Loader2 className="mr-2 inline h-4 w-4 animate-spin text-emerald-400" />
                    Loading payments...
                  </td>
                </tr>
              )}
              {!loading && payments.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-zinc-500">
                    <CreditCard className="mx-auto mb-2 h-6 w-6 text-zinc-600" />
                    No payment records match your filters.
                  </td>
                </tr>
              )}
              {!loading &&
                payments.map((p) => (
                  <tr key={p.payment_id} className="hover:bg-white/[0.02]">
                    <td className="tabular-nums px-5 py-3.5 font-medium text-zinc-300">
                      #{p.payment_id}
                      <div className="text-xs text-zinc-500">Game #{p.game_id}</div>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-white">
                      {p.member_name || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-zinc-300">
                      {p.table_no ? `Table ${p.table_no} (${p.table_type})` : "—"}
                      <div className="text-xs text-zinc-500">
                        Staff: {p.staff_name || "—"}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-300">
                      {formatDateDisplay(p.payment_date)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          p.method?.toLowerCase() === "online"
                            ? "bg-sky-500/15 text-sky-300"
                            : "bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {formatMethodLabel(p.method)}
                      </span>
                    </td>
                    <td className="tabular-nums px-5 py-3.5 text-right text-base font-bold text-white">
                      {formatPKR(p.amount)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
