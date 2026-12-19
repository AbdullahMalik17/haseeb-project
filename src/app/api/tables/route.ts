import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, query, toNumber } from "@/lib/db";

export const dynamic = "force-dynamic";

const tableSchema = z.object({
  table_no: z.coerce.number().int().positive(),
  table_type: z.string().trim().min(1).max(80),
  hourly_rate: z.coerce.number().nonnegative(),
  status: z.enum(["Available", "Occupied"]).default("Available"),
});

export async function GET() {
  try {
    const rows = await query<{
      table_id: number;
      table_no: number;
      table_type: string;
      hourly_rate: string;
      status: string;
    }>(
      `SELECT table_id, table_no, table_type, hourly_rate, status
       FROM public.snooker_table
       ORDER BY table_no ASC, table_id ASC`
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
    const parsed = tableSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid table data" },
        { status: 400 }
      );
    }

    const { table_no, table_type, hourly_rate, status } = parsed.data;
    const rows = await query<{
      table_id: number;
      table_no: number;
      table_type: string;
      hourly_rate: string;
      status: string;
    }>(
      `INSERT INTO public.snooker_table (table_no, table_type, hourly_rate, status)
       VALUES ($1, $2, $3, $4)
       RETURNING table_id, table_no, table_type, hourly_rate, status`,
      [table_no, table_type, hourly_rate, status]
    );

    return NextResponse.json(
      { ...rows[0], hourly_rate: toNumber(rows[0].hourly_rate) },
      { status: 201 }
    );
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
