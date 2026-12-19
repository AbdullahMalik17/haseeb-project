import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, query } from "@/lib/db";
import { toPgTimeTz } from "@/lib/format";

const updateBookingSchema = z.object({
  member_id: z.coerce.number().int().positive().optional(),
  table_id: z.coerce.number().int().positive().optional(),
  booking_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional(),
  start_time: z.string().min(4).optional(),
  end_time: z.string().min(4).optional(),
});

export async function PUT(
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
    const parsed = updateBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking data" },
        { status: 400 }
      );
    }

    const existing = await query<{
      booking_id: number;
      member_id: number;
      table_id: number;
      booking_date: string;
      start_time: string;
      end_time: string;
    }>(
      `SELECT
         booking_id,
         member_id,
         table_id,
         TO_CHAR(booking_date, 'YYYY-MM-DD') AS booking_date,
         start_time::text AS start_time,
         end_time::text AS end_time
       FROM public."Booking"
       WHERE booking_id = $1`,
      [bookingId]
    );

    if (existing.length === 0) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const cur = existing[0];
    const nextMemberId = parsed.data.member_id ?? cur.member_id;
    const nextTableId = parsed.data.table_id ?? cur.table_id;
    const nextDate = parsed.data.booking_date ?? cur.booking_date;
    const nextStart = parsed.data.start_time
      ? toPgTimeTz(parsed.data.start_time)
      : cur.start_time;
    const nextEnd = parsed.data.end_time
      ? toPgTimeTz(parsed.data.end_time)
      : cur.end_time;

    const startWall = nextStart.slice(0, 8);
    const endWall = nextEnd.slice(0, 8);
    if (endWall <= startWall) {
      return NextResponse.json(
        { error: "End time must be after start time." },
        { status: 400 }
      );
    }

    const conflicts = await query<{
      booking_id: number;
      start_time: string;
      end_time: string;
    }>(
      `SELECT booking_id, start_time::text, end_time::text
       FROM public."Booking"
       WHERE table_id = $1
         AND booking_date = $2::date
         AND booking_id <> $5
         AND start_time::time < $4::time
         AND end_time::time > $3::time`,
      [nextTableId, nextDate, startWall, endWall, bookingId]
    );

    if (conflicts.length > 0) {
      return NextResponse.json(
        {
          error: `Table is already booked from ${conflicts[0].start_time.slice(0, 5)} to ${conflicts[0].end_time.slice(0, 5)} on ${nextDate}.`,
        },
        { status: 409 }
      );
    }

    const updated = await query<{
      booking_id: number;
      member_id: number;
      table_id: number;
      booking_date: string;
      start_time: string;
      end_time: string;
    }>(
      `UPDATE public."Booking"
       SET member_id = $1,
           table_id = $2,
           booking_date = $3::date,
           start_time = $4::timetz,
           end_time = $5::timetz
       WHERE booking_id = $6
       RETURNING
         booking_id,
         member_id,
         table_id,
         TO_CHAR(booking_date, 'YYYY-MM-DD') AS booking_date,
         start_time::text AS start_time,
         end_time::text AS end_time`,
      [nextMemberId, nextTableId, nextDate, nextStart, nextEnd, bookingId]
    );

    return NextResponse.json(updated[0]);
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bookingId = Number.parseInt(id, 10);
    if (!Number.isFinite(bookingId)) {
      return NextResponse.json({ error: "Invalid booking ID" }, { status: 400 });
    }

    const rows = await query<{ booking_id: number }>(
      `DELETE FROM public."Booking" WHERE booking_id = $1 RETURNING booking_id`,
      [bookingId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, booking_id: bookingId });
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
