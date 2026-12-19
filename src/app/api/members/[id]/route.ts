import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, query, toNumber } from "@/lib/db";

export const dynamic = "force-dynamic";

const updateMemberSchema = z.object({
  full_name: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(40).optional().nullable(),
  address: z.string().trim().max(255).optional().nullable(),
  join_date: z.string().trim().optional().nullable(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const memberId = Number.parseInt(id, 10);
    if (!Number.isFinite(memberId)) {
      return NextResponse.json({ error: "Invalid member ID" }, { status: 400 });
    }

    const [memberRows, bookingRows, gameRows] = await Promise.all([
      query<{
        member_id: number;
        full_name: string;
        phone: string | null;
        address: string | null;
        join_date: string | null;
      }>(
        `SELECT member_id, full_name, phone, address, TO_CHAR(join_date, 'YYYY-MM-DD') AS join_date
         FROM public.member WHERE member_id = $1`,
        [memberId]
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
         WHERE b.member_id = $1
         ORDER BY b.booking_date DESC, b.start_time DESC`,
        [memberId]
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
           t.hourly_rate,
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
         WHERE g.member_id = $1
         ORDER BY g.start_time DESC`,
        [memberId]
      ),
    ]);

    if (memberRows.length === 0) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const totalSpent = gameRows.reduce(
      (sum, g) => sum + toNumber(g.payment_amount),
      0
    );

    return NextResponse.json({
      member: memberRows[0],
      bookings: bookingRows.map((b) => ({
        ...b,
        hourly_rate: toNumber(b.hourly_rate),
      })),
      games: gameRows.map((g) => ({
        ...g,
        hourly_rate: toNumber(g.hourly_rate),
        orders_total: toNumber(g.orders_total),
        payment_amount: g.payment_amount !== null ? toNumber(g.payment_amount) : null,
        start_time: new Date(g.start_time).toISOString(),
        end_time: g.end_time ? new Date(g.end_time).toISOString() : null,
      })),
      total_spent: totalSpent,
    });
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const memberId = Number.parseInt(id, 10);
    if (!Number.isFinite(memberId)) {
      return NextResponse.json({ error: "Invalid member ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = updateMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid member data" },
        { status: 400 }
      );
    }

    const existing = await query<{
      member_id: number;
      full_name: string;
      phone: string | null;
      address: string | null;
      join_date: string | null;
    }>(
      `SELECT member_id, full_name, phone, address, TO_CHAR(join_date, 'YYYY-MM-DD') AS join_date
       FROM public.member WHERE member_id = $1`,
      [memberId]
    );
    if (existing.length === 0) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const cur = existing[0];
    const rows = await query<{
      member_id: number;
      full_name: string;
      phone: string | null;
      address: string | null;
      join_date: string | null;
    }>(
      `UPDATE public.member
       SET full_name = $1, phone = $2, address = $3, join_date = COALESCE($4::date, join_date)
       WHERE member_id = $5
       RETURNING member_id, full_name, phone, address, TO_CHAR(join_date, 'YYYY-MM-DD') AS join_date`,
      [
        parsed.data.full_name ?? cur.full_name,
        parsed.data.phone !== undefined ? parsed.data.phone : cur.phone,
        parsed.data.address !== undefined ? parsed.data.address : cur.address,
        parsed.data.join_date !== undefined ? parsed.data.join_date : cur.join_date,
        memberId,
      ]
    );

    return NextResponse.json(rows[0]);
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
    const memberId = Number.parseInt(id, 10);
    if (!Number.isFinite(memberId)) {
      return NextResponse.json({ error: "Invalid member ID" }, { status: 400 });
    }

    const rows = await query<{ member_id: number }>(
      `DELETE FROM public.member WHERE member_id = $1 RETURNING member_id`,
      [memberId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, member_id: memberId });
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
