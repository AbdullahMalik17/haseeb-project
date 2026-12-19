import { NextRequest, NextResponse } from "next/server";
import { extractDbErrorMessage, query, toNumber } from "@/lib/db";
import { calculateTableCharge } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const gameId = Number.parseInt(id, 10);
    if (!Number.isFinite(gameId)) {
      return NextResponse.json({ error: "Invalid game ID" }, { status: 400 });
    }

    const [gameRows, orderRows] = await Promise.all([
      query<{
        game_id: number;
        member_id: number | null;
        member_name: string | null;
        table_id: number | null;
        table_no: number | null;
        table_type: string | null;
        hourly_rate: string;
        staff_id: number | null;
        staff_name: string | null;
        start_time: string;
        end_time: string | null;
      }>(
        `SELECT
           g.game_id,
           g.member_id,
           m.full_name AS member_name,
           g.table_id,
           t.table_no,
           t.table_type,
           COALESCE(t.hourly_rate, 0) AS hourly_rate,
           g.staff_id,
           s.full_name AS staff_name,
           g.start_time,
           g.end_time
         FROM public."Games" g
         LEFT JOIN public.member m ON m.member_id = g.member_id
         LEFT JOIN public.snooker_table t ON t.table_id = g.table_id
         LEFT JOIN public."Staff" s ON s.staff_id = g.staff_id
         WHERE g.game_id = $1`,
        [gameId]
      ),
      query<{
        order_id: number;
        game_id: number;
        item_id: number;
        item_name: string;
        category: string | null;
        unit_price: string;
        quantity: number;
        line_total: string;
        order_time: string;
      }>(
        `SELECT
           o.order_id,
           o.game_id,
           o.item_id,
           i.item_name,
           i.category,
           i.price AS unit_price,
           o.quantity,
           (o.quantity * i.price) AS line_total,
           o.order_time
         FROM public."Orders" o
         INNER JOIN public."Items" i ON i.item_id = o.item_id
         WHERE o.game_id = $1
         ORDER BY o.order_time ASC, o.order_id ASC`,
        [gameId]
      ),
    ]);

    if (gameRows.length === 0) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    const g = gameRows[0];
    const hourlyRate = toNumber(g.hourly_rate);
    const startIso = new Date(g.start_time).toISOString();
    const endIso = g.end_time ? new Date(g.end_time).toISOString() : null;
    const { elapsedMs, elapsedHours, tableCharge } = calculateTableCharge(
      startIso,
      endIso,
      hourlyRate
    );

    const orders = orderRows.map((o) => ({
      order_id: o.order_id,
      game_id: o.game_id,
      item_id: o.item_id,
      item_name: o.item_name,
      category: o.category,
      unit_price: toNumber(o.unit_price),
      quantity: o.quantity,
      line_total: toNumber(o.line_total),
      order_time: new Date(o.order_time).toISOString(),
    }));

    const ordersTotal = orders.reduce((sum, o) => sum + o.line_total, 0);

    return NextResponse.json({
      game_id: g.game_id,
      member_id: g.member_id,
      member_name: g.member_name || "Unknown Member",
      table_id: g.table_id,
      table_no: g.table_no ?? 0,
      table_type: g.table_type ?? "Standard",
      hourly_rate: hourlyRate,
      staff_id: g.staff_id,
      staff_name: g.staff_name,
      start_time: startIso,
      end_time: endIso,
      elapsed_minutes: Math.max(0, Math.round(elapsedMs / 60_000)),
      elapsed_hours: Number(elapsedHours.toFixed(2)),
      table_charge: tableCharge,
      orders,
      orders_total: ordersTotal,
      grand_total: tableCharge + ordersTotal,
    });
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
