import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, toNumber, withTransaction } from "@/lib/db";

const checkoutSchema = z.object({
  method: z.enum(["Cash", "Online"]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const gameId = Number.parseInt(id, 10);
    if (!Number.isFinite(gameId)) {
      return NextResponse.json({ error: "Invalid game ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payment method must be Cash or Online." },
        { status: 400 }
      );
    }

    const receipt = await withTransaction(async (client) => {
      const gameRes = await client.query<{
        game_id: number;
        table_id: number;
        hourly_rate: string;
        start_time: string;
        end_time: string | null;
      }>(
        `SELECT g.game_id, g.table_id, COALESCE(t.hourly_rate, 0) AS hourly_rate, g.start_time, g.end_time
         FROM public."Games" g
         LEFT JOIN public.snooker_table t ON t.table_id = g.table_id
         WHERE g.game_id = $1
         FOR UPDATE OF g`,
        [gameId]
      );

      if (gameRes.rows.length === 0) {
        throw Object.assign(new Error("Game not found."), { statusCode: 404 });
      }

      const game = gameRes.rows[0];
      if (game.end_time !== null) {
        throw Object.assign(
          new Error("This game has already been checked out."),
          { statusCode: 409 }
        );
      }

      const endedRes = await client.query<{ end_time: string }>(
        `UPDATE public."Games"
         SET end_time = NOW()
         WHERE game_id = $1
         RETURNING end_time`,
        [gameId]
      );

      const startMs = new Date(game.start_time).getTime();
      const endMs = new Date(endedRes.rows[0].end_time).getTime();
      const elapsedHours = Math.max(0, endMs - startMs) / 3_600_000;
      const hourlyRate = toNumber(game.hourly_rate);
      const tableCharge = Math.round(elapsedHours * hourlyRate);

      const ordersRes = await client.query<{ orders_total: string }>(
        `SELECT COALESCE(SUM(o.quantity * i.price), 0) AS orders_total
         FROM public."Orders" o
         INNER JOIN public."Items" i ON i.item_id = o.item_id
         WHERE o.game_id = $1`,
        [gameId]
      );

      const ordersTotal = toNumber(ordersRes.rows[0]?.orders_total);
      const grandTotal = tableCharge + ordersTotal;

      const paymentRes = await client.query<{
        payment_id: number;
        game_id: number;
        amount: string;
        method: string;
        payment_date: string;
      }>(
        `INSERT INTO public."Payments" (game_id, amount, method, payment_date)
         VALUES ($1, $2, $3, CURRENT_DATE)
         RETURNING
           payment_id,
           game_id,
           amount,
           method,
           TO_CHAR(payment_date, 'YYYY-MM-DD') AS payment_date`,
        [gameId, grandTotal, parsed.data.method]
      );

      await client.query(
        `UPDATE public.snooker_table SET status = 'Available' WHERE table_id = $1`,
        [game.table_id]
      );

      return {
        payment: {
          ...paymentRes.rows[0],
          amount: toNumber(paymentRes.rows[0].amount),
        },
        elapsed_hours: Number(elapsedHours.toFixed(2)),
        table_charge: tableCharge,
        orders_total: ordersTotal,
        grand_total: grandTotal,
        end_time: new Date(endedRes.rows[0].end_time).toISOString(),
      };
    });

    return NextResponse.json(receipt, { status: 200 });
  } catch (err) {
    const custom = err as { statusCode?: number; message?: string };
    if (custom?.statusCode) {
      return NextResponse.json({ error: custom.message }, { status: custom.statusCode });
    }
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
