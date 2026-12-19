"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CalendarClock,
  Edit3,
  History,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/Toast";
import {
  formatDateDisplay,
  formatDateTimeDisplay,
  formatMethodLabel,
  formatPKR,
  formatTimeDisplay,
  todayIsoDate,
} from "@/lib/format";
import type { Member, MemberDetailPayload } from "@/lib/types";

export default function MembersPage() {
  const { notify } = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // CRUD Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [joinDate, setJoinDate] = useState(todayIsoDate());
  const [saving, setSaving] = useState(false);

  // Member History Detail Modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<MemberDetailPayload | null>(null);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`/api/members${qs}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load members");
      setMembers(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load members", "error");
    } finally {
      setLoading(false);
    }
  }, [search, notify]);

  useEffect(() => {
    const t = window.setTimeout(loadMembers, 180);
    return () => window.clearTimeout(t);
  }, [loadMembers]);

  const openCreate = () => {
    setEditing(null);
    setFullName("");
    setPhone("");
    setAddress("");
    setJoinDate(todayIsoDate());
    setFormOpen(true);
  };

  const openEdit = (m: Member, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditing(m);
    setFullName(m.full_name);
    setPhone(m.phone || "");
    setAddress(m.address || "");
    setJoinDate(m.join_date || todayIsoDate());
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/members/${editing.member_id}` : "/api/members";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone: phone || null,
          address: address || null,
          join_date: joinDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save member");
      notify(editing ? "Member updated." : "Member added.", "success");
      setFormOpen(false);
      loadMembers();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save member", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: Member, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Delete member "${m.full_name}"?`)) return;
    try {
      const res = await fetch(`/api/members/${m.member_id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete member");
      notify("Member deleted.", "success");
      loadMembers();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete member", "error");
    }
  };

  const openDetail = async (m: Member) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetail(null);
    try {
      const res = await fetch(`/api/members/${m.member_id}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load history");
      setDetail(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load history", "error");
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Members
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Click any member row to inspect their complete bookings and games history.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#06140f] transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          Add Member
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          placeholder="Search by name, phone, or address..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-[#0f1714] py-2.5 pr-4 pl-10 text-sm text-white outline-none focus:border-emerald-500/60"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-white/8 bg-[#0f1714]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-white/8 bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-5 py-3.5">Member</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5">Joined</th>
                <th className="px-5 py-3.5 text-right">Bookings</th>
                <th className="px-5 py-3.5 text-right">Games</th>
                <th className="px-5 py-3.5 text-right">Total Spent</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-zinc-400">
                    <Loader2 className="mr-2 inline h-4 w-4 animate-spin text-emerald-400" />
                    Loading members...
                  </td>
                </tr>
              )}
              {!loading && members.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-zinc-500">
                    <Users className="mx-auto mb-2 h-6 w-6 text-zinc-600" />
                    No members found.
                  </td>
                </tr>
              )}
              {!loading &&
                members.map((m) => (
                  <tr
                    key={m.member_id}
                    onClick={() => openDetail(m)}
                    className="cursor-pointer transition hover:bg-white/[0.03]"
                  >
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-white">{m.full_name}</div>
                      <div className="text-xs text-zinc-500">
                        ID #{m.member_id} · {m.address || "No address"}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-300">{m.phone || "—"}</td>
                    <td className="px-5 py-3.5 text-zinc-400">
                      {formatDateDisplay(m.join_date)}
                    </td>
                    <td className="tabular-nums px-5 py-3.5 text-right text-sky-300">
                      {m.booking_count ?? 0}
                    </td>
                    <td className="tabular-nums px-5 py-3.5 text-right text-zinc-200">
                      {m.game_count ?? 0}
                    </td>
                    <td className="tabular-nums px-5 py-3.5 text-right font-semibold text-emerald-300">
                      {formatPKR(m.total_spent ?? 0)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => openEdit(m, e)}
                          className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                          title="Edit member"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDelete(m, e)}
                          className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300"
                          title="Delete member"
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

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Member — ${editing.full_name}` : "Add New Member"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ali Raza"
              className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03001234567"
                className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Join Date
              </label>
              <input
                type="date"
                value={joinDate}
                onChange={(e) => setJoinDate(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Model Town B, Bahawalpur"
              className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
            />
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
              {editing ? "Save Changes" : "Add Member"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Member History Detail Modal */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detail ? detail.member.full_name : "Member Profile"}
        subtitle={
          detail
            ? `Member #${detail.member.member_id} · Joined ${formatDateDisplay(detail.member.join_date)}`
            : "Loading member history..."
        }
        size="xl"
      >
        {detailLoading && (
          <div className="flex items-center justify-center py-12 text-zinc-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-emerald-400" />
            Loading bookings & games history...
          </div>
        )}
        {!detailLoading && detail && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-white/8 bg-white/[0.03] p-4">
                <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                  <Phone className="h-3.5 w-3.5 text-emerald-400" /> Phone
                </div>
                <div className="mt-1 font-medium text-white">
                  {detail.member.phone || "Not provided"}
                </div>
              </div>
              <div className="rounded-xl border border-white/8 bg-white/[0.03] p-4">
                <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                  <MapPin className="h-3.5 w-3.5 text-emerald-400" /> Address
                </div>
                <div className="mt-1 font-medium text-white">
                  {detail.member.address || "Not provided"}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4">
                <div className="text-xs text-emerald-300/80">Total Lifetime Spend</div>
                <div className="tabular-nums mt-1 text-xl font-bold text-white">
                  {formatPKR(detail.total_spent)}
                </div>
              </div>
            </div>

            {/* Bookings History */}
            <div className="space-y-2">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <CalendarClock className="h-3.5 w-3.5 text-sky-400" />
                Bookings ({detail.bookings.length})
              </h4>
              <div className="overflow-hidden rounded-xl border border-white/8">
                {detail.bookings.length === 0 ? (
                  <p className="px-4 py-5 text-center text-xs text-zinc-500">
                    No bookings recorded for this member.
                  </p>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="bg-white/[0.03] text-left text-[11px] uppercase tracking-wider text-zinc-400">
                      <tr>
                        <th className="px-4 py-2">Table</th>
                        <th className="px-4 py-2">Date</th>
                        <th className="px-4 py-2 text-right">Time Slot</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/6">
                      {detail.bookings.map((b) => (
                        <tr key={b.booking_id}>
                          <td className="px-4 py-2.5 text-white">
                            Table {b.table_no} ({b.table_type})
                          </td>
                          <td className="px-4 py-2.5 text-zinc-300">
                            {formatDateDisplay(b.booking_date)}
                          </td>
                          <td className="tabular-nums px-4 py-2.5 text-right text-sky-300">
                            {formatTimeDisplay(b.start_time)} –{" "}
                            {formatTimeDisplay(b.end_time)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Games History */}
            <div className="space-y-2">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <History className="h-3.5 w-3.5 text-emerald-400" />
                Games History ({detail.games.length})
              </h4>
              <div className="overflow-hidden rounded-xl border border-white/8">
                {detail.games.length === 0 ? (
                  <p className="px-4 py-5 text-center text-xs text-zinc-500">
                    No games played by this member yet.
                  </p>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="bg-white/[0.03] text-left text-[11px] uppercase tracking-wider text-zinc-400">
                      <tr>
                        <th className="px-4 py-2">Game</th>
                        <th className="px-4 py-2">Started</th>
                        <th className="px-4 py-2">Cafe</th>
                        <th className="px-4 py-2 text-right">Paid</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/6">
                      {detail.games.map((g) => (
                        <tr key={g.game_id}>
                          <td className="px-4 py-2.5 text-white">
                            #{g.game_id} · Table {g.table_no}
                            <div className="text-xs text-zinc-500">
                              Staff: {g.staff_name || "—"}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-zinc-300">
                            {formatDateTimeDisplay(g.start_time)}
                          </td>
                          <td className="tabular-nums px-4 py-2.5 text-amber-200">
                            {formatPKR(g.orders_total)}
                          </td>
                          <td className="tabular-nums px-4 py-2.5 text-right">
                            {g.payment_amount !== null ? (
                              <span className="font-semibold text-emerald-300">
                                {formatPKR(g.payment_amount)}{" "}
                                <span className="text-xs font-normal text-zinc-400">
                                  ({formatMethodLabel(g.payment_method)})
                                </span>
                              </span>
                            ) : g.end_time ? (
                              <span className="text-xs text-zinc-500">Unpaid</span>
                            ) : (
                              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs text-amber-200">
                                Active
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
