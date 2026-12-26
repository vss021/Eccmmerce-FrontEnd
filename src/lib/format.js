import clsx from "clsx";

export const cn = (...a) => clsx(...a);

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });
/** Formats paise as ₹ (e.g. 49900 -> ₹499). */
export const money = (paise) => inr.format((paise || 0) / 100);
/** Rupees (user input) -> paise */
export const toPaise = (rupees) => Math.round(Number(rupees || 0) * 100);
export const toRupees = (paise) => (paise || 0) / 100;

export const discountPct = (price, mrp) => (mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0);

export const date = (d, opts = { day: "numeric", month: "short", year: "numeric" }) => (d ? new Date(d).toLocaleDateString("en-IN", opts) : "");
export const dateTime = (d) => (d ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
export const timeAgo = (d) => {
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  const units = [["year", 31536000], ["month", 2592000], ["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [u, n] of units) if (s >= n) return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(-Math.floor(s / n), u);
  return "";
};

export const titleCase = (s = "") => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
export const variantLabel = (attrs = {}) => Object.values(attrs || {}).filter(Boolean).join(" / ");

/** Status -> tailwind badge colour */
export const statusTone = (s) =>
  ({
    pending_payment: "amber",
    pending: "amber",
    payment_failed: "red",
    confirmed: "blue",
    processing: "blue",
    packed: "blue",
    shipped: "indigo",
    out_for_delivery: "indigo",
    delivered: "green",
    completed: "green",
    cancelled: "gray",
    return_requested: "amber",
    returned: "gray",
    refunded: "gray",
    paid: "green",
    failed: "red",
    cod_pending: "amber",
    partially_refunded: "amber",
    requested: "amber",
    approved: "blue",
    rejected: "red",
    picked_up: "indigo",
    published: "green",
    draft: "gray",
    pending_review: "amber",
    archived: "gray",
    active: "green",
    banned: "red",
    suspended: "red",
    open: "amber",
    resolved: "green",
    closed: "gray",
  })[s] || "gray";

/** Recently viewed products (ids) in localStorage */
const RV = "ss_recent";
export const recent = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(RV) || "[]");
    } catch {
      return [];
    }
  },
  push(id) {
    try {
      const list = [String(id), ...recent.get().filter((x) => x !== String(id))].slice(0, 12);
      localStorage.setItem(RV, JSON.stringify(list));
    } catch {
      /* storage unavailable */
    }
  },
};

/** Cloudinary-aware image URL sizing (no-op for other hosts). */
export function imgUrl(url, w) {
  if (!url) return "https://placehold.co/400x400?text=No+image";
  if (url.includes("res.cloudinary.com") && url.includes("/upload/")) return url.replace("/upload/", `/upload/f_auto,q_auto,w_${w}/`);
  return url;
}
