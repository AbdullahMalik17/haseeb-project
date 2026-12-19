import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, query, toNumber, withTransaction } from "@/lib/db";

export const dynamic = "force-dynamic";

const startGameSchema = z.object({
  member_id: z.coerce.number().int().positive(),
  table_id: z.coerce.number().int().positive(),
  staff_id: z.coerce.number().int().positive(),
});

export async function GET(req: NextRequest) {
  try {
    const statusFilter = req.nextUrl.searchParams.get("status") ?? "all";
    const whereClause =
      statusFilter === "active"
        ? "WHERE g.end_time IS NULL"
        : statusFilter === "completed"
          ? "WHERE g.end_time IS NOT NULL"
          : "";

    const rows = await query<{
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
      orders_total: string;
      payment_id: number | null;
      payment_amount: string | null;
      payment_method: string | null;
      payment_date: string | null;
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
         g.end_time,
         COALESCE(
           (SELECT SUM(o.quantity * i.price)
            FROM public."Orders" o
            INNER JOIN public."Items" i ON i.item_id = o.item_id
            WHERE o.game_id = g.game_id),
           0
         ) AS orders_total,
         p.payment_id,
         p.amount AS payment_amount,
         p.method AS payment_method,
         TO_CHAR(p.payment_date, 'YYYY-MM-DD') AS payment_date
       FROM public."Games" g
       LEFT JOIN public.member m ON m.member_id = g.member_id
       LEFT JOIN public.snooker_table t ON t.table_id = g.table_id
       LEFT JOIN public."Staff" s ON s.staff_id = g.staff_id
       LEFT JOIN public."Payments" p ON p.game_id = g.game_id
       ${whereClause}
       ORDER BY g.start_time DESC, g.game_id DESC
       LIMIT 150`
    );

    return NextResponse.json(
      rows.map((g) => ({
        ...g,
        hourly_rate: toNumber(g.hourly_rate),
        orders_total: toNumber(g.orders_total),
        payment_amount: g.payment_amount !== null ? toNumber(g.payment_amount) : null,
        start_time: new Date(g.start_time).toISOString(),
        end_time: g.end_time ? new Date(g.end_time).toISOString() : null,
      }))
    );
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = startGameSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid game start payload" },
        { status: 400 }
      );
    }

    const { member_id, table_id, staff_id } = parsed.data;

    const game = await withTransaction(async (client) => {
      const tableCheck = await client.query<{
        table_id: number;
        table_no: number;
        status: string;
      }>(
        `SELECT table_id, table_no, status
         FROM public.snooker_table
         WHERE table_id = $1
         FOR UPDATE`,
        [table_id]
      );

      if (tableCheck.rows.length === 0) {
        throw Object.assign(new Error("Selected table not found."), { statusCode: 404 });
      }

      const activeGameCheck = await client.query<{ game_id: number }>(
        `SELECT game_id FROM public."Games" WHERE table_id = $1 AND end_time IS NULL`,
        [table_id]
      );

      if (activeGameCheck.rows.length > 0) {
        throw Object.assign(
          new Error(`Table ${tableCheck.rows[0].table_no} already has an active game.`),
          { statusCode: 409 }
        );
      }

      const gameRes = await client.query<{
        game_id: number;
        member_id: number;
        table_id: number;
        staff_id: number;
        start_time: string;
      }>(
        `INSERT INTO public."Games" (member_id, table_id, staff_id, start_time)
         VALUES ($1, $2, $3, NOW())
         RETURNING game_id, member_id, table_id, staff_id, start_time`,
        [member_id, table_id, staff_id]
      );

      await client.query(
        `UPDATE public.snooker_table SET status = 'Occupied' WHERE table_id = $1`,
        [table_id]
      );

      return gameRes.rows[0];
    });

    return NextResponse.json(
      {
        ...game,
        start_time: new Date(game.start_time).toISOString(),
      },
      { status: 201 }
    );
  } catch (err) {
    const custom = err as { statusCode?: number; message?: string };
    if (custom?.statusCode) {
      return NextResponse.json({ error: custom.message }, { status: custom.statusCode });
    }
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
