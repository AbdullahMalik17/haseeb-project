import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractDbErrorMessage, toNumber, withTransaction } from "@/lib/db";

const addOrderSchema = z.object({
  item_id: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().positive("Quantity must be at least 1"),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const gameId = Number.parseInt(id, 10);
    if (!Number.isFinite(gameId)) {
      return NextResponse.json({ error: "Invalid game ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = addOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order data" },
        { status: 400 }
      );
    }

    const { item_id, quantity } = parsed.data;

    const result = await withTransaction(async (client) => {
      const gameRes = await client.query<{ game_id: number; end_time: string | null }>(
        `SELECT game_id, end_time FROM public."Games" WHERE game_id = $1`,
        [gameId]
      );
      if (gameRes.rows.length === 0) {
        throw Object.assign(new Error("Game not found."), { statusCode: 404 });
      }
      if (gameRes.rows[0].end_time !== null) {
        throw Object.assign(
          new Error("Cannot add orders to a completed game."),
          { statusCode: 409 }
        );
      }

      // Lock the item row to prevent race-condition overselling
      const itemRes = await client.query<{
        item_id: number;
        item_name: string;
        price: string;
        stock: number;
      }>(
        `SELECT item_id, item_name, price, stock
         FROM public."Items"
         WHERE item_id = $1
         FOR UPDATE`,
        [item_id]
      );

      if (itemRes.rows.length === 0) {
        throw Object.assign(new Error("Cafe item not found."), { statusCode: 404 });
      }

      const item = itemRes.rows[0];
      if (item.stock < quantity) {
        throw Object.assign(
          new Error(
            `Insufficient stock for ${item.item_name}. Only ${item.stock} remaining.`
          ),
          { statusCode: 409 }
        );
      }

      const orderRes = await client.query<{
        order_id: number;
        game_id: number;
        item_id: number;
        quantity: number;
        order_time: string;
      }>(
        `INSERT INTO public."Orders" (game_id, item_id, quantity, order_time)
         VALUES ($1, $2, $3, NOW())
         RETURNING order_id, game_id, item_id, quantity, order_time`,
        [gameId, item_id, quantity]
      );

      const updatedItem = await client.query<{ stock: number }>(
        `UPDATE public."Items"
         SET stock = stock - $1
         WHERE item_id = $2
         RETURNING stock`,
        [quantity, item_id]
      );

      return {
        ...orderRes.rows[0],
        item_name: item.item_name,
        unit_price: toNumber(item.price),
        line_total: toNumber(item.price) * quantity,
        remaining_stock: updatedItem.rows[0].stock,
        order_time: new Date(orderRes.rows[0].order_time).toISOString(),
      };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const custom = err as { statusCode?: number; message?: string };
    if (custom?.statusCode) {
      return NextResponse.json({ error: custom.message }, { status: custom.statusCode });
    }
    const { message, status } = extractDbErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
