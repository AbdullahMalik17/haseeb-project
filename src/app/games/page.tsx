"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Clock, Coffee, History, Loader2, Receipt } from "lucide-react";
import { AddOrderModal, CheckoutModal } from "@/components/WorkflowModals";
import { useToast } from "@/components/Toast";
import {
  formatDateTimeDisplay,
  formatDuration,
  formatMethodLabel,
  formatPKR,
} from "@/lib/format";
import type { ActiveGameSummary, CafeItem, GameHistoryRow } from "@/lib/types";

export default function GamesHistoryPage() {
  const { notify } = useToast();
  const [games, setGames] = useState<GameHistoryRow[]>([]);
  const [items, setItems] = useState<CafeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [orderGame, setOrderGame] = useState<ActiveGameSummary | null>(null);
  const [checkoutGameId, setCheckoutGameId] = useState<number | null>(null);

  const loadGames = useCallback(async () => {
    setLoading(true);
    try {
      const [gRes, iRes] = await Promise.all([
        fetch(`/api/games?status=${filter}`, { cache: "no-store" }),
        fetch("/api/items", { cache: "no-store" }),
      ]);
      const data = await gRes.json();
      if (!gRes.ok) throw new Error(data.error || "Failed to load games");
      setGames(data);
      if (iRes.ok) setItems(await iRes.json());
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load games", "error");
    } finally {
      setLoading(false);
    }
  }, [filter, notify]);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Games History
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Track active sessions, cafe order totals, and settled payments across all tables.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-white/10 bg-[#0f1714] p-1">
          {(["all", "active", "completed"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                filter === status
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/8 bg-[#0f1714]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-white/8 bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-5 py-3.5">Game</th>
                <th className="px-5 py-3.5">Player & Staff</th>
                <th className="px-5 py-3.5">Table</th>
                <th className="px-5 py-3.5">Start / Duration</th>
                <th className="px-5 py-3.5 text-right">Cafe Orders</th>
                <th className="px-5 py-3.5 text-right">Payment</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-zinc-400">
                    <Loader2 className="mr-2 inline h-4 w-4 animate-spin text-emerald-400" />
                    Loading games...
                  </td>
                </tr>
              )}
              {!loading && games.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-zinc-500">
                    <History className="mx-auto mb-2 h-6 w-6 text-zinc-600" />
                    No games found.
                  </td>
                </tr>
              )}
              {!loading &&
                games.map((g) => {
                  const isActive = g.end_time === null;
                  const elapsedMs = Math.max(
                    0,
                    (isActive ? nowMs : new Date(g.end_time!).getTime()) -
                      new Date(g.start_time).getTime()
                  );
                  return (
                    <tr key={g.game_id} className="hover:bg-white/[0.02]">
                      <td className="tabular-nums px-5 py-3.5 font-medium text-zinc-300">
                        #{g.game_id}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-white">
                          {g.member_name || "—"}
                        </div>
                        <div className="text-xs text-zinc-500">
                          Staff: {g.staff_name || "—"}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-zinc-200">
                        Table {g.table_no ?? "—"}
                        <div className="text-xs text-zinc-500">
                          {g.table_type || ""} · {formatPKR(g.hourly_rate)}/hr
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-xs text-zinc-300">
                          {formatDateTimeDisplay(g.start_time)}
                        </div>
                        <div
                          className={`tabular-nums mt-0.5 inline-flex items-center gap-1 text-xs font-semibold ${
                            isActive ? "text-amber-300" : "text-zinc-400"
                          }`}
                        >
                          <Clock className="h-3 w-3" />
                          {formatDuration(elapsedMs)}
                        </div>
                      </td>
                      <td className="tabular-nums px-5 py-3.5 text-right text-amber-200">
                        {formatPKR(g.orders_total)}
                      </td>
                      <td className="tabular-nums px-5 py-3.5 text-right">
                        {g.payment_amount !== null ? (
                          <div>
                            <div className="font-semibold text-emerald-300">
                              {formatPKR(g.payment_amount)}
                            </div>
                            <div className="text-xs text-zinc-500">
                              {formatMethodLabel(g.payment_method)}
                            </div>
                          </div>
                        ) : isActive ? (
                          <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
                            Active
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-500">Unpaid</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          {isActive ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setOrderGame({
                                    game_id: g.game_id,
                                    member_id: g.member_id ?? 0,
                                    member_name: g.member_name || "Member",
                                    table_id: g.table_id ?? 0,
                                    table_no: g.table_no ?? 0,
                                    table_type: g.table_type || "Standard",
                                    hourly_rate: g.hourly_rate,
                                    staff_id: g.staff_id,
                                    staff_name: g.staff_name,
                                    start_time: g.start_time,
                                    end_time: g.end_time,
                                    orders_total: g.orders_total,
                                    orders_count: 0,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/12 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
                              >
                                <Coffee className="h-3 w-3" />
                                Order
                              </button>
                              <button
                                type="button"
                                onClick={() => setCheckoutGameId(g.game_id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-[#06140f] hover:bg-emerald-400"
                              >
                                <Receipt className="h-3 w-3" />
                                Checkout
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setCheckoutGameId(g.game_id)}
                              className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/10"
                            >
                              View Bill
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      <AddOrderModal
        open={orderGame !== null}
        onClose={() => setOrderGame(null)}
        game={orderGame}
        items={items}
        onOrderAdded={loadGames}
      />

      <CheckoutModal
        open={checkoutGameId !== null}
        onClose={() => setCheckoutGameId(null)}
        gameId={checkoutGameId}
        onCheckedOut={loadGames}
      />
    </div>
  );
}
