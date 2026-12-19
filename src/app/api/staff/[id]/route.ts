import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, query, toNumber } from "@/lib/db";

const updateStaffSchema = z.object({
  full_name: z.string().trim().min(1).max(120).optional(),
  role: z.string().trim().max(80).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  salary: z.coerce.number().nonnegative().optional(),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const staffId = Number.parseInt(id, 10);
    if (!Number.isFinite(staffId)) {
      return NextResponse.json({ error: "Invalid staff ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = updateStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid staff data" },
        { status: 400 }
      );
    }

    const existing = await query<{
      staff_id: number;
      full_name: string;
      role: string | null;
      phone: string | null;
      salary: string;
    }>(`SELECT * FROM public."Staff" WHERE staff_id = $1`, [staffId]);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
    }

    const cur = existing[0];
    const rows = await query<{
      staff_id: number;
      full_name: string;
      role: string | null;
      phone: string | null;
      salary: string;
    }>(
      `UPDATE public."Staff"
       SET full_name = $1, role = $2, phone = $3, salary = $4
       WHERE staff_id = $5
       RETURNING staff_id, full_name, role, phone, salary`,
      [
        parsed.data.full_name ?? cur.full_name,
        parsed.data.role !== undefined ? parsed.data.role : cur.role,
        parsed.data.phone !== undefined ? parsed.data.phone : cur.phone,
        parsed.data.salary ?? toNumber(cur.salary),
        staffId,
      ]
    );

    return NextResponse.json({ ...rows[0], salary: toNumber(rows[0].salary) });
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
    const staffId = Number.parseInt(id, 10);
    if (!Number.isFinite(staffId)) {
      return NextResponse.json({ error: "Invalid staff ID" }, { status: 400 });
    }

    const rows = await query<{ staff_id: number }>(
      `DELETE FROM public."Staff" WHERE staff_id = $1 RETURNING staff_id`,
      [staffId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, staff_id: staffId });
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
