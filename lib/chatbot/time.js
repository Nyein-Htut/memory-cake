import { MIN_LEAD_HOURS, YANGON_OFFSET } from "./config";

const HOUR = 60 * 60 * 1000;

export function yangonToday() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Yangon" });
}

// date "YYYY-MM-DD" + time "HH:MM", both in Myanmar time
export function deliveryInstant(date, time) {
  const d = new Date(`${date}T${time}:00${YANGON_OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function earliestInstant(now = Date.now()) {
  return new Date(now + MIN_LEAD_HOURS * HOUR);
}

export function isLongEnough(date, time, now = Date.now()) {
  const d = deliveryInstant(date, time);
  return Boolean(d) && d.getTime() >= now + MIN_LEAD_HOURS * HOUR;
}

export function formatYangon(d) {
  return d.toLocaleString("en-GB", {
    timeZone: "Asia/Yangon",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
