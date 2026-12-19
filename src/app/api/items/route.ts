import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, query, toNumber } from "@/lib/db";

export const dynamic = "force-dynamic";

const itemSchema = z.object({
  item_name: z.string().trim().min(1, "Item name is required").max(120),
  category: z.string().trim().max(80).optional().nullable(),
  price: z.coerce.number().nonnegative(),
  stock: z.coerce.number().int().nonnegative(),
});

export async function GET(req: NextRequest) {
  try {
    const search = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const category = req.nextUrl.searchParams.get("category")?.trim() ?? "";

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`item_name ILIKE $${params.length}`);
    }
    if (category && category !== "all") {
      params.push(category);
      conditions.push(`LOWER(COALESCE(category, '')) = LOWER($${params.length})`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const rows = await query<{
      item_id: number;
      item_name: string;
      category: string | null;
      price: string;
      stock: number;
    }>(
      `SELECT item_id, item_name, category, price, stock
       FROM public."Items"
       ${whereClause}
       ORDER BY category ASC NULLS LAST, item_name ASC`,
      params
    );

    return NextResponse.json(
      rows.map((r) => ({
        ...r,
        price: toNumber(r.price),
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
    const parsed = itemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid item data" },
        { status: 400 }
      );
    }

    const { item_name, category, price, stock } = parsed.data;
    const rows = await query<{
      item_id: number;
      item_name: string;
      category: string | null;
      price: string;
      stock: number;
    }>(
      `INSERT INTO public."Items" (item_name, category, price, stock)
       VALUES ($1, $2, $3, $4)
       RETURNING item_id, item_name, category, price, stock`,
      [item_name, category || "General", price, stock]
    );

    return NextResponse.json(
      { ...rows[0], price: toNumber(rows[0].price) },
      { status: 201 }
    );
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
