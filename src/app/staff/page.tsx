"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Edit3, Loader2, Plus, Search, Trash2, UserCog } from "lucide-react";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/Toast";
import { formatPKR } from "@/lib/format";
import type { StaffMember } from "@/lib/types";

export default function StaffPage() {
  const { notify } = useToast();
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("Table Marker");
  const [phone, setPhone] = useState("");
  const [salary, setSalary] = useState("28000");
  const [saving, setSaving] = useState(false);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`/api/staff${qs}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load staff");
      setStaffList(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load staff", "error");
    } finally {
      setLoading(false);
    }
  }, [search, notify]);

  useEffect(() => {
    const t = window.setTimeout(loadStaff, 180);
    return () => window.clearTimeout(t);
  }, [loadStaff]);

  const openCreate = () => {
    setEditing(null);
    setFullName("");
    setRole("Table Marker");
    setPhone("");
    setSalary("28000");
    setFormOpen(true);
  };

  const openEdit = (s: StaffMember) => {
    setEditing(s);
    setFullName(s.full_name);
    setRole(s.role || "Table Marker");
    setPhone(s.phone || "");
    setSalary(String(s.salary));
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/staff/${editing.staff_id}` : "/api/staff";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          role,
          phone: phone || null,
          salary: Number(salary),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save staff member");
      notify(editing ? "Staff member updated." : "Staff member added.", "success");
      setFormOpen(false);
      loadStaff();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save staff member",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: StaffMember) => {
    if (!window.confirm(`Delete staff member "${s.full_name}"?`)) return;
    try {
      const res = await fetch(`/api/staff/${s.staff_id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete staff member");
      notify("Staff member deleted.", "success");
      loadStaff();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to delete staff member",
        "error"
      );
    }
  };

  const totalPayroll = staffList.reduce((sum, s) => sum + s.salary, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Staff Directory
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Manage managers, table markers, and monthly payroll ({formatPKR(totalPayroll)} total).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#06140f] transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          Add Staff
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          placeholder="Search by name, role, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-[#0f1714] py-2.5 pr-4 pl-10 text-sm text-white outline-none focus:border-emerald-500/60"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/8 bg-[#0f1714]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-white/8 bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-5 py-3.5">Staff Member</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Phone</th>
                <th className="px-5 py-3.5 text-right">Games Assigned</th>
                <th className="px-5 py-3.5 text-right">Salary</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-zinc-400">
                    <Loader2 className="mr-2 inline h-4 w-4 animate-spin text-emerald-400" />
                    Loading staff...
                  </td>
                </tr>
              )}
              {!loading && staffList.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-zinc-500">
                    <UserCog className="mx-auto mb-2 h-6 w-6 text-zinc-600" />
                    No staff members found.
                  </td>
                </tr>
              )}
              {!loading &&
                staffList.map((s) => (
                  <tr key={s.staff_id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-semibold text-white">
                      {s.full_name}
                      <span className="ml-2 text-xs font-normal text-zinc-500">
                        #{s.staff_id}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-full bg-white/8 px-2.5 py-0.5 text-xs text-zinc-200">
                        {s.role || "Staff"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-300">{s.phone || "—"}</td>
                    <td className="tabular-nums px-5 py-3.5 text-right text-zinc-300">
                      {s.games_hosted ?? 0}
                    </td>
                    <td className="tabular-nums px-5 py-3.5 text-right font-semibold text-emerald-300">
                      {formatPKR(s.salary)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                          title="Edit staff"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300"
                          title="Delete staff"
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

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Staff — ${editing.full_name}` : "Add Staff Member"}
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
              placeholder="e.g. Bilal Hassan"
              className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Role
              </label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Table Marker"
                className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Monthly Salary (PKR)
              </label>
              <input
                type="number"
                min={0}
                required
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                className="tabular-nums w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Phone
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03034445566"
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
              {editing ? "Save Changes" : "Add Staff"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
