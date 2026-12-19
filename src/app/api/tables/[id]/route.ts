import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, query, toNumber } from "@/lib/db";

const updateTableSchema = z.object({
  table_no: z.coerce.number().int().positive().optional(),
  table_type: z.string().trim().min(1).max(80).optional(),
  hourly_rate: z.coerce.number().nonnegative().optional(),
  status: z.enum(["Available", "Occupied"]).optional(),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const tableId = Number.parseInt(id, 10);
    if (!Number.isFinite(tableId)) {
      return NextResponse.json({ error: "Invalid table ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = updateTableSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid table data" },
        { status: 400 }
      );
    }

    const existing = await query<{
      table_id: number;
      table_no: number;
      table_type: string;
      hourly_rate: string;
      status: string;
    }>(`SELECT * FROM public.snooker_table WHERE table_id = $1`, [tableId]);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }

    const current = existing[0];
    const nextTableNo = parsed.data.table_no ?? current.table_no;
    const nextType = parsed.data.table_type ?? current.table_type;
    const nextRate = parsed.data.hourly_rate ?? toNumber(current.hourly_rate);
    const nextStatus = parsed.data.status ?? current.status;

    const updated = await query<{
      table_id: number;
      table_no: number;
      table_type: string;
      hourly_rate: string;
      status: string;
    }>(
      `UPDATE public.snooker_table
       SET table_no = $1, table_type = $2, hourly_rate = $3, status = $4
       WHERE table_id = $5
       RETURNING table_id, table_no, table_type, hourly_rate, status`,
      [nextTableNo, nextType, nextRate, nextStatus, tableId]
    );

    return NextResponse.json({
      ...updated[0],
      hourly_rate: toNumber(updated[0].hourly_rate),
    });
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
    const tableId = Number.parseInt(id, 10);
    if (!Number.isFinite(tableId)) {
      return NextResponse.json({ error: "Invalid table ID" }, { status: 400 });
    }

    const rows = await query<{ table_id: number }>(
      `DELETE FROM public.snooker_table WHERE table_id = $1 RETURNING table_id`,
      [tableId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, table_id: tableId });
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
