import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, query, toNumber } from "@/lib/db";

export const dynamic = "force-dynamic";

const memberSchema = z.object({
  full_name: z.string().trim().min(1, "Full name is required").max(120),
  phone: z.string().trim().max(40).optional().nullable(),
  address: z.string().trim().max(255).optional().nullable(),
  join_date: z.string().trim().optional().nullable(),
});

export async function GET(req: NextRequest) {
  try {
    const search = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const hasSearch = search.length > 0;
    const pattern = `%${search}%`;

    const rows = await query<{
      member_id: number;
      full_name: string;
      phone: string | null;
      address: string | null;
      join_date: string | null;
      booking_count: string;
      game_count: string;
      total_spent: string;
    }>(
      `SELECT
         m.member_id,
         m.full_name,
         m.phone,
         m.address,
         TO_CHAR(m.join_date, 'YYYY-MM-DD') AS join_date,
         (SELECT COUNT(*) FROM public."Booking" b WHERE b.member_id = m.member_id) AS booking_count,
         (SELECT COUNT(*) FROM public."Games" g WHERE g.member_id = m.member_id) AS game_count,
         COALESCE(
           (SELECT SUM(p.amount)
            FROM public."Payments" p
            INNER JOIN public."Games" g ON g.game_id = p.game_id
            WHERE g.member_id = m.member_id),
           0
         ) AS total_spent
       FROM public.member m
       ${hasSearch ? `WHERE m.full_name ILIKE $1 OR COALESCE(m.phone, '') ILIKE $1 OR COALESCE(m.address, '') ILIKE $1` : ""}
       ORDER BY m.member_id DESC`,
      hasSearch ? [pattern] : []
    );

    return NextResponse.json(
      rows.map((r) => ({
        member_id: r.member_id,
        full_name: r.full_name,
        phone: r.phone,
        address: r.address,
        join_date: r.join_date,
        booking_count: Number.parseInt(r.booking_count, 10) || 0,
        game_count: Number.parseInt(r.game_count, 10) || 0,
        total_spent: toNumber(r.total_spent),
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
    const parsed = memberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid member data" },
        { status: 400 }
      );
    }

    const { full_name, phone, address, join_date } = parsed.data;
    const rows = await query<{
      member_id: number;
      full_name: string;
      phone: string | null;
      address: string | null;
      join_date: string | null;
    }>(
      `INSERT INTO public.member (full_name, phone, address, join_date)
       VALUES ($1, $2, $3, COALESCE($4::date, CURRENT_DATE))
       RETURNING member_id, full_name, phone, address, TO_CHAR(join_date, 'YYYY-MM-DD') AS join_date`,
      [full_name, phone || null, address || null, join_date || null]
    );

    return NextResponse.json(rows[0], { status: 201 });
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
