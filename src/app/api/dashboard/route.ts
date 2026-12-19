import { NextResponse } from "next/server";
import { extractDbErrorMessage, query, toNumber } from "@/lib/db";
import type {
  ActiveGameSummary,
  BookingRow,
  DashboardPayload,
  FloorTableCard,
  PaymentRow,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [tablesRows, activeGamesRows, bookingsRows, paymentsRows, revenueRows, lowStockRows] =
      await Promise.all([
        query<{
          table_id: number;
          table_no: number;
          table_type: string;
          hourly_rate: string;
          status: string;
        }>(
          `SELECT table_id, table_no, table_type, hourly_rate, status
           FROM public.snooker_table
           ORDER BY table_no ASC, table_id ASC`
        ),
        query<{
          game_id: number;
          member_id: number;
          member_name: string;
          table_id: number;
          table_no: number;
          table_type: string;
          hourly_rate: string;
          staff_id: number | null;
          staff_name: string | null;
          start_time: string;
          end_time: string | null;
          orders_total: string;
          orders_count: string;
        }>(
          `SELECT
             g.game_id,
             g.member_id,
             m.full_name AS member_name,
             g.table_id,
             t.table_no,
             t.table_type,
             t.hourly_rate,
             g.staff_id,
             s.full_name AS staff_name,
             g.start_time,
             g.end_time,
             COALESCE(SUM(o.quantity * i.price), 0) AS orders_total,
             COALESCE(COUNT(o.order_id), 0) AS orders_count
           FROM public."Games" g
           LEFT JOIN public.member m ON m.member_id = g.member_id
           LEFT JOIN public.snooker_table t ON t.table_id = g.table_id
           LEFT JOIN public."Staff" s ON s.staff_id = g.staff_id
           LEFT JOIN public."Orders" o ON o.game_id = g.game_id
           LEFT JOIN public."Items" i ON i.item_id = o.item_id
           WHERE g.end_time IS NULL
           GROUP BY g.game_id, m.full_name, t.table_no, t.table_type, t.hourly_rate, s.full_name
           ORDER BY g.start_time DESC`
        ),
        query<{
          booking_id: number;
          member_id: number;
          member_name: string;
          member_phone: string | null;
          table_id: number;
          table_no: number;
          table_type: string;
          table_status: string;
          hourly_rate: string;
          booking_date: string;
          start_time: string;
          end_time: string;
        }>(
          `SELECT
             b.booking_id,
             b.member_id,
             m.full_name AS member_name,
             m.phone AS member_phone,
             b.table_id,
             t.table_no,
             t.table_type,
             t.status AS table_status,
             t.hourly_rate,
             TO_CHAR(b.booking_date, 'YYYY-MM-DD') AS booking_date,
             b.start_time::text AS start_time,
             b.end_time::text AS end_time
           FROM public."Booking" b
           LEFT JOIN public.member m ON m.member_id = b.member_id
           LEFT JOIN public.snooker_table t ON t.table_id = b.table_id
           WHERE b.booking_date >= CURRENT_DATE
           ORDER BY b.booking_date ASC, b.start_time ASC
           LIMIT 20`
        ),
        query<{
          payment_id: number;
          game_id: number;
          amount: string;
          method: string;
          payment_date: string;
          member_name: string | null;
          table_no: number | null;
          table_type: string | null;
          staff_name: string | null;
          start_time: string | null;
          end_time: string | null;
        }>(
          `SELECT
             p.payment_id,
             p.game_id,
             p.amount,
             p.method,
             TO_CHAR(p.payment_date, 'YYYY-MM-DD') AS payment_date,
             m.full_name AS member_name,
             t.table_no,
             t.table_type,
             s.full_name AS staff_name,
             g.start_time,
             g.end_time
           FROM public."Payments" p
           LEFT JOIN public."Games" g ON g.game_id = p.game_id
           LEFT JOIN public.member m ON m.member_id = g.member_id
           LEFT JOIN public.snooker_table t ON t.table_id = g.table_id
           LEFT JOIN public."Staff" s ON s.staff_id = g.staff_id
           ORDER BY p.payment_date DESC, p.payment_id DESC
           LIMIT 6`
        ),
        query<{ today_revenue: string; all_time_revenue: string }>(
          `SELECT
             COALESCE(SUM(CASE WHEN payment_date = CURRENT_DATE THEN amount ELSE 0 END), 0) AS today_revenue,
             COALESCE(SUM(amount), 0) AS all_time_revenue
           FROM public."Payments"`
        ),
        query<{ cnt: string }>(
          `SELECT COUNT(*) AS cnt FROM public."Items" WHERE COALESCE(stock, 0) <= 5`
        ),
      ]);

    const activeByTable = new Map<number, ActiveGameSummary>();
    for (const row of activeGamesRows) {
      if (!activeByTable.has(row.table_id)) {
        activeByTable.set(row.table_id, {
          game_id: row.game_id,
          member_id: row.member_id,
          member_name: row.member_name || "Unknown Member",
          table_id: row.table_id,
          table_no: row.table_no,
          table_type: row.table_type,
          hourly_rate: toNumber(row.hourly_rate),
          staff_id: row.staff_id,
          staff_name: row.staff_name,
          start_time: new Date(row.start_time).toISOString(),
          end_time: row.end_time ? new Date(row.end_time).toISOString() : null,
          orders_total: toNumber(row.orders_total),
          orders_count: Number.parseInt(row.orders_count, 10) || 0,
        });
      }
    }

    const upcomingBookings: BookingRow[] = bookingsRows.map((b) => ({
      booking_id: b.booking_id,
      member_id: b.member_id,
      member_name: b.member_name || "Unknown Member",
      member_phone: b.member_phone,
      table_id: b.table_id,
      table_no: b.table_no,
      table_type: b.table_type,
      table_status: b.table_status,
      hourly_rate: toNumber(b.hourly_rate),
      booking_date: b.booking_date,
      start_time: b.start_time,
      end_time: b.end_time,
    }));

    const nextBookingByTable = new Map<number, BookingRow>();
    for (const b of upcomingBookings) {
      if (!nextBookingByTable.has(b.table_id)) {
        nextBookingByTable.set(b.table_id, b);
      }
    }

    const tables: FloorTableCard[] = tablesRows.map((t) => ({
      table_id: t.table_id,
      table_no: t.table_no,
      table_type: t.table_type,
      hourly_rate: toNumber(t.hourly_rate),
      status: t.status,
      active_game: activeByTable.get(t.table_id) ?? null,
      next_booking: nextBookingByTable.get(t.table_id) ?? null,
    }));

    const activeCount = tables.filter(
      (t) => t.status?.toLowerCase() === "occupied" || t.active_game !== null
    ).length;
    const availableCount = tables.filter(
      (t) => t.status?.toLowerCase() === "available" && t.active_game === null
    ).length;

    const recentPayments: PaymentRow[] = paymentsRows.map((p) => ({
      payment_id: p.payment_id,
      game_id: p.game_id,
      amount: toNumber(p.amount),
      method: p.method,
      payment_date: p.payment_date,
      member_name: p.member_name,
      table_no: p.table_no,
      table_type: p.table_type,
      staff_name: p.staff_name,
      start_time: p.start_time ? new Date(p.start_time).toISOString() : null,
      end_time: p.end_time ? new Date(p.end_time).toISOString() : null,
    }));

    const payload: DashboardPayload = {
      summary: {
        active_tables: activeCount,
        available_tables: availableCount,
        total_tables: tables.length,
        today_revenue: toNumber(revenueRows[0]?.today_revenue),
        all_time_revenue: toNumber(revenueRows[0]?.all_time_revenue),
        upcoming_bookings: upcomingBookings.length,
        low_stock_items: Number.parseInt(lowStockRows[0]?.cnt ?? "0", 10) || 0,
      },
      tables,
      recent_payments: recentPayments,
      upcoming_bookings_list: upcomingBookings.slice(0, 6),
    };

    return NextResponse.json(payload);
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
