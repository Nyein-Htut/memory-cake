export const SITE_URL = "https://memory-cake.vercel.app/";
export const SHOP_ADDRESS = "F 20 shwesapal 2 street FMI Hlaing Thar Yar";

// Orders must be placed at least this many hours before delivery (Myanmar time).
export const MIN_LEAD_HOURS = 5;
export const YANGON_OFFSET = "+06:30";

// Put the QR images in /public/payments/. "account" is optional text shown under the QR.
export const PAYMENT_METHODS = [
  { id: "kpay", name: "KPay", image: "/payments/kpay-qr.jpg", account: "" },
  { id: "wave", name: "Wave", image: "/payments/wave-qr.jpg", account: "" },
];
