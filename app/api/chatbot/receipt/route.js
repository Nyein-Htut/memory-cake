
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { pushToAdmins } from "@/lib/push";

export const dynamic = "force-dynamic";

const hits = new Map();

function limited(ip) {
  const now = Date.now();

  const recent = (hits.get(ip) || []).filter(
    (t) => now - t < 10 * 60 * 1000
  );

  recent.push(now);
  hits.set(ip, recent);

  if (hits.size > 5000) hits.clear();

  return recent.length > 10;
}

export async function POST(request) {
  try {
    const ip = (
      request.headers.get("x-forwarded-for") || "unknown"
    )
      .split(",")[0]
      .trim();

    if (limited(ip)) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      );
    }

    const {
      orderId,
      phone,
      imageUrl,
    } = await request.json().catch(() => ({}));

    const id = Number(orderId);
    const cleanPhone = String(phone || "").trim();
    const url = String(imageUrl || "");
    const cloud = process.env.CLOUDINARY_CLOUD_NAME;

    if (
      !id ||
      !cleanPhone ||
      !cloud ||
      !url.startsWith(
        `https://res.cloudinary.com/${cloud}/`
      )
    ) {
      return NextResponse.json(
        { error: "Invalid request" },
        { status: 400 }
      );
    }

    const rows = await sql`
      SELECT id, phone, wechat_name
      FROM orders
      WHERE id = ${id}
    `;

    const order = rows[0];

    if (!order || order.phone !== cleanPhone) {
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    await sql`
      INSERT INTO order_messages (
        order_id,
        sender,
        message,
        attachment_url,
        attachment_type,
        read_by_admin,
        read_by_customer
      )
      VALUES (
        ${id},
        'customer',
        ${"🧾 付款截图 / Payment receipt"},
        ${url},
        'image',
        FALSE,
        TRUE
      )
    `;

    await pushToAdmins({
      title: `🧾 收到付款截图 · 订单 #${id}`,
      body: `${order.wechat_name || cleanPhone} 已发送付款截图，请核对后确认订单`,
      url: "/admin/orders",
      tag: `receipt-${id}`,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Chatbot receipt error:", error);

    return NextResponse.json(
      { error: "Could not submit receipt" },
      { status: 500 }
    );
  }
}
