export function money(n, symbol = 'KSh') {
  const v = Number(n || 0);
  return `${symbol} ${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function dateShort(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString();
}

export function dateTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString();
}