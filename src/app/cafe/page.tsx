"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Coffee,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/Toast";
import { formatPKR } from "@/lib/format";
import type { CafeItem } from "@/lib/types";

export default function CafePage() {
  const { notify } = useToast();
  const [items, setItems] = useState<CafeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CafeItem | null>(null);
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("Beverage");
  const [price, setPrice] = useState("150");
  const [stock, setStock] = useState("20");
  const [saving, setSaving] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("q", search.trim());
      if (categoryFilter !== "all") qs.set("category", categoryFilter);
      const res = await fetch(`/api/items?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load cafe items");
      setItems(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load items", "error");
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, notify]);

  useEffect(() => {
    const t = window.setTimeout(loadItems, 180);
    return () => window.clearTimeout(t);
  }, [loadItems]);

  const categories = useMemo(() => {
    const set = new Set<string>(["Beverage", "Snacks", "Meals"]);
    for (const i of items) {
      if (i.category) set.add(i.category);
    }
    return Array.from(set);
  }, [items]);

  const openCreate = () => {
    setEditing(null);
    setItemName("");
    setCategory("Beverage");
    setPrice("150");
    setStock("20");
    setFormOpen(true);
  };

  const openEdit = (i: CafeItem) => {
    setEditing(i);
    setItemName(i.item_name);
    setCategory(i.category || "Beverage");
    setPrice(String(i.price));
    setStock(String(i.stock));
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/items/${editing.item_id}` : "/api/items";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_name: itemName,
          category,
          price: Number(price),
          stock: Number(stock),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save item");
      notify(editing ? "Cafe item updated." : "Cafe item added.", "success");
      setFormOpen(false);
      loadItems();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save item", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (i: CafeItem) => {
    if (!window.confirm(`Delete "${i.item_name}" from cafe inventory?`)) return;
    try {
      const res = await fetch(`/api/items/${i.item_id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete item");
      notify("Item deleted.", "success");
      loadItems();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete item", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Cafe & Inventory
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Stock automatically decrements whenever orders are added to an active game.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#06140f] transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          Add Item
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/8 bg-[#0f1714] p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            placeholder="Search menu items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0b120f] py-2 pr-3.5 pl-10 text-sm text-white outline-none focus:border-emerald-500/60"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500/60"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/8 bg-[#0f1714]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b border-white/8 bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-5 py-3.5">Item</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5 text-right">Price</th>
                <th className="px-5 py-3.5 text-right">Stock</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-zinc-400">
                    <Loader2 className="mr-2 inline h-4 w-4 animate-spin text-emerald-400" />
                    Loading menu items...
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-zinc-500">
                    <Coffee className="mx-auto mb-2 h-6 w-6 text-zinc-600" />
                    No cafe items found.
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((item) => {
                  const lowStock = item.stock <= 5;
                  return (
                    <tr key={item.item_id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3.5 font-semibold text-white">
                        {item.item_name}
                        <span className="ml-2 text-xs font-normal text-zinc-500">
                          #{item.item_id}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-full bg-white/8 px-2.5 py-0.5 text-xs text-zinc-300">
                          {item.category || "General"}
                        </span>
                      </td>
                      <td className="tabular-nums px-5 py-3.5 text-right font-semibold text-emerald-300">
                        {formatPKR(item.price)}
                      </td>
                      <td className="tabular-nums px-5 py-3.5 text-right">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            item.stock === 0
                              ? "bg-rose-500/20 text-rose-300"
                              : lowStock
                                ? "bg-amber-500/20 text-amber-200"
                                : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {lowStock && <AlertTriangle className="h-3 w-3" />}
                          {item.stock} units
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                            title="Edit item"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300"
                            title="Delete item"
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
        title={editing ? `Edit ${editing.item_name}` : "Add Cafe Item"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Item Name
            </label>
            <input
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Karak Chai"
              className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Category
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Beverage / Snacks"
              className="w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Price (PKR)
              </label>
              <input
                type="number"
                min={0}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="tabular-nums w-full rounded-xl border border-white/10 bg-[#0b120f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/60"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Stock Qty
              </label>
              <input
                type="number"
                min={0}
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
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
              {editing ? "Save Changes" : "Add Item"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
