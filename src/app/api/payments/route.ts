import { NextRequest, NextResponse } from "next/server";
import { extractDbErrorMessage, query, toNumber } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const method = req.nextUrl.searchParams.get("method")?.trim() ?? "all";
    const date = req.nextUrl.searchParams.get("date")?.trim() ?? "";

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (method && method !== "all") {
      params.push(method);
      conditions.push(`LOWER(COALESCE(p.method, '')) = LOWER($${params.length})`);
    }
    if (date) {
      params.push(date);
      conditions.push(`p.payment_date = $${params.length}::date`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const rows = await query<{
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
       ${whereClause}
       ORDER BY p.payment_date DESC, p.payment_id DESC`,
      params
    );

    const payments = rows.map((p) => ({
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

    const cashTotal = payments
      .filter((p) => p.method?.toLowerCase() === "cash")
      .reduce((s, p) => s + p.amount, 0);
    const onlineTotal = payments
      .filter((p) => p.method?.toLowerCase() === "online")
      .reduce((s, p) => s + p.amount, 0);

    return NextResponse.json({
      payments,
      summary: {
        total_revenue: cashTotal + onlineTotal,
        cash_total: cashTotal,
        online_total: onlineTotal,
        transaction_count: payments.length,
      },
    });
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
