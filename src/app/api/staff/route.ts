import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, query, toNumber } from "@/lib/db";

export const dynamic = "force-dynamic";

const staffSchema = z.object({
  full_name: z.string().trim().min(1, "Full name is required").max(120),
  role: z.string().trim().min(1).max(80).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  salary: z.coerce.number().nonnegative().default(0),
});

export async function GET(req: NextRequest) {
  try {
    const search = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const hasSearch = search.length > 0;
    const pattern = `%${search}%`;

    const rows = await query<{
      staff_id: number;
      full_name: string;
      role: string | null;
      phone: string | null;
      salary: string;
      games_hosted: string;
    }>(
      `SELECT
         s.staff_id,
         s.full_name,
         s.role,
         s.phone,
         s.salary,
         (SELECT COUNT(*) FROM public."Games" g WHERE g.staff_id = s.staff_id) AS games_hosted
       FROM public."Staff" s
       ${hasSearch ? `WHERE s.full_name ILIKE $1 OR COALESCE(s.role, '') ILIKE $1 OR COALESCE(s.phone, '') ILIKE $1` : ""}
       ORDER BY s.staff_id ASC`,
      hasSearch ? [pattern] : []
    );

    return NextResponse.json(
      rows.map((r) => ({
        staff_id: r.staff_id,
        full_name: r.full_name,
        role: r.role,
        phone: r.phone,
        salary: toNumber(r.salary),
        games_hosted: Number.parseInt(r.games_hosted, 10) || 0,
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
    const parsed = staffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid staff data" },
        { status: 400 }
      );
    }

    const { full_name, role, phone, salary } = parsed.data;
    const rows = await query<{
      staff_id: number;
      full_name: string;
      role: string | null;
      phone: string | null;
      salary: string;
    }>(
      `INSERT INTO public."Staff" (full_name, role, phone, salary)
       VALUES ($1, $2, $3, $4)
       RETURNING staff_id, full_name, role, phone, salary`,
      [full_name, role || null, phone || null, salary]
    );

    return NextResponse.json(
      { ...rows[0], salary: toNumber(rows[0].salary) },
      { status: 201 }
    );
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
