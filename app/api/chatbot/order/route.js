
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { createOrder } from "@/lib/createOrder";
import {
  MIN_LEAD_HOURS,
} from "@/lib/chatbot/config";
import {
  deliveryInstant,
  earliestInstant,
  formatYangon,
} from "@/lib/chatbot/time";

export const dynamic = "force-dynamic";

const PHONE_RE = /^\+?[0-9][0-9\s-]{6,17}$/;

// Best-effort limiter: 6 orders per 10 minutes per IP.
const hits = new Map();

function limited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(
    (t) => now - t < 10 * 60 * 1000
  );

  recent.push(now);
  hits.set(ip, recent);

  if (hits.size > 5000) hits.clear();

  return recent.length > 6;
}

const bad = (error, extra = {}) =>
  NextResponse.json(
    { error, ...extra },
    { status: 400 }
  );

export async function POST(request) {
  try {
    const ip = (
      request.headers.get("x-forwarded-for") || "unknown"
    )
      .split(",")[0]
      .trim();

    if (limited(ip)) {
      return NextResponse.json(
        { error: "Too many orders, please wait a moment." },
        { status: 429 }
      );
    }

    const b = await request.json().catch(() => ({}));

    const photoUrl = String(b.photoUrl || "");
    const cloud = process.env.CLOUDINARY_CLOUD_NAME;

    if (
      !cloud ||
      !photoUrl.startsWith(
        `https://res.cloudinary.com/${cloud}/`
      )
    ) {
      return bad("Invalid cake picture");
    }

    const phone = String(b.phone || "").trim();

    if (!PHONE_RE.test(phone)) {
      return bad("Invalid phone number");
    }

    const wechatName = String(b.wechatName || "")
      .trim()
      .slice(0, 80);

    const deliveryPlace = String(b.deliveryPlace || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 300);

    if (!wechatName || !deliveryPlace) {
      return bad("Missing details");
    }

    const date = String(b.deliveryDate || "");
    const time = String(b.deliveryTime || "");

    const when =
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      /^\d{2}:\d{2}$/.test(time)
        ? deliveryInstant(date, time)
        : null;

    if (!when) {
      return bad("Invalid delivery date or time");
    }

    if (
      when.getTime() <
      Date.now() + MIN_LEAD_HOURS * 60 * 60 * 1000
    ) {
      return bad(
        `Orders need at least ${MIN_LEAD_HOURS} hours' notice`,
        {
          code: "too_soon",
          earliest: formatYangon(earliestInstant()),
        }
      );
    }

    const optRows = await sql`
      SELECT sizes, flavors, fillings, townships
      FROM order_options
      WHERE id = 1
    `;

    const o = optRows[0] || {};

    const has = (list, label) =>
      (list || []).some((x) => x.label === label);

    if (!has(o.sizes, b.sizeLabel)) {
      return bad("Invalid size");
    }

    if (
      (o.flavors || []).length &&
      !has(o.flavors, b.flavor)
    ) {
      return bad("Invalid flavour");
    }

    if (
      (o.fillings || []).length &&
      (
        !has(o.fillings, b.filling1) ||
        !has(o.fillings, b.filling2)
      )
    ) {
      return bad("Invalid filling");
    }

    if (!has(o.townships, b.township)) {
      return bad("Invalid township");
    }

    // Every intentional submission creates its own order.
    // The frontend prevents accidental double-click submissions.
    const result = await createOrder(
      {
        photoId: null,
        folderId: null,
        photoUrl,
        folderName: null,
        wechatName,
        sizeLabel: b.sizeLabel,
        flavor: b.flavor || "",
        filling1: b.filling1 || "",
        filling2: b.filling2 || "",
        quantity: 1,
        deliveryDate: date,
        deliveryTime: time,
        township: b.township,
        deliveryPlace,
        phone,
        remark: "",
      },
      "ai_chat"
    );

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    const order = result.order;

    return NextResponse.json(
      {
        order: {
          id: order.id,
          itemPrice: Number(order.size_price) || 0,
          deliveryFee: Number(order.delivery_fee) || 0,
          total: Number(order.total_price) || 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Chatbot order error:", error);

    return NextResponse.json(
      { error: "Could not create the order." },
      { status: 500 }
    );
  }
}
