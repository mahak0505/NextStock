const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(amount) {
  const numeric = Number(amount ?? 0);
  if (Number.isNaN(numeric)) {
    return inrFormatter.format(0);
  }
  return inrFormatter.format(numeric);
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getStockBadge(stock) {
  const qty = Number(stock ?? 0);
  if (qty <= 0) {
    return { label: "Out of stock", tone: "danger" };
  }
  if (qty <= 5) {
    return { label: `Only ${qty} left`, tone: "warning" };
  }
  return { label: `${qty} in stock`, tone: "success" };
}

export function getStatusTone(status) {
  const normalized = String(status || "").toUpperCase();
  if (normalized === "CONFIRMED" || normalized === "PAID" || normalized === "SUCCESS") {
    return "success";
  }
  if (normalized === "PENDING") {
    return "warning";
  }
  if (normalized === "PAYMENT_REVIEW" || normalized === "STOCK_ISSUE") {
    return "info";
  }
  if (normalized === "FAILED" || normalized === "CANCELLED") {
    return "danger";
  }
  return "neutral";
}
