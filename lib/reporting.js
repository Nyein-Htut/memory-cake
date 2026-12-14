// Best-effort push of an order to the reporting site. Never throws, because a
// reporting hiccup must never break a customer's order. If REPORTING_URL or
// REPORTING_API_KEY isn't set, it quietly does nothing.
export async function sendToReporting(order, source = "web") {
  const base = process.env.REPORTING_URL;
  const key = process.env.REPORTING_API_KEY;
  if (!base || !key) return false;

  try {
    const res = await fetch(`${base.replace(/\/$/, "")}/api/ingest/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({ source, sourceOrderId: order.id, order }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    return res.ok;
  } catch (err) {
    console.error("sendToReporting failed:", err?.message);
    return false;
  }
}
