"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Coffee,
  Loader2,
  Play,
  Receipt,
  RefreshCw,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  AddOrderModal,
  CheckoutModal,
  StartGameModal,
} from "@/components/WorkflowModals";
import { useToast } from "@/components/Toast";
import {
  calculateTableCharge,
  formatDateDisplay,
  formatDuration,
  formatMethodLabel,
  formatPKR,
  formatTimeDisplay,
} from "@/lib/format";
import type {
  ActiveGameSummary,
  CafeItem,
  DashboardPayload,
  FloorTableCard,
  Member,
  StaffMember,
} from "@/lib/types";

export function LiveFloorDashboard() {
  const { notify } = useToast();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [items, setItems] = useState<CafeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Modals state
  const [startModalTable, setStartModalTable] = useState<FloorTableCard | null>(null);
  const [startModalOpen, setStartModalOpen] = useState(false);
  const [orderGame, setOrderGame] = useState<ActiveGameSummary | null>(null);
  const [checkoutGameId, setCheckoutGameId] = useState<number | null>(null);

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [dashRes, memRes, staffRes, itemsRes] = await Promise.all([
        fetch("/api/dashboard", { cache: "no-store" }),
        fetch("/api/members", { cache: "no-store" }),
        fetch("/api/staff", { cache: "no-store" }),
        fetch("/api/items", { cache: "no-store" }),
      ]);

      const dashJson = await dashRes.json();
      if (!dashRes.ok) {
        throw new Error(dashJson.error || "Could not load dashboard from PostgreSQL.");
      }

      setData(dashJson);
      if (memRes.ok) setMembers(await memRes.json());
      if (staffRes.ok) setStaff(await staffRes.json());
      if (itemsRes.ok) setItems(await itemsRes.json());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to connect to PostgreSQL database."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Live 1-second timer tick for active games
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Refresh dashboard every 30s in the background
  useEffect(() => {
    const refresh = window.setInterval(() => loadAll(true), 30_000);
    return () => window.clearInterval(refresh);
  }, [loadAll]);

  const handleMarkAvailable = async (table: FloorTableCard) => {
    try {
      const res = await fetch(`/api/tables/${table.table_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Available" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update table");
      notify(`Table ${table.table_no} marked Available.`, "success");
      loadAll(true);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  const availableTables = (data?.tables ?? []).filter(
    (t) => t.status?.toLowerCase() === "available" && t.active_game === null
  );

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Live Club Floor
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Snooker Floor Control
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Monitor live tables, start games, add cafe orders, and settle bills in PKR (Rs.).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadAll(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/[0.07]"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setStartModalTable(null);
              setStartModalOpen(true);
            }}
            disabled={!data}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#06140f] shadow-lg shadow-emerald-950/50 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            Start Game
          </button>
        </div>
      </div>

      {/* DB Error Banner */}
      {error && (
        <div className="rounded-2xl border border-rose-500/35 bg-rose-950/30 p-5 text-rose-100">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div className="space-y-1.5">
              <h2 className="text-sm font-semibold text-rose-200">
                PostgreSQL Connection Issue
              </h2>
              <p className="text-sm text-rose-200/80">{error}</p>
              <p className="text-xs text-rose-300/70">
                Ensure <code className="rounded bg-black/30 px-1.5 py-0.5">.env.local</code> defines{" "}
                <code className="rounded bg-black/30 px-1.5 py-0.5">DATABASE_URL</code> pointing to your running database (see <code className="rounded bg-black/30 px-1.5 py-0.5">.env.example</code>).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !data && !error && (
        <div className="flex items-center justify-center rounded-2xl border border-white/8 bg-[#0f1714] py-20 text-zinc-400">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-emerald-400" />
          Loading live club floor from PostgreSQL...
        </div>
      )}

      {data && (
        <>
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-white/8 bg-[#0f1714] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Active Tables
                </span>
                <div className="rounded-lg bg-amber-500/15 p-2 text-amber-400">
                  <Sparkles className="h-4 w-4" />
                </div>
              </div>
              <div className="tabular-nums mt-3 text-3xl font-bold text-white">
                {data.summary.active_tables}
                <span className="ml-1.5 text-base font-normal text-zinc-500">
                  / {data.summary.total_tables}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                Currently occupied on floor
              </p>
            </div>

            <div className="rounded-2xl border border-white/8 bg-[#0f1714] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Available Tables
                </span>
                <div className="rounded-lg bg-emerald-500/15 p-2 text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <div className="tabular-nums mt-3 text-3xl font-bold text-emerald-300">
                {data.summary.available_tables}
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                Ready for walk-in or booking
              </p>
            </div>

            <div className="rounded-2xl border border-white/8 bg-[#0f1714] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Today&apos;s Revenue
                </span>
                <div className="rounded-lg bg-emerald-500/15 p-2 text-emerald-400">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <div className="tabular-nums mt-3 text-3xl font-bold text-white">
                {formatPKR(data.summary.today_revenue)}
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                All-time: {formatPKR(data.summary.all_time_revenue)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/8 bg-[#0f1714] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Upcoming Bookings
                </span>
                <div className="rounded-lg bg-sky-500/15 p-2 text-sky-400">
                  <CalendarClock className="h-4 w-4" />
                </div>
              </div>
              <div className="tabular-nums mt-3 text-3xl font-bold text-white">
                {data.summary.upcoming_bookings}
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                {data.summary.low_stock_items > 0 ? (
                  <span className="text-amber-400">
                    {data.summary.low_stock_items} low-stock cafe item(s)
                  </span>
                ) : (
                  "Cafe stock healthy"
                )}
              </p>
            </div>
          </div>

          {/* Tables Visual Grid */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Club Floor Tables</h2>
              <Link
                href="/tables"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
              >
                Manage tables <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {data.tables.map((table) => {
                const isOccupied =
                  table.status?.toLowerCase() === "occupied" ||
                  table.active_game !== null;
                const activeGame = table.active_game;
                const calc = activeGame
                  ? calculateTableCharge(
                      activeGame.start_time,
                      null,
                      activeGame.hourly_rate,
                      nowMs
                    )
                  : null;
                const runningBill =
                  calc && activeGame ? calc.tableCharge + activeGame.orders_total : 0;

                return (
                  <div
                    key={table.table_id}
                    className={`flex flex-col overflow-hidden rounded-2xl border transition-all ${
                      isOccupied
                        ? "border-amber-500/35 bg-[#121612] shadow-lg shadow-amber-950/20"
                        : "border-emerald-500/20 bg-[#0f1714] hover:border-emerald-500/40"
                    }`}
                  >
                    {/* Visual Baize Surface */}
                    <div
                      className={`relative px-5 py-5 ${
                        isOccupied ? "baize-felt-occupied" : "baize-felt"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-widest text-white/60">
                            {table.table_type}
                          </div>
                          <div className="mt-0.5 text-2xl font-bold tracking-tight text-white">
                            Table {table.table_no}
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                            isOccupied
                              ? "bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40"
                              : "bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-400/40"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isOccupied
                                ? "animate-pulse bg-amber-300"
                                : "bg-emerald-300"
                            }`}
                          />
                          {isOccupied ? "Occupied" : "Available"}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between">
                        <span className="tabular-nums rounded-lg bg-black/30 px-2.5 py-1 text-xs font-medium text-white/90">
                          {formatPKR(table.hourly_rate)} / hr
                        </span>

                        {activeGame && calc ? (
                          <div className="tabular-nums flex items-center gap-1.5 rounded-lg bg-black/45 px-2.5 py-1 text-sm font-bold text-amber-200">
                            <Clock className="h-3.5 w-3.5 text-amber-300" />
                            {formatDuration(calc.elapsedMs)}
                          </div>
                        ) : (
                          <span className="text-xs text-white/55">
                            {isOccupied ? "No active game row" : "Ready to play"}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Table Body Details */}
                    <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                      {activeGame ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-zinc-400">Player</span>
                            <span className="font-semibold text-white">
                              {activeGame.member_name}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-zinc-400">Assigned Staff</span>
                            <span className="text-zinc-200">
                              {activeGame.staff_name || "—"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-zinc-400">
                              Cafe Orders ({activeGame.orders_count})
                            </span>
                            <span className="tabular-nums text-amber-200">
                              {formatPKR(activeGame.orders_total)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between border-t border-white/8 pt-2.5 text-sm">
                            <span className="font-medium text-zinc-300">
                              Running Total
                            </span>
                            <span className="tabular-nums text-base font-bold text-emerald-300">
                              {formatPKR(runningBill)}
                            </span>
                          </div>
                        </div>
                      ) : isOccupied ? (
                        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200/90">
                          This table is marked <strong className="text-amber-100">Occupied</strong> in the database, but no open session exists in <code className="rounded bg-black/30 px-1">&quot;Games&quot;</code>. You can start a new game or reset it to Available.
                        </div>
                      ) : table.next_booking ? (
                        <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3 text-xs">
                          <div className="font-medium text-sky-300">
                            Next Booking · {formatDateDisplay(table.next_booking.booking_date)}
                          </div>
                          <div className="mt-1 flex items-center justify-between text-zinc-300">
                            <span>{table.next_booking.member_name}</span>
                            <span className="tabular-nums text-zinc-400">
                              {formatTimeDisplay(table.next_booking.start_time)} –{" "}
                              {formatTimeDisplay(table.next_booking.end_time)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-zinc-500">
                          No active session or upcoming booking scheduled.
                        </p>
                      )}

                      {/* Quick Action Buttons */}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {activeGame ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setOrderGame(activeGame)}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/12 px-3 py-2.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
                            >
                              <Coffee className="h-3.5 w-3.5" />
                              Add Cafe Order
                            </button>
                            <button
                              type="button"
                              onClick={() => setCheckoutGameId(activeGame.game_id)}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2.5 text-xs font-semibold text-[#06140f] transition hover:bg-emerald-400"
                            >
                              <Receipt className="h-3.5 w-3.5" />
                              End & Checkout
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setStartModalTable(table);
                                setStartModalOpen(true);
                              }}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-xs font-semibold text-[#06140f] transition hover:bg-emerald-400"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              Start Game
                            </button>
                            {isOccupied && (
                              <button
                                type="button"
                                onClick={() => handleMarkAvailable(table)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 px-3 py-2.5 text-xs font-medium text-zinc-300 transition hover:bg-white/10"
                                title="Reset status to Available"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Free Table
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {data.tables.length === 0 && (
                <div className="col-span-full rounded-2xl border border-dashed border-white/15 bg-[#0f1714] p-10 text-center">
                  <p className="text-sm text-zinc-400">
                    No snooker tables found in <code className="text-emerald-300">public.snooker_table</code>.
                  </p>
                  <Link
                    href="/tables"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#06140f]"
                  >
                    Add your first table
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* Bottom Split: Upcoming Bookings & Recent Payments */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Upcoming Bookings */}
            <section className="overflow-hidden rounded-2xl border border-white/8 bg-[#0f1714]">
              <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
                <h3 className="text-sm font-semibold text-white">Upcoming Bookings</h3>
                <Link
                  href="/bookings"
                  className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                >
                  View schedule →
                </Link>
              </div>
              <div className="divide-y divide-white/6">
                {data.upcoming_bookings_list.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-zinc-500">
                    No upcoming bookings from today onward.
                  </p>
                ) : (
                  data.upcoming_bookings_list.map((b) => (
                    <div
                      key={b.booking_id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-white">
                          {b.member_name}
                        </div>
                        <div className="text-xs text-zinc-400">
                          Table {b.table_no} ({b.table_type}) ·{" "}
                          {formatDateDisplay(b.booking_date)}
                        </div>
                      </div>
                      <span className="tabular-nums shrink-0 rounded-lg bg-sky-500/12 px-2.5 py-1 text-xs font-medium text-sky-300">
                        {formatTimeDisplay(b.start_time)} – {formatTimeDisplay(b.end_time)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Recent Payments */}
            <section className="overflow-hidden rounded-2xl border border-white/8 bg-[#0f1714]">
              <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
                <h3 className="text-sm font-semibold text-white">Recent Payments</h3>
                <Link
                  href="/payments"
                  className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                >
                  Full ledger →
                </Link>
              </div>
              <div className="divide-y divide-white/6">
                {data.recent_payments.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-zinc-500">
                    No payments recorded yet.
                  </p>
                ) : (
                  data.recent_payments.map((p) => (
                    <div
                      key={p.payment_id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-white">
                          {p.member_name || `Game #${p.game_id}`}
                        </div>
                        <div className="text-xs text-zinc-400">
                          {p.table_no ? `Table ${p.table_no} · ` : ""}
                          {formatDateDisplay(p.payment_date)}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            p.method?.toLowerCase() === "online"
                              ? "bg-sky-500/15 text-sky-300"
                              : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {formatMethodLabel(p.method)}
                        </span>
                        <span className="tabular-nums font-semibold text-white">
                          {formatPKR(p.amount)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}

      {/* Interactive Workflow Modals */}
      <StartGameModal
        open={startModalOpen}
        onClose={() => setStartModalOpen(false)}
        table={startModalTable}
        availableTables={availableTables}
        members={members}
        staff={staff}
        onStarted={() => loadAll(true)}
      />

      <AddOrderModal
        open={orderGame !== null}
        onClose={() => setOrderGame(null)}
        game={orderGame}
        items={items}
        onOrderAdded={() => loadAll(true)}
      />

      <CheckoutModal
        open={checkoutGameId !== null}
        onClose={() => setCheckoutGameId(null)}
        gameId={checkoutGameId}
        onCheckedOut={() => loadAll(true)}
      />
    </div>
  );
}
