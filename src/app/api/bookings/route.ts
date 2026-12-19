import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, query, toNumber } from "@/lib/db";
import { toPgTimeTz } from "@/lib/format";

export const dynamic = "force-dynamic";

const bookingSchema = z.object({
  member_id: z.coerce.number().int().positive(),
  table_id: z.coerce.number().int().positive(),
  booking_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  start_time: z.string().min(4, "Start time is required"),
  end_time: z.string().min(4, "End time is required"),
});

export async function GET(req: NextRequest) {
  try {
    const date = req.nextUrl.searchParams.get("date")?.trim() ?? "";
    const tableId = req.nextUrl.searchParams.get("table_id")?.trim() ?? "";
    const search = req.nextUrl.searchParams.get("q")?.trim() ?? "";

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (date) {
      params.push(date);
      conditions.push(`b.booking_date = $${params.length}::date`);
    }
    if (tableId && tableId !== "all") {
      params.push(Number.parseInt(tableId, 10));
      conditions.push(`b.table_id = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`m.full_name ILIKE $${params.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const rows = await query<{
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
       ${whereClause}
       ORDER BY b.booking_date DESC, b.start_time ASC`,
      params
    );

    return NextResponse.json(
      rows.map((r) => ({
        ...r,
        hourly_rate: toNumber(r.hourly_rate),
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
    const parsed = bookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking data" },
        { status: 400 }
      );
    }

    const { member_id, table_id, booking_date } = parsed.data;
    const startTimeTz = toPgTimeTz(parsed.data.start_time);
    const endTimeTz = toPgTimeTz(parsed.data.end_time);

    const startWall = startTimeTz.slice(0, 8);
    const endWall = endTimeTz.slice(0, 8);
    if (endWall <= startWall) {
      return NextResponse.json(
        { error: "End time must be after start time." },
        { status: 400 }
      );
    }

    // Prevent overlapping bookings on the same table and date
    const conflicts = await query<{
      booking_id: number;
      start_time: string;
      end_time: string;
    }>(
      `SELECT booking_id, start_time::text, end_time::text
       FROM public."Booking"
       WHERE table_id = $1
         AND booking_date = $2::date
         AND start_time::time < $4::time
         AND end_time::time > $3::time`,
      [table_id, booking_date, startWall, endWall]
    );

    if (conflicts.length > 0) {
      return NextResponse.json(
        {
          error: `Table is already booked from ${conflicts[0].start_time.slice(0, 5)} to ${conflicts[0].end_time.slice(0, 5)} on ${booking_date}.`,
        },
        { status: 409 }
      );
    }

    const rows = await query<{
      booking_id: number;
      member_id: number;
      table_id: number;
      booking_date: string;
      start_time: string;
      end_time: string;
    }>(
      `INSERT INTO public."Booking" (member_id, table_id, booking_date, start_time, end_time)
       VALUES ($1, $2, $3::date, $4::timetz, $5::timetz)
       RETURNING
         booking_id,
         member_id,
         table_id,
         TO_CHAR(booking_date, 'YYYY-MM-DD') AS booking_date,
         start_time::text AS start_time,
         end_time::text AS end_time`,
      [member_id, table_id, booking_date, startTimeTz, endTimeTz]
    );

    return NextResponse.json(rows[0], { status: 201 });
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
