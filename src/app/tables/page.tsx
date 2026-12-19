"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Edit3, Loader2, Plus, SquareKanban, Trash2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/Toast";
import { formatPKR } from "@/lib/format";
import type { SnookerTable } from "@/lib/types";

export default function TablesPage() {
  const { notify } = useToast();
  const [tables, setTables] = useState<SnookerTable[]>([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SnookerTable | null>(null);
  const [tableNo, setTableNo] = useState("");
  const [tableType, setTableType] = useState("Standard");
  const [hourlyRate, setHourlyRate] = useState("800");
  const [status, setStatus] = useState<"Available" | "Occupied">("Available");
  const [saving, setSaving] = useState(false);

  const loadTables = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/tables", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load tables");
      setTables(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load tables", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadTables();
  }, [loadTables]);

  const openCreate = () => {
    setEditing(null);
    const nextNo =
      tables.length > 0 ? Math.max(...tables.map((t) => t.table_no)) + 1 : 1;
    setTableNo(String(nextNo));
    setTableType("Standard");
    setHourlyRate("800");
    setStatus("Available");
    setFormOpen(true);
  };

  const openEdit = (t: SnookerTable) => {
    setEditing(t);
    setTableNo(String(t.table_no));
    setTableType(t.table_type);
    setHourlyRate(String(t.hourly_rate));
    setStatus(t.status?.toLowerCase() === "occupied" ? "Occupied" : "Available");
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/tables/${editing.table_id}` : "/api/tables";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table_no: Number(tableNo),
          table_type: tableType,
          hourly_rate: Number(hourlyRate),
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save table");
      notify(editing ? "Table updated." : "Table added.", "success");
      setFormOpen(false);
      loadTables();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save table", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t: SnookerTable) => {
    if (!window.confirm(`Delete Table ${t.table_no}?`)) return;
    try {
      const res = await fetch(`/api/tables/${t.table_id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete table");
      notify("Table deleted.", "success");
      loadTables();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete table", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Snooker Tables
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Configure table numbers, tiers (Championship / Standard), hourly PKR rates, and statuses.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#06140f] transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          Add Table
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/8 bg-[#0f1714]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-white/8 bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-5 py-3.5">Table No</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5 text-right">Hourly Rate</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-zinc-400">
                    <Loader2 className="mr-2 inline h-4 w-4 animate-spin text-emerald-400" />
                    Loading tables...
                  </td>
                </tr>
              )}
              {!loading && tables.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-zinc-500">
                    <SquareKanban className="mx-auto mb-2 h-6 w-6 text-zinc-600" />
                    No snooker tables configured yet.
                  </td>
                </tr>
              )}
              {!loading &&
                tables.map((t) => {
                  const occ = t.status?.toLowerCase() === "occupied";
                  return (
                    <tr key={t.table_id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3.5 font-semibold text-white">
                        Table {t.table_no}
                        <span className="ml-2 text-xs font-normal text-zinc-500">
                          ID #{t.table_id}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-zinc-200">{t.table_type}</td>
                      <td className="tabular-nums px-5 py-3.5 text-right font-semibold text-emerald-300">
                        {formatPKR(t.hourly_rate)} / hr
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            occ
                              ? "bg-amber-500/20 text-amber-200"
                              : "bg-emerald-500/20 text-emerald-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              occ ? "bg-amber-400" : "bg-emerald-400"
                            }`}
                          />
                          {occ ? "Occupied" : "Available"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(t)}
                            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                            title="Edit table"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(t)}
                            className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300"
                            title="Delete table"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Table ${editing.table_no}` : "Add Snooker Table"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Table Number
              </label>
              <input
                type="number"
                min={1}
                required
                value={tableNo}
                onChange={(e) => setTableNo(e.target.value)}
                className="tabular-nums w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Hourly Rate (PKR)
              </label>
              <input
                type="number"
                min={0}
                step="10"
                required
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="tabular-nums w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Table Type
              </label>
              <select
                value={tableType}
                onChange={(e) => setTableType(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
              >
                <option value="Championship">Championship</option>
                <option value="Standard">Standard</option>
                <option value="VIP">VIP</option>
                <option value="English Billiards">English Billiards</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "Available" | "Occupied")
                }
                className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
              >
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
              </select>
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
              {editing ? "Save Changes" : "Add Table"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
