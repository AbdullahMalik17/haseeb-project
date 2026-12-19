import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, query, toNumber } from "@/lib/db";

const updateItemSchema = z.object({
  item_name: z.string().trim().min(1).max(120).optional(),
  category: z.string().trim().max(80).optional().nullable(),
  price: z.coerce.number().nonnegative().optional(),
  stock: z.coerce.number().int().nonnegative().optional(),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const itemId = Number.parseInt(id, 10);
    if (!Number.isFinite(itemId)) {
      return NextResponse.json({ error: "Invalid item ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = updateItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid item data" },
        { status: 400 }
      );
    }

    const existing = await query<{
      item_id: number;
      item_name: string;
      category: string | null;
      price: string;
      stock: number;
    }>(`SELECT * FROM public."Items" WHERE item_id = $1`, [itemId]);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    const cur = existing[0];
    const rows = await query<{
      item_id: number;
      item_name: string;
      category: string | null;
      price: string;
      stock: number;
    }>(
      `UPDATE public."Items"
       SET item_name = $1, category = $2, price = $3, stock = $4
       WHERE item_id = $5
       RETURNING item_id, item_name, category, price, stock`,
      [
        parsed.data.item_name ?? cur.item_name,
        parsed.data.category !== undefined ? parsed.data.category : cur.category,
        parsed.data.price ?? toNumber(cur.price),
        parsed.data.stock ?? cur.stock,
        itemId,
      ]
    );

    return NextResponse.json({ ...rows[0], price: toNumber(rows[0].price) });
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
    const itemId = Number.parseInt(id, 10);
    if (!Number.isFinite(itemId)) {
      return NextResponse.json({ error: "Invalid item ID" }, { status: 400 });
    }

    const rows = await query<{ item_id: number }>(
      `DELETE FROM public."Items" WHERE item_id = $1 RETURNING item_id`,
      [itemId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, item_id: itemId });
  } catch (err) {
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
