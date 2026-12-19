"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  Coffee,
  CreditCard,
  History,
  LayoutGrid,
  Menu,
  SquareKanban,
  UserCog,
  Users,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Live Floor", icon: LayoutGrid },
  { href: "/bookings", label: "Bookings", icon: CalendarClock },
  { href: "/games", label: "Games History", icon: History },
  { href: "/members", label: "Members", icon: Users },
  { href: "/tables", label: "Tables", icon: SquareKanban },
  { href: "/staff", label: "Staff", icon: UserCog },
  { href: "/cafe", label: "Cafe & Stock", icon: Coffee },
  { href: "/payments", label: "Payments", icon: CreditCard },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const clubName = process.env.NEXT_PUBLIC_CLUB_NAME || "Royal Baize";
  const clubCity = process.env.NEXT_PUBLIC_CLUB_CITY || "Snooker Club";

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-1 px-3 py-4">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
              active
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
            }`}
          >
            <Icon
              className={`h-4 w-4 shrink-0 ${
                active ? "text-emerald-400" : "text-zinc-500 group-hover:text-zinc-300"
              }`}
            />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/8 bg-[#0b120f]/95 backdrop-blur-md lg:flex">
        <div className="flex items-center gap-3 border-b border-white/8 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-lg shadow-emerald-950/60">
            <span className="text-lg font-bold leading-none">8</span>
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold tracking-tight text-white">
              {clubName}
            </div>
            <div className="truncate text-xs text-emerald-400/80">{clubCity}</div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">{renderLinks()}</div>

        <div className="border-t border-white/8 px-5 py-4">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>PostgreSQL Live · PKR (Rs.)</span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-68 max-w-[80vw] flex-col border-r border-white/10 bg-[#0b120f]">
            <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white font-bold">
                  8
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{clubName}</div>
                  <div className="text-[11px] text-emerald-400/80">{clubCity}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderLinks(() => setMobileOpen(false))}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/8 bg-[#0b120f]/90 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-zinc-300 hover:bg-white/10"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-white">{clubName}</span>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
            PKR (Rs.)
          </span>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
