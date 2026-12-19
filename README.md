# Royal Baize — Snooker Club Management Console

Full-stack Next.js (App Router) + TypeScript + Tailwind CSS + PostgreSQL (`pg`) management interface designed directly for your existing snooker club PostgreSQL schema. No migrations, drops, renames, or alterations are performed on your database.

## Setup

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Set your PostgreSQL connection string in `.env.local`:
   ```env
   DATABASE_URL=postgresql://postgres:your_password@localhost:5432/snooker_club
   NEXT_PUBLIC_CLUB_NAME=Royal Baize Snooker Club
   NEXT_PUBLIC_CLUB_CITY=Bahawalpur
   ```
3. Install dependencies (if not already installed) and start the app:
   ```bash
   npm install
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

## Existing PostgreSQL Schema Compatibility

All SQL queries use parameterized placeholders (`$1, $2, ...`) and preserve strict case sensitivity with double-quoted identifiers:
- `public.member`
- `public.snooker_table`
- `public."Staff"`
- `public."Booking"`
- `public."Games"`
- `public."Items"`
- `public."Orders"`
- `public."Payments"`

## Core Workflows & Pages

- **Live Floor (`/`)**: Summary KPI cards (Active Tables, Available Tables, Today's Revenue, Upcoming Bookings), visual snooker table grid with live elapsed timers, and quick actions (**Start Game**, **Add Cafe Order**, **End & Checkout**).
- **Bookings (`/bookings`)**: Full CRUD with automatic overlap prevention per table & date, plus one-click **Convert to Active Game**.
- **Games History (`/games`)**: Filter by Active / Completed sessions, live timers, cafe totals, and direct order/checkout actions.
- **Members (`/members`)**: Full CRUD + search; click any member row to view their complete bookings and games history with lifetime PKR spend.
- **Tables (`/tables`)**: Manage table numbers, types (Championship, Standard, VIP), hourly rates in PKR (`Rs.`), and statuses.
- **Staff (`/staff`)**: Manage managers and table markers with roles, contact numbers, monthly salaries in PKR, and assigned game counts.
- **Cafe & Stock (`/cafe`)**: Manage menu items, categories, prices in PKR, and inventory levels (auto-decremented on game orders with low-stock alerts).
- **Payments (`/payments`)**: Revenue summary cards (Total, Cash, Online) and filterable settlement ledger in PKR (`Rs.`).
