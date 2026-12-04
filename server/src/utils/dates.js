/** "2026-11-01" -> Date at 00:00 UTC (keeps days stable across time zones). */
export function parseDay(value) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value).trim());
  if (!match) return null;
  const [, y, m, d] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function dayKey(date) {
  return new Date(date).toISOString().slice(0, 10);
}

export function endOfDay(date) {
  const copy = new Date(date);
  copy.setUTCHours(23, 59, 59, 999);
  return copy;
}

/** Default report range: first day of the current month until today. */
export function defaultRange() {
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return { from, to };
}

export function resolveRange(query) {
  const fallback = defaultRange();
  const from = parseDay(query.from) || fallback.from;
  const to = parseDay(query.to) || fallback.to;
  const [start, end] = from <= to ? [from, to] : [to, from];
  return { from: start, to: endOfDay(end) };
}
