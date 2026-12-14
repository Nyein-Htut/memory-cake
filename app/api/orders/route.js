import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { isAdminAuthed } from "@/lib/require-auth";
import { createOrder } from "@/lib/createOrder";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const body = await request.json();
  const result = await createOrder(body, "web");

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ order: result.order }, { status: 201 });
}

export async function GET(request) {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");

  const orders = status
    ? await sql`SELECT * FROM orders WHERE status = ${status} ORDER BY created_at DESC`
    : await sql`SELECT * FROM orders ORDER BY created_at DESC`;

  if (!status || status === "new") {
    await sql`
      UPDATE orders SET seen_by_admin = TRUE
      WHERE status = 'new' AND seen_by_admin = FALSE
    `;
  }

  return NextResponse.json({ orders });
}
