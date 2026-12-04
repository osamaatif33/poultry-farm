export function money(value, { decimals = 0 } = {}) {
  const number = Number(value) || 0;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(number);
}

export function currency(value, options) {
  // \u2066 / \u2069 isolate the run so RTL text keeps the number before "ج.م"
  return `\u2066${money(value, options)} ج.م\u2069`;
}

export function fmtDate(iso) {
  if (!iso) return '';
  const [year, month, day] = String(iso).slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function firstOfMonthISO(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)).toISOString().slice(0, 10);
}

export function monthsAgoISO(months, date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - months, 1)).toISOString().slice(0, 10);
}

export function percentChange(current, previous) {
  if (!previous) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export function periodLabel(from, to) {
  return `من ${fmtDate(from)} إلى ${fmtDate(to)}`;
}
