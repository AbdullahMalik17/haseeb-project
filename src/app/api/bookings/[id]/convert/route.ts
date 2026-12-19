import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, withTransaction } from "@/lib/db";

const convertSchema = z.object({
  staff_id: z.coerce.number().int().positive(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bookingId = Number.parseInt(id, 10);
    if (!Number.isFinite(bookingId)) {
      return NextResponse.json({ error: "Invalid booking ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = convertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please select an assigned staff member." },
        { status: 400 }
      );
    }

    const game = await withTransaction(async (client) => {
      const bookingRes = await client.query<{
        booking_id: number;
        member_id: number;
        table_id: number;
      }>(
        `SELECT booking_id, member_id, table_id
         FROM public."Booking"
         WHERE booking_id = $1`,
        [bookingId]
      );

      if (bookingRes.rows.length === 0) {
        throw Object.assign(new Error("Booking not found."), { statusCode: 404 });
      }

      const booking = bookingRes.rows[0];

      const activeCheck = await client.query<{ game_id: number }>(
        `SELECT game_id FROM public."Games" WHERE table_id = $1 AND end_time IS NULL`,
        [booking.table_id]
      );
      if (activeCheck.rows.length > 0) {
        throw Object.assign(
          new Error("This table already has an active game running."),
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
        [booking.member_id, booking.table_id, parsed.data.staff_id]
      );

      await client.query(
        `UPDATE public.snooker_table SET status = 'Occupied' WHERE table_id = $1`,
        [booking.table_id]
      );

      return gameRes.rows[0];
    });

    return NextResponse.json(game, { status: 201 });
  } catch (err) {
    const custom = err as { statusCode?: number; message?: string };
    if (custom?.statusCode) {
      return NextResponse.json({ error: custom.message }, { status: custom.statusCode });
    }
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
