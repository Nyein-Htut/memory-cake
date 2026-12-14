import { sql } from "@/lib/db";
import { pushToAdmins } from "@/lib/push";
import { sendToReporting } from "@/lib/reporting";

const fail = (status, error) => ({ ok: false, status, error });

// source: "web" (order form) or "ai_chat" (the chat assistant)
export async function createOrder(input, source = "web") {
  const {
    photoId, folderId, photoUrl, folderName,
    sizeLabel, sizePrice, flavor, filling1, filling2, quantity,
    deliveryDate, deliveryTime, township, deliveryPlace, remark,
  } = input;

  const wechatName = String(input.wechatName || "").trim();
  const phone = String(input.phone || "").trim();

  if (!wechatName || !sizeLabel || !deliveryPlace || !phone) {
    return fail(400, "缺少必填信息");
  }
  if (!township) {
    return fail(400, "请选择配送区域");
  }

  const cleanQuantity =
    Number.isFinite(Number(quantity)) && Number(quantity) > 0
      ? Math.floor(Number(quantity))
      : 1;

  // Re-check the folder's minimum server-side — never trust the client alone.
  let folder = null;
  if (folderId) {
    const folderRows = await sql`
      SELECT order_form_type, dessert_min_quantity, dessert_options FROM folders WHERE id = ${folderId}
    `;
    folder = folderRows[0] || null;
    if (folder?.order_form_type === "dessert") {
      const minQty = folder.dessert_min_quantity || 6;
      if (cleanQuantity < minQty) {
        return fail(400, `此甜品最少需要订购 ${minQty} 份，请修改数量后重新提交`);
      }
    }
  }

  // Delivery fee + item price come from the database, not the browser.
  const optionRows = await sql`SELECT sizes, townships FROM order_options WHERE id = 1`;
  const savedTownships = optionRows[0]?.townships || [];
  const matchedTownship = savedTownships.find((t) => t.label === township);

  if (!matchedTownship) {
    return fail(400, "该区域暂不支持配送，请选择可配送的区域");
  }

  const deliveryFee = Math.max(0, Number(matchedTownship.fee) || 0);

  const priceList =
    folder?.order_form_type === "dessert" ? folder.dessert_options || [] : optionRows[0]?.sizes || [];
  const listedItem = priceList.find((o) => o.label === sizeLabel);
  const unitPrice = listedItem ? Number(listedItem.price) || 0 : Number(sizePrice) || 0;
  const totalPrice = unitPrice * cleanQuantity + deliveryFee;

  // No schema change: orders from the assistant are marked in the existing remark field.
  const finalRemark =
    source === "ai_chat" ? `🤖 AI 下单${remark ? " · " + remark : ""}` : remark || null;

  const rows = await sql`
    INSERT INTO orders (
      photo_id, folder_id, photo_url, folder_name, wechat_name,
      size_label, size_price, flavor, filling1, filling2, quantity,
      delivery_date, delivery_time, township, delivery_place, phone, remark,
      delivery_fee, total_price
    ) VALUES (
      ${photoId || null}, ${folderId || null}, ${photoUrl || null}, ${folderName || null}, ${wechatName},
      ${sizeLabel}, ${unitPrice || null}, ${flavor || null}, ${filling1 || null}, ${filling2 || null}, ${cleanQuantity},
      ${deliveryDate || null}, ${deliveryTime || null}, ${matchedTownship.label}, ${deliveryPlace}, ${phone}, ${finalRemark},
      ${deliveryFee}, ${totalPrice}
    )
    RETURNING *
  `;

  const order = rows[0];

  // Must be awaited — on Vercel the function stops once the response is sent.
  await pushToAdmins({
    title: source === "ai_chat" ? "🤖 新订单（AI）" : "🎂 新订单",
    body: `${wechatName} · ${sizeLabel}${cleanQuantity > 1 ? ` × ${cleanQuantity}` : ""} · ${matchedTownship.label} · MMK ${totalPrice.toLocaleString("en-US")}${
      deliveryDate ? ` · ${deliveryDate}` : ""
    }`,
    url: "/admin/orders",
    tag: `order-${order.id}`,
  });

  await sendToReporting(order, source);

  return { ok: true, order };
}
