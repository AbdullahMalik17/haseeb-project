"use client";

import React, { useEffect, useState } from "react";
import {
  Banknote,
  CheckCircle2,
  Clock,
  Coffee,
  CreditCard,
  Loader2,
  Play,
  Receipt,
  Smartphone,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/Toast";
import {
  calculateTableCharge,
  formatDateTimeDisplay,
  formatDuration,
  formatPKR,
} from "@/lib/format";
import type {
  ActiveGameSummary,
  BillBreakdown,
  CafeItem,
  FloorTableCard,
  Member,
  StaffMember,
} from "@/lib/types";

interface StartGameModalProps {
  open: boolean;
  onClose: () => void;
  table: FloorTableCard | null;
  availableTables: FloorTableCard[];
  members: Member[];
  staff: StaffMember[];
  onStarted: () => void;
}

export function StartGameModal({
  open,
  onClose,
  table,
  availableTables,
  members,
  staff,
  onStarted,
}: StartGameModalProps) {
  const { notify } = useToast();
  const [tableId, setTableId] = useState<string>("");
  const [memberId, setMemberId] = useState<string>("");
  const [staffId, setStaffId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTableId(
      table
        ? String(table.table_id)
        : availableTables[0]
          ? String(availableTables[0].table_id)
          : ""
    );
    setMemberId(members[0] ? String(members[0].member_id) : "");
    setStaffId(staff[0] ? String(staff[0].staff_id) : "");
  }, [open, table, availableTables, members, staff]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableId || !memberId || !staffId) {
      notify("Please select a table, member, and assigned staff.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table_id: Number(tableId),
          member_id: Number(memberId),
          staff_id: Number(staffId),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start game");
      notify("Game started! Table marked Occupied.", "success");
      onStarted();
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to start game", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Start New Game"
      subtitle="Assign a member and staff marker. Timer begins immediately at NOW()."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
            Snooker Table
          </label>
          <select
            value={tableId}
            onChange={(e) => setTableId(e.target.value)}
            required
            className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20"
          >
            {!table && availableTables.length === 0 && (
              <option value="">No available tables</option>
            )}
            {table && (
              <option value={table.table_id}>
                Table {table.table_no} — {table.table_type} ({formatPKR(table.hourly_rate)}/hr)
              </option>
            )}
            {availableTables
              .filter((t) => !table || t.table_id !== table.table_id)
              .map((t) => (
                <option key={t.table_id} value={t.table_id}>
                  Table {t.table_no} — {t.table_type} ({formatPKR(t.hourly_rate)}/hr)
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
            Member
          </label>
          <select
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            required
            className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20"
          >
            {members.length === 0 && <option value="">No members found</option>}
            {members.map((m) => (
              <option key={m.member_id} value={m.member_id}>
                {m.full_name} {m.phone ? `· ${m.phone}` : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
            Assigned Staff (Marker / Manager)
          </label>
          <select
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
            required
            className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20"
          >
            {staff.length === 0 && <option value="">No staff found</option>}
            {staff.map((s) => (
              <option key={s.staff_id} value={s.staff_id}>
                {s.full_name} {s.role ? `(${s.role})` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !tableId || !memberId || !staffId}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-[#06140f] transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
            Start Game
          </button>
        </div>
      </form>
    </Modal>
  );
}

interface AddOrderModalProps {
  open: boolean;
  onClose: () => void;
  game: ActiveGameSummary | null;
  items: CafeItem[];
  onOrderAdded: () => void;
}

export function AddOrderModal({
  open,
  onClose,
  game,
  items,
  onOrderAdded,
}: AddOrderModalProps) {
  const { notify } = useToast();
  const [itemId, setItemId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);

  const selectedItem = items.find((i) => String(i.item_id) === itemId) ?? null;

  useEffect(() => {
    if (!open) return;
    const firstInStock = items.find((i) => i.stock > 0) ?? items[0];
    setItemId(firstInStock ? String(firstInStock.item_id) : "");
    setQuantity(1);
  }, [open, items]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!game || !selectedItem) return;
    if (quantity < 1 || quantity > selectedItem.stock) {
      notify(
        `Only ${selectedItem.stock} ${selectedItem.item_name} left in stock.`,
        "error"
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/games/${game.game_id}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_id: selectedItem.item_id,
          quantity,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add order");
      notify(
        `Added ${quantity}× ${selectedItem.item_name} to Table ${game.table_no}. Stock updated.`,
        "success"
      );
      onOrderAdded();
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to add order", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Cafe Order"
      subtitle={
        game
          ? `Table ${game.table_no} · ${game.member_name} (Game #${game.game_id})`
          : undefined
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
            Select Cafe Item
          </label>
          <select
            value={itemId}
            onChange={(e) => {
              setItemId(e.target.value);
              setQuantity(1);
            }}
            required
            className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20"
          >
            {items.length === 0 && <option value="">No items available</option>}
            {items.map((item) => (
              <option
                key={item.item_id}
                value={item.item_id}
                disabled={item.stock <= 0}
              >
                {item.item_name} — {formatPKR(item.price)} ({item.stock} in stock)
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Quantity
            </label>
            <input
              type="number"
              min={1}
              max={selectedItem ? Math.max(1, selectedItem.stock) : 1}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              required
              className="tabular-nums w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <div className="flex flex-col justify-end rounded-xl border border-white/8 bg-white/[0.03] px-4 py-2.5">
            <span className="text-[11px] uppercase tracking-wider text-zinc-500">
              Order Subtotal
            </span>
            <span className="tabular-nums text-lg font-semibold text-emerald-300">
              {formatPKR((selectedItem?.price ?? 0) * quantity)}
            </span>
          </div>
        </div>

        {selectedItem && selectedItem.stock <= 5 && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
            Low stock alert: only {selectedItem.stock} unit(s) remaining for{" "}
            {selectedItem.item_name}.
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !selectedItem || selectedItem.stock <= 0}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-[#1a1102] transition hover:bg-amber-300 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Coffee className="h-4 w-4" />
            )}
            Add Order
          </button>
        </div>
      </form>
    </Modal>
  );
}

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  gameId: number | null;
  onCheckedOut: () => void;
}

export function CheckoutModal({
  open,
  onClose,
  gameId,
  onCheckedOut,
}: CheckoutModalProps) {
  const { notify } = useToast();
  const [bill, setBill] = useState<BillBreakdown | null>(null);
  const [loading, setLoading] = useState(false);
  const [method, setMethod] = useState<"Cash" | "Online">("Cash");
  const [submitting, setSubmitting] = useState(false);
  const [paidReceipt, setPaidReceipt] = useState<{
    payment_id: number;
    amount: number;
    method: string;
  } | null>(null);

  useEffect(() => {
    if (!open || !gameId) {
      setBill(null);
      setPaidReceipt(null);
      return;
    }
    setLoading(true);
    setPaidReceipt(null);
    setMethod("Cash");
    fetch(`/api/games/${gameId}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "Failed to load bill");
        setBill(data);
      })
      .catch((err) => {
        notify(err instanceof Error ? err.message : "Failed to load bill", "error");
        onClose();
      })
      .finally(() => setLoading(false));
  }, [open, gameId, notify, onClose]);

  const handleCheckout = async () => {
    if (!gameId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/games/${gameId}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");
      setPaidReceipt({
        payment_id: data.payment.payment_id,
        amount: data.grand_total,
        method: data.payment.method,
      });
      notify(
        `Payment of ${formatPKR(data.grand_total)} recorded (${data.payment.method}). Table is now Available.`,
        "success"
      );
      onCheckedOut();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Checkout failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const liveCalc = bill
    ? calculateTableCharge(bill.start_time, bill.end_time, bill.hourly_rate)
    : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={paidReceipt ? "Checkout Complete" : "End Game & Checkout"}
      subtitle={
        bill
          ? `Table ${bill.table_no} (${bill.table_type}) · ${bill.member_name}`
          : "Calculating itemized session bill..."
      }
      size="lg"
    >
      {loading && (
        <div className="flex items-center justify-center py-12 text-zinc-400">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-emerald-400" />
          Loading itemized bill...
        </div>
      )}

      {!loading && paidReceipt && (
        <div className="space-y-5 py-4 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-white">
              Payment Recorded #{paidReceipt.payment_id}
            </h3>
            <p className="mt-1 text-sm text-zinc-400">
              Table {bill?.table_no} has been set back to{" "}
              <span className="text-emerald-300">Available</span>.
            </p>
          </div>
          <div className="mx-auto max-w-xs rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-6 py-4">
            <div className="text-xs uppercase tracking-wider text-emerald-300/80">
              Total Paid ({paidReceipt.method})
            </div>
            <div className="tabular-nums mt-1 text-3xl font-bold text-white">
              {formatPKR(paidReceipt.amount)}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-[#06140f] transition hover:bg-emerald-400"
          >
            Back to Live Floor
          </button>
        </div>
      )}

      {!loading && bill && liveCalc && !paidReceipt && (
        <div className="space-y-5">
          {/* Session Meta */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-white/8 bg-white/[0.03] p-4 sm:grid-cols-3">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                Started
              </div>
              <div className="mt-0.5 text-sm font-medium text-zinc-200">
                {formatDateTimeDisplay(bill.start_time)}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                Elapsed Time
              </div>
              <div className="tabular-nums mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-amber-300">
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(liveCalc.elapsedMs)} ({bill.elapsed_hours.toFixed(2)} hr)
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                Assigned Staff
              </div>
              <div className="mt-0.5 text-sm font-medium text-zinc-200">
                {bill.staff_name || "Unassigned"}
              </div>
            </div>
          </div>

          {/* Itemized Table Charge */}
          <div className="space-y-2">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <Receipt className="h-3.5 w-3.5 text-emerald-400" />
              Itemized Bill Breakdown
            </h4>
            <div className="overflow-hidden rounded-xl border border-white/8">
              <table className="w-full text-sm">
                <thead className="bg-white/[0.04] text-left text-[11px] uppercase tracking-wider text-zinc-400">
                  <tr>
                    <th className="px-4 py-2.5">Description</th>
                    <th className="px-4 py-2.5 text-right">Qty / Hrs</th>
                    <th className="px-4 py-2.5 text-right">Rate</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  <tr>
                    <td className="px-4 py-3 font-medium text-white">
                      Table {bill.table_no} — {bill.table_type}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right text-zinc-300">
                      {bill.elapsed_hours.toFixed(2)} hr
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right text-zinc-400">
                      {formatPKR(bill.hourly_rate)}/hr
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right font-semibold text-white">
                      {formatPKR(bill.table_charge)}
                    </td>
                  </tr>
                  {bill.orders.map((order) => (
                    <tr key={order.order_id}>
                      <td className="px-4 py-2.5 text-zinc-200">
                        {order.item_name}
                        <span className="ml-2 text-xs text-zinc-500">
                          {order.category || "Cafe"}
                        </span>
                      </td>
                      <td className="tabular-nums px-4 py-2.5 text-right text-zinc-300">
                        {order.quantity}×
                      </td>
                      <td className="tabular-nums px-4 py-2.5 text-right text-zinc-400">
                        {formatPKR(order.unit_price)}
                      </td>
                      <td className="tabular-nums px-4 py-2.5 text-right font-medium text-zinc-100">
                        {formatPKR(order.line_total)}
                      </td>
                    </tr>
                  ))}
                  {bill.orders.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-3 text-center text-xs text-zinc-500"
                      >
                        No cafe orders added to this session.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals */}
          <div className="space-y-1.5 rounded-xl border border-emerald-500/20 bg-emerald-500/8 p-4">
            <div className="flex items-center justify-between text-sm text-zinc-300">
              <span>Table Charge</span>
              <span className="tabular-nums">{formatPKR(bill.table_charge)}</span>
            </div>
            <div className="flex items-center justify-between text-sm text-zinc-300">
              <span>Cafe Orders Total</span>
              <span className="tabular-nums">{formatPKR(bill.orders_total)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-emerald-500/20 pt-2.5">
              <span className="text-base font-semibold text-white">Grand Total</span>
              <span className="tabular-nums text-2xl font-bold text-emerald-300">
                {formatPKR(bill.grand_total)}
              </span>
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Payment Method
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMethod("Cash")}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  method === "Cash"
                    ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-500/30"
                    : "border-white/10 bg-white/[0.02] text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                }`}
              >
                <Banknote className="h-4 w-4" />
                Cash
              </button>
              <button
                type="button"
                onClick={() => setMethod("Online")}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  method === "Online"
                    ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-500/30"
                    : "border-white/10 bg-white/[0.02] text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                }`}
              >
                <Smartphone className="h-4 w-4" />
                Online
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCheckout}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-[#06140f] transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              Complete Payment ({formatPKR(bill.grand_total)})
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
