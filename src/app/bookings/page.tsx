"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  Edit3,
  Loader2,
  Play,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/Toast";
import {
  formatDateDisplay,
  formatPKR,
  formatTimeDisplay,
  todayIsoDate,
  toTimeInputValue,
} from "@/lib/format";
import type { BookingRow, Member, SnookerTable, StaffMember } from "@/lib/types";

export default function BookingsPage() {
  const router = useRouter();
  const { notify } = useToast();

  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [tables, setTables] = useState<SnookerTable[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [tableFilter, setTableFilter] = useState("all");

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BookingRow | null>(null);
  const [memberId, setMemberId] = useState("");
  const [tableId, setTableId] = useState("");
  const [bookingDate, setBookingDate] = useState(todayIsoDate());
  const [startTime, setStartTime] = useState("18:00");
  const [endTime, setEndTime] = useState("19:30");
  const [saving, setSaving] = useState(false);

  // Convert Modal
  const [convertTarget, setConvertTarget] = useState<BookingRow | null>(null);
  const [convertStaffId, setConvertStaffId] = useState("");
  const [converting, setConverting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("q", search.trim());
      if (dateFilter) qs.set("date", dateFilter);
      if (tableFilter !== "all") qs.set("table_id", tableFilter);

      const [bRes, mRes, tRes, sRes] = await Promise.all([
        fetch(`/api/bookings?${qs.toString()}`, { cache: "no-store" }),
        fetch("/api/members", { cache: "no-store" }),
        fetch("/api/tables", { cache: "no-store" }),
        fetch("/api/staff", { cache: "no-store" }),
      ]);
      const bData = await bRes.json();
      if (!bRes.ok) throw new Error(bData.error || "Failed to load bookings");
      setBookings(bData);
      if (mRes.ok) setMembers(await mRes.json());
      if (tRes.ok) setTables(await tRes.json());
      if (sRes.ok) setStaff(await sRes.json());
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load bookings", "error");
    } finally {
      setLoading(false);
    }
  }, [search, dateFilter, tableFilter, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setMemberId(members[0] ? String(members[0].member_id) : "");
    setTableId(tables[0] ? String(tables[0].table_id) : "");
    setBookingDate(dateFilter || todayIsoDate());
    setStartTime("18:00");
    setEndTime("19:30");
    setFormOpen(true);
  };

  const openEdit = (b: BookingRow) => {
    setEditing(b);
    setMemberId(String(b.member_id));
    setTableId(String(b.table_id));
    setBookingDate(b.booking_date);
    setStartTime(toTimeInputValue(b.start_time));
    setEndTime(toTimeInputValue(b.end_time));
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        member_id: Number(memberId),
        table_id: Number(tableId),
        booking_date: bookingDate,
        start_time: startTime,
        end_time: endTime,
      };
      const url = editing ? `/api/bookings/${editing.booking_id}` : "/api/bookings";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save booking");
      notify(
        editing ? "Booking updated successfully." : "Booking created successfully.",
        "success"
      );
      setFormOpen(false);
      loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save booking", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (b: BookingRow) => {
    if (
      !window.confirm(
        `Delete booking #${b.booking_id} for ${b.member_name} on Table ${b.table_no}?`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/bookings/${b.booking_id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete booking");
      notify("Booking deleted.", "success");
      loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete booking", "error");
    }
  };

  const openConvert = (b: BookingRow) => {
    setConvertTarget(b);
    setConvertStaffId(staff[0] ? String(staff[0].staff_id) : "");
  };

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertTarget || !convertStaffId) return;
    setConverting(true);
    try {
      const res = await fetch(`/api/bookings/${convertTarget.booking_id}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staff_id: Number(convertStaffId) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to convert booking");
      notify(
        `Converted booking #${convertTarget.booking_id} to active Game #${data.game_id}!`,
        "success"
      );
      setConvertTarget(null);
      router.push("/");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to convert booking",
        "error"
      );
    } finally {
      setConverting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Bookings Schedule
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Prevent double-bookings automatically and convert reservations straight into active games.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#06140f] transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          New Booking
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/8 bg-[#0f1714] p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            placeholder="Search by member name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0b120f] py-2 pr-3.5 pl-10 text-sm text-white outline-none focus:border-emerald-500/60"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500/60"
        />
        <select
          value={tableFilter}
          onChange={(e) => setTableFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500/60"
        >
          <option value="all">All Tables</option>
          {tables.map((t) => (
            <option key={t.table_id} value={t.table_id}>
              Table {t.table_no} ({t.table_type})
            </option>
          ))}
        </select>
        {(dateFilter || tableFilter !== "all" || search) && (
          <button
            type="button"
            onClick={() => {
              setDateFilter("");
              setTableFilter("all");
              setSearch("");
            }}
            className="rounded-xl px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-white/8 bg-[#0f1714]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-white/8 bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-5 py-3.5">ID</th>
                <th className="px-5 py-3.5">Member</th>
                <th className="px-5 py-3.5">Table</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Time Slot</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-zinc-400">
                    <Loader2 className="mr-2 inline h-4 w-4 animate-spin text-emerald-400" />
                    Loading bookings...
                  </td>
                </tr>
              )}
              {!loading && bookings.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-zinc-500">
                    <CalendarClock className="mx-auto mb-2 h-6 w-6 text-zinc-600" />
                    No bookings found matching your filters.
                  </td>
                </tr>
              )}
              {!loading &&
                bookings.map((b) => (
                  <tr key={b.booking_id} className="hover:bg-white/[0.02]">
                    <td className="tabular-nums px-5 py-3.5 text-zinc-400">
                      #{b.booking_id}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-white">{b.member_name}</div>
                      {b.member_phone && (
                        <div className="text-xs text-zinc-500">{b.member_phone}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-zinc-200">
                        Table {b.table_no}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {b.table_type} · {formatPKR(b.hourly_rate)}/hr
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-200">
                      {formatDateDisplay(b.booking_date)}
                    </td>
                    <td className="tabular-nums px-5 py-3.5">
                      <span className="rounded-lg bg-sky-500/12 px-2.5 py-1 text-xs font-medium text-sky-300">
                        {formatTimeDisplay(b.start_time)} – {formatTimeDisplay(b.end_time)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openConvert(b)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/30 transition hover:bg-emerald-500/25"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          Convert to Active Game
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(b)}
                          className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                          title="Edit booking"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(b)}
                          className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300"
                          title="Delete booking"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Booking Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Booking #${editing.booking_id}` : "New Booking"}
        subtitle="Overlapping slots for the same table and date are automatically blocked."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Member
            </label>
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              required
              className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
            >
              {members.map((m) => (
                <option key={m.member_id} value={m.member_id}>
                  {m.full_name} {m.phone ? `· ${m.phone}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Snooker Table
            </label>
            <select
              value={tableId}
              onChange={(e) => setTableId(e.target.value)}
              required
              className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
            >
              {tables.map((t) => (
                <option key={t.table_id} value={t.table_id}>
                  Table {t.table_no} — {t.table_type} ({formatPKR(t.hourly_rate)}/hr)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Booking Date
            </label>
            <input
              type="date"
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
              required
              className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="tabular-nums w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                End Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="tabular-nums w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-[#06140f] hover:bg-emerald-400 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? "Save Changes" : "Create Booking"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Convert to Active Game Modal */}
      <Modal
        open={convertTarget !== null}
        onClose={() => setConvertTarget(null)}
        title="Convert Booking to Active Game"
        subtitle={
          convertTarget
            ? `${convertTarget.member_name} · Table ${convertTarget.table_no} (${convertTarget.table_type})`
            : undefined
        }
        size="sm"
      >
        <form onSubmit={handleConvert} className="space-y-4">
          <p className="text-sm text-zinc-300">
            This will insert a new session into <code className="text-emerald-300">&quot;Games&quot;</code> starting at <code className="text-emerald-300">NOW()</code> and mark Table {convertTarget?.table_no} as <strong>Occupied</strong>.
          </p>
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Assign Staff Member
            </label>
            <select
              value={convertStaffId}
              onChange={(e) => setConvertStaffId(e.target.value)}
              required
              className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
            >
              {staff.map((s) => (
                <option key={s.staff_id} value={s.staff_id}>
                  {s.full_name} {s.role ? `(${s.role})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setConvertTarget(null)}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={converting || !convertStaffId}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-[#06140f] hover:bg-emerald-400 disabled:opacity-50"
            >
              {converting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
              Start Game Now
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
