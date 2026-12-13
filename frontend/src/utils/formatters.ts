export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function isEventPast(isoString: string): boolean {
  return new Date(isoString).getTime() <= Date.now();
}

export function toDatetimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-canvas text-cool-grey border-mist',
  conference: 'bg-canvas text-cool-grey border-mist',
  sports: 'bg-canvas text-cool-grey border-mist',
  theatre: 'bg-canvas text-cool-grey border-mist',
};

export function getCategoryBadgeClass(category: string): string {
  return CATEGORY_STYLES[category.toLowerCase()] ?? 'bg-canvas text-cool-grey border-mist';
}
